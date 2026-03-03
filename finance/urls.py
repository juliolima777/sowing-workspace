from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import TransacaoViewSet, LancamentoRecorrenteViewSet

# O Router do DRF cria as URLs automaticamente para os nossos ViewSets
router = DefaultRouter()
router.register(r'transactions', TransacaoViewSet)
router.register(r'recorrencias', LancamentoRecorrenteViewSet)

urlpatterns = [
    path('', include(router.urls)),
]