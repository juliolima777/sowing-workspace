from rest_framework import viewsets
from .models import Transacao, LancamentoRecorrente, ContratoParcelado, Usuario, Categoria, CartaoCredito, ContaBancaria
from .serializers import CategoriaSerializer, TransacaoSerializer, LancamentoRecorrenteSerializer, ContratoParceladoSerializer, CartaoCreditoSerializer, ContaBancariaSerializer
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
        usuario_app = Usuario.objects.first()
        serializer.save(usuario=self.request.user.usuario)

class LancamentoRecorrenteViewSet(viewsets.ModelViewSet):
    queryset = LancamentoRecorrente.objects.all()
    serializer_class = LancamentoRecorrenteSerializer

    def perform_create(self, serializer):
        """
        Intercepta o momento exato em que a API vai salvar a recorrência no banco.
        """
        # 1. Salva a regra matriz no banco
        usuario_app = Usuario.objects.first()
        recorrencia_salva = serializer.save(usuario=self.request.user.usuario)
        
        # 2. Aciona o serviço para gerar o fluxo de caixa futuro!
        TransactionService.gerar_transacoes_futuras(recorrencia_salva, meses_projecao=12)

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
        TransactionService.gerar_parcelas_contrato(contrato_salvo, self.request.user.id, categoria_id)


class CategoriaViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Categoria.objects.all()
    serializer_class = CategoriaSerializer


class CartaoCreditoViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = CartaoCredito.objects.all()
    serializer_class = CartaoCreditoSerializer

class ContaBancariaViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = ContaBancaria.objects.all()
    serializer_class = ContaBancariaSerializer