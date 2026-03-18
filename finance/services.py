import datetime
import calendar
from datetime import date
from calendar import monthrange
from dateutil.relativedelta import relativedelta
from .models import Transacao, LancamentoRecorrente, Fatura

class TransactionService:
    
    @staticmethod
    def _adicionar_meses(data_original, meses_a_adicionar):
        """Função auxiliar para calcular os meses futuros corretamente (lidando com anos bissextos e fevereiro)"""
        mes = data_original.month - 1 + meses_a_adicionar
        ano = data_original.year + mes // 12
        mes = mes % 12 + 1
        dia = min(data_original.day, monthrange(ano, mes)[1])
        return datetime.date(ano, mes, dia)

    @staticmethod
    def gerar_transacoes_futuras(recorrencia, meses_projecao=12):
        """
        Recebe um Lançamento Recorrente e gera as Transações filhas para os próximos N meses.
        """
        transacoes_para_salvar = []
        hoje = datetime.date.today()
        
        # Define a data da primeira parcela baseada no dia de vencimento escolhido
        try:
            data_base = datetime.date(hoje.year, hoje.month, recorrencia.dia_vencimento)
        except ValueError:
            # Caso o usuário escolha dia 31 e estejamos em Fevereiro, ajusta para o último dia válido
            data_base = datetime.date(hoje.year, hoje.month, monthrange(hoje.year, hoje.month)[1])

        # Se o dia de vencimento deste mês já passou, começa a projetar a partir do mês que vem
        if data_base < hoje:
            data_base = TransactionService._adicionar_meses(data_base, 1)

        for i in range(meses_projecao):
            # Calcula a data de cada parcela futura
            if recorrencia.frequencia == 'MENSAL':
                data_futura = TransactionService._adicionar_meses(data_base, i)
            elif recorrencia.frequencia == 'ANUAL':
                data_futura = TransactionService._adicionar_meses(data_base, i * 12)
            else:
                data_futura = data_base + datetime.timedelta(days=7 * i) # SEMANAL

            # Cria o objeto da transação na memória
            nova_transacao = Transacao(
                descricao=f"{recorrencia.descricao} (Projeção {i+1}/{meses_projecao})",
                valor=recorrencia.valor,
                data_transacao=data_futura,
                tipo=recorrencia.categoria.tipo, # Herda automaticamente se é RECEITA ou DESPESA
                status='PENDENTE', # Nasce pendente para o fluxo de caixa
                usuario=recorrencia.usuario,
                categoria=recorrencia.categoria,
                conta=recorrencia.conta,
                recorrencia=recorrencia
            )
            transacoes_para_salvar.append(nova_transacao)

        # Salva todas as 12 transações no banco de dados de uma vez só (alta performance)
        Transacao.objects.bulk_create(transacoes_para_salvar)

    @staticmethod
    def gerar_parcelas_contrato(contrato, usuario_id, categoria_id):
        valor_parcela = contrato.valor_total / contrato.quantidade_parcelas
        
        for i in range(contrato.quantidade_parcelas):
            data_prestacao = contrato.data_contrato + relativedelta(months=i)
            
            # 1. Cria a transação (parcela)
            transacao = Transacao.objects.create(
                descricao=f"{contrato.descricao} (Parcela {i+1}/{contrato.quantidade_parcelas})",
                valor=valor_parcela,
                data_transacao=data_prestacao,
                tipo='DESPESA',
                status='PENDENTE',
                usuario_id=usuario_id,     
                categoria_id=categoria_id,
                contrato_parcelado=contrato,
                numero_parcela=i+1,
                
                # SE O CONTRATO FOI NO CARTÃO, REPASSA ESSA INFORMAÇÃO PARA A PARCELA:
                metodo_pagamento=getattr(contrato, 'metodo_pagamento', 'CONTA'),
                cartao_credito_id=getattr(contrato, 'cartao_credito_id', None)
            )

            # 2. INTELIGÊNCIA DO CARTÃO PARA A PARCELA
            if transacao.metodo_pagamento == 'CARTAO_CREDITO' and transacao.cartao_credito:
                cartao = transacao.cartao_credito
                mes_fatura = data_prestacao.month
                ano_fatura = data_prestacao.year

                if data_prestacao.day >= cartao.dia_fechamento:
                    mes_fatura += 1
                    if mes_fatura > 12:
                        mes_fatura = 1
                        ano_fatura += 1
                
                mes_ano_str = f"{ano_fatura}-{mes_fatura:02d}"

                fatura, criada = Fatura.objects.get_or_create(
                    cartao=cartao, mes_ano=mes_ano_str, defaults={'valor_total': 0, 'status': 'ABERTA'}
                )

                transacao.fatura = fatura
                transacao.save()

                fatura.valor_total = float(fatura.valor_total) + float(transacao.valor)
                fatura.save()

    @staticmethod
    def gerar_transacoes_recorrentes(usuario_id, mes, ano):
        """
        Varre as assinaturas ativas do usuário e gera a transação do mês,
        garantindo que não existam cobranças duplicadas.
        """
        mes = int(mes)
        ano = int(ano)
        
        # 1. Pega todas as assinaturas ativas do usuário
        recorrencias = LancamentoRecorrente.objects.filter(usuario_id=usuario_id, ativo=True)
        
        for rec in recorrencias:
            if rec.frequencia == 'MENSAL':
                # Evita o erro do dia 31 em fevereiro (Pega o último dia válido do mês)
                ultimo_dia_mes = calendar.monthrange(ano, mes)[1]
                dia_real = min(rec.dia_vencimento, ultimo_dia_mes)
                data_vencimento = date(ano, mes, dia_real)
                
                # 2. Verifica se a transação DESTE contrato JÁ EXISTE NESTE mês/ano
                ja_existe = Transacao.objects.filter(
                    recorrencia=rec,
                    data_transacao__year=ano,
                    data_transacao__month=mes
                ).exists()
                
                if not ja_existe:
                    # 3. Descobre se é no cartão ou na conta
                    metodo = 'CARTAO_CREDITO' if rec.cartao else 'CONTA'
                    
                    transacao = Transacao.objects.create(
                        descricao=f"{rec.descricao}",
                        valor=rec.valor,
                        data_transacao=data_vencimento,
                        tipo=rec.tipo, 
                        status='PENDENTE',
                        usuario_id=usuario_id,
                        categoria=rec.categoria,
                        recorrencia=rec, # A nossa trava de segurança aqui!
                        metodo_pagamento=metodo,
                        cartao_credito=rec.cartao
                    )

                    # 4. SE FOR NO CARTÃO, JOGA NA FATURA (A mesma inteligência de sempre)
                    if metodo == 'CARTAO_CREDITO' and rec.cartao:
                        cartao = rec.cartao
                        mes_fat = data_vencimento.month
                        ano_fat = data_vencimento.year

                        if data_vencimento.day >= cartao.dia_fechamento:
                            mes_fat += 1
                            if mes_fat > 12:
                                mes_fat = 1
                                ano_fat += 1
                        
                        mes_ano_str = f"{ano_fat}-{mes_fat:02d}"

                        fatura, _ = Fatura.objects.get_or_create(
                            cartao=cartao, mes_ano=mes_ano_str, defaults={'valor_total': 0, 'status': 'ABERTA'}
                        )

                        transacao.fatura = fatura
                        transacao.save()

                        fatura.valor_total = float(fatura.valor_total) + float(transacao.valor)
                        fatura.save()