from rest_framework import viewsets
from .models import Transacao, LancamentoRecorrente
from .serializers import TransacaoSerializer, LancamentoRecorrenteSerializer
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

class LancamentoRecorrenteViewSet(viewsets.ModelViewSet):
    queryset = LancamentoRecorrente.objects.all()
    serializer_class = LancamentoRecorrenteSerializer

    def perform_create(self, serializer):
        """
        Intercepta o momento exato em que a API vai salvar a recorrência no banco.
        """
        # 1. Salva a regra matriz no banco
        recorrencia_salva = serializer.save()
        
        # 2. Aciona o serviço para gerar o fluxo de caixa futuro!
        TransactionService.gerar_transacoes_futuras(recorrencia_salva, meses_projecao=12)