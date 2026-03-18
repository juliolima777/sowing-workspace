from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import TransacaoViewSet, LancamentoRecorrenteViewSet, ContratoViewSet, CategoriaViewSet, CartaoCreditoViewSet, ContaBancariaViewSet, FaturaViewSet

# O Router do DRF cria as URLs automaticamente para os nossos ViewSets
router = DefaultRouter()
router.register(r'transactions', TransacaoViewSet, basename='transacao')
router.register(r'recorrencias', LancamentoRecorrenteViewSet, basename='recorrencia')
router.register(r'contratos', ContratoViewSet, basename='contrato')
router.register(r'categories', CategoriaViewSet, basename='categoria')
router.register(r'cartoes', CartaoCreditoViewSet, basename='cartao')
router.register(r'faturas', FaturaViewSet, basename='fatura')
router.register(r'contabancaria', ContaBancariaViewSet, basename='contabancaria')

urlpatterns = [
    path('', include(router.urls)),
]