from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import TransacaoViewSet, LancamentoRecorrenteViewSet, ContratoViewSet, CategoriaViewSet, CartaoCreditoViewSet, ContaBancariaViewSet

# O Router do DRF cria as URLs automaticamente para os nossos ViewSets
router = DefaultRouter()
router.register(r'transactions', TransacaoViewSet)
router.register(r'recorrencias', LancamentoRecorrenteViewSet)
router.register(r'contratos', ContratoViewSet)
router.register(r'categories', CategoriaViewSet, basename='categoria')
router.register(r'cartoes', CartaoCreditoViewSet, basename='CartaoCredito')
router.register(r'contabancaria', ContaBancariaViewSet)

urlpatterns = [
    path('', include(router.urls)),
]