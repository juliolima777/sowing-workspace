from rest_framework import serializers
from .models import Transacao, Categoria, ContaBancaria, CartaoCredito, LancamentoRecorrente, ContratoParcelado, Fatura

class TransacaoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Transacao
        fields = '__all__' 
        read_only_fields = ['usuario']

class LancamentoRecorrenteSerializer(serializers.ModelSerializer):
    class Meta:
        model = LancamentoRecorrente
        fields = '__all__'
        read_only_fields = ['usuario']

class ContratoParceladoSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContratoParcelado
        fields = '__all__'
        read_only_fields = ['usuario']

class CategoriaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Categoria
        fields = '__all__'

class ContaBancariaSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContaBancaria
        fields = '__all__'

class CartaoCreditoSerializer(serializers.ModelSerializer):
    class Meta:
        model = CartaoCredito
        fields = '__all__'
        read_only_fields = ['usuario']

class FaturaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Fatura
        fields = '__all__'