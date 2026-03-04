from rest_framework import serializers
from .models import Transacao, Categoria, ContaBancaria, CartaoCredito, LancamentoRecorrente, ContratoParcelado

class TransacaoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Transacao
        fields = '__all__' 

class LancamentoRecorrenteSerializer(serializers.ModelSerializer):
    class Meta:
        model = LancamentoRecorrente
        fields = '__all__'

class ContratoParceladoSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContratoParcelado
        fields = '__all__'