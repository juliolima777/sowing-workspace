from rest_framework import viewsets
from .models import Transacao, LancamentoRecorrente, ContratoParcelado, Usuario, Categoria, CartaoCredito, ContaBancaria, Fatura
from .serializers import CategoriaSerializer, TransacaoSerializer, LancamentoRecorrenteSerializer, ContratoParceladoSerializer, CartaoCreditoSerializer, ContaBancariaSerializer,FaturaSerializer
                            
from .services import TransactionService

class TransacaoViewSet(viewsets.ModelViewSet):
    """
    Este ViewSet cria automaticamente as rotas CRUD completas:
    - GET /api/transactions/ (Listar)
    - POST /api/transactions/ (Criar)
    - GET /api/transactions/{id}/ (Detalhar)
    - PUT /api/transactions/{id}/ (Atualizar)
    - DELETE /api/transactions/{id}/ (Deletar)
    """    
    queryset = Transacao.objects.all()
    serializer_class = TransacaoSerializer

    def get_queryset(self):
        queryset = Transacao.objects.filter(usuario=self.request.user.usuario)
        
        # O Django olha se a URL tem ?month=X e ?year=Y
        mes = self.request.query_params.get('month')
        ano = self.request.query_params.get('year')
        
        if mes and ano:
            # Filtra exatamente o mês e ano da data_transacao
            queryset = queryset.filter(data_transacao__month=mes, data_transacao__year=ano)
            
        # Retorna ordenado pela data para a tabela ficar organizada
        return queryset.order_by('data_transacao')    
    
    def perform_create(self, serializer):
        # O Django extrai o usuário do Token JWT e salva automaticamente!
        transacao = serializer.save(usuario=self.request.user.usuario)

        # 2. INTELIGÊNCIA DO CARTÃO DE CRÉDITO
        if transacao.metodo_pagamento == 'CARTAO_CREDITO' and transacao.cartao_credito:
            cartao = transacao.cartao_credito
            data_compra = transacao.data_transacao # É uma data (YYYY-MM-DD)
            
            mes_fatura = data_compra.month
            ano_fatura = data_compra.year

            # A Mágica do Fechamento: Se comprou no dia do fechamento ou depois, vai pro mês que vem!
            if data_compra.day >= cartao.dia_fechamento:
                mes_fatura += 1
                if mes_fatura > 12: # Se passou de Dezembro, vira o ano
                    mes_fatura = 1
                    ano_fatura += 1
            
            # Formata para o nosso padrão "YYYY-MM" (ex: "2026-04")
            mes_ano_str = f"{ano_fatura}-{mes_fatura:02d}"

            # Busca a Fatura desse mês. Se ela não existir, o Django CRIA uma nova na hora!
            fatura, criada = Fatura.objects.get_or_create(
                cartao=cartao,
                mes_ano=mes_ano_str,
                defaults={'valor_total': 0, 'status': 'ABERTA'}
            )

            # 3. Liga a transação à fatura e atualiza o valor total da fatura
            transacao.fatura = fatura
            transacao.save()

            # Soma o valor da compra ao total da fatura
            fatura.valor_total = float(fatura.valor_total) + float(transacao.valor)
            fatura.save()

    def list(self, request, *args, **kwargs):
        mes = request.query_params.get('month')
        ano = request.query_params.get('year')
        
        # GATILHO: Se o Angular pediu um mês específico, roda o motor antes de devolver os dados!
        if mes and ano:
            # Substitua 'SeuArquivoDeService' pelo nome da classe onde você colocou a função
            TransactionService.gerar_transacoes_recorrentes(request.user.usuario.id, mes, ano)
            
        # Segue o fluxo normal do Django de devolver a lista
        return super().list(request, *args, **kwargs)

class LancamentoRecorrenteViewSet(viewsets.ModelViewSet):
    serializer_class = LancamentoRecorrenteSerializer
    # Garante que a pessoa só veja as assinaturas dela mesma!
    def get_queryset(self):
        return LancamentoRecorrente.objects.filter(usuario=self.request.user.usuario).order_by('-ativo', 'dia_vencimento')

    def perform_create(self, serializer):
        serializer.save(usuario=self.request.user.usuario)

class ContratoViewSet(viewsets.ModelViewSet):
    # 3. Atualize o nome do Model e do Serializer aqui
    queryset = ContratoParcelado.objects.all()
    serializer_class = ContratoParceladoSerializer

    def perform_create(self, serializer):
        """
        Intercepta a criação da compra parcelada.
        """
        # 1. Salva a "Capa" do Contrato no banco de dados
        usuario_app = Usuario.objects.first()
        contrato_salvo = serializer.save(usuario=self.request.user.usuario)        
        categoria_id = self.request.data.get('categoria')
        
        # 2. Aciona o cérebro para gerar as N prestações!
        TransactionService.gerar_parcelas_contrato(contrato_salvo, self.request.user.usuario.id, categoria_id)


class CategoriaViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Categoria.objects.all()
    serializer_class = CategoriaSerializer


class CartaoCreditoViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = CartaoCreditoSerializer

    def get_queryset(self):
        # O usuário só vê os próprios cartões
        return CartaoCredito.objects.filter(usuario=self.request.user.usuario)

    def perform_create(self, serializer):
        # Salva o cartão atrelando ao perfil do usuário logado
        serializer.save(usuario=self.request.user.usuario)

class FaturaViewSet(viewsets.ModelViewSet):
    serializer_class = FaturaSerializer

    def get_queryset(self):
        # 1. Pega todas as faturas do usuário logado
        queryset = Fatura.objects.filter(cartao__usuario=self.request.user.usuario)
        
        # 2. Verifica se o Angular mandou um filtro de mês/ano
        mes = self.request.query_params.get('month')
        ano = self.request.query_params.get('year')
        
        if mes and ano:
            # Converte o mês para ter 2 dígitos (Ex: mês 3 vira "03") e monta "2026-03"
            mes_ano_str = f"{ano}-{int(mes):02d}"
            # Filtra no banco de dados
            queryset = queryset.filter(mes_ano=mes_ano_str)

        #Filtro específico para a tela de Cartões
        cartao_id = self.request.query_params.get('cartao')
        if cartao_id:
            queryset = queryset.filter(cartao_id=cartao_id)
            
        return queryset.order_by('-mes_ano')

class ContaBancariaViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = ContaBancaria.objects.all()
    serializer_class = ContaBancariaSerializer