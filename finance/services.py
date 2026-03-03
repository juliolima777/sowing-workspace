import datetime
from calendar import monthrange
from .models import Transacao, LancamentoRecorrente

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