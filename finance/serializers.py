from rest_framework import serializers
from .models import Transacao, Categoria, ContaBancaria, CartaoCredito, LancamentoRecorrente

class TransacaoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Transacao
        fields = '__all__' 

class LancamentoRecorrenteSerializer(serializers.ModelSerializer):
    class Meta:
        model = LancamentoRecorrente
        fields = '__all__'