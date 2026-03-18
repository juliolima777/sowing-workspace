import uuid
from django.db import models
from django.contrib.auth.models import User

class Usuario(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.OneToOneField(User, on_delete=models.CASCADE, null=True, blank=True)
    nome = models.CharField(max_length=100)
    email = models.EmailField(unique=True)
    google_id = models.CharField(max_length=255, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)
    

    def __str__(self):
        return self.nome

class Categoria(models.Model):
    TIPO_CHOICES = [
        ('RECEITA', 'Receita'),
        ('DESPESA', 'Despesa'),
    ]
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    nome = models.CharField(max_length=100)
    tipo = models.CharField(max_length=10, choices=TIPO_CHOICES)
    usuario = models.ForeignKey(Usuario, on_delete=models.CASCADE, related_name='categorias')

    def __str__(self):
        return self.nome

class ContaBancaria(models.Model):
    TIPO_CHOICES = [
        ('CORRENTE', 'Corrente'),
        ('POUPANCA', 'Poupança'),
        ('INVESTIMENTO', 'Investimento'),
    ]
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    nome = models.CharField(max_length=100)
    tipo = models.CharField(max_length=20, choices=TIPO_CHOICES)
    saldo_atual = models.DecimalField(max_digits=19, decimal_places=4, default=0.0)
    usuario = models.ForeignKey(Usuario, on_delete=models.CASCADE, related_name='contas')

    def __str__(self):
        return f"{self.nome} - {self.tipo}"

class CartaoCredito(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    nome = models.CharField(max_length=100)
    limite = models.DecimalField(max_digits=19, decimal_places=4)
    dia_fechamento = models.IntegerField()
    dia_vencimento = models.IntegerField()
    usuario = models.ForeignKey(Usuario, on_delete=models.CASCADE, related_name='cartoes')

    def __str__(self):
        return f"{self.nome} - Venc. {self.dia_vencimento}"

class Fatura(models.Model):
    STATUS_CHOICES = [
        ('ABERTA', 'Aberta'),
        ('FECHADA', 'Fechada'),
        ('PAGA', 'Paga'),
    ]
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    mes_ano = models.CharField(max_length=7) # Ex: 2026-03
    valor_total = models.DecimalField(max_digits=19, decimal_places=4, default=0.0)
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default='ABERTA')
    cartao = models.ForeignKey(CartaoCredito, on_delete=models.CASCADE, related_name='faturas')

    def __str__(self):
        return f"Fatura {self.mes_ano} - {self.cartao.nome}"

class ContratoParcelado(models.Model):
    METODO_CHOICES = [
        ('CONTA', 'Conta Corrente / Dinheiro'),
        ('CARTAO_CREDITO', 'Cartão de Crédito'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    descricao = models.CharField(max_length=255)
    valor_total = models.DecimalField(max_digits=19, decimal_places=4)
    quantidade_parcelas = models.IntegerField()
    data_contrato = models.DateField()
    usuario = models.ForeignKey(Usuario, on_delete=models.CASCADE, null=True, blank=True)
    # Opcionais (Nullable), conforme decidimos para Financiamentos vs Cartão
    cartao = models.ForeignKey(CartaoCredito, on_delete=models.SET_NULL, null=True, blank=True, related_name='contratos')
    conta = models.ForeignKey(ContaBancaria, on_delete=models.SET_NULL, null=True, blank=True, related_name='contratos')
    metodo_pagamento = models.CharField(max_length=20, choices=METODO_CHOICES, default='CONTA')
    cartao_credito = models.ForeignKey('CartaoCredito', on_delete=models.SET_NULL, null=True, blank=True)

    def __str__(self):
        return self.descricao

class LancamentoRecorrente(models.Model):
    FREQUENCIA_CHOICES = [
        ('MENSAL', 'Mensal'),
        ('SEMANAL', 'Semanal'),
        ('ANUAL', 'Anual'),
    ]
    TIPO_CHOICES = [
        ('RECEITA', 'Receita'),
        ('DESPESA', 'Despesa'),
    ]
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    descricao = models.CharField(max_length=255)
    valor = models.DecimalField(max_digits=19, decimal_places=4)
    dia_vencimento = models.IntegerField() # Ex: 5 (todo dia 5)
    frequencia = models.CharField(max_length=15, choices=FREQUENCIA_CHOICES, default='MENSAL')
    ativo = models.BooleanField(default=True)
    tipo = models.CharField(max_length=10, choices=TIPO_CHOICES, default='DESPESA')
    
    # Chaves estrangeiras
    usuario = models.ForeignKey(Usuario, on_delete=models.CASCADE, related_name='recorrencias')
    categoria = models.ForeignKey(Categoria, on_delete=models.RESTRICT, related_name='recorrencias')
    
    # Opcionais: Pode ser débito em conta (Condomínio) ou no cartão (Netflix)
    conta = models.ForeignKey(ContaBancaria, on_delete=models.CASCADE, null=True, blank=True, related_name='recorrencias')
    cartao = models.ForeignKey(CartaoCredito, on_delete=models.CASCADE, null=True, blank=True, related_name='recorrencias')

    def __str__(self):
        return f"{self.descricao} ({self.frequencia})"

class Transacao(models.Model):
    TIPO_CHOICES = [
        ('RECEITA', 'Receita'),
        ('DESPESA', 'Despesa'),
        ('TRANSFERENCIA', 'Transferência'),
    ]
    STATUS_CHOICES = [
        ('PENDENTE', 'Pendente'),
        ('EFETIVADA', 'Efetivada'),
    ]
    METODO_CHOICES = [
        ('CONTA', 'Conta Corrente / Dinheiro'),
        ('CARTAO_CREDITO', 'Cartão de Crédito'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    descricao = models.CharField(max_length=255)
    valor = models.DecimalField(max_digits=19, decimal_places=4)
    data_transacao = models.DateField()
    tipo = models.CharField(max_length=20, choices=TIPO_CHOICES)
    status = models.CharField(max_length=15, choices=STATUS_CHOICES, default='PENDENTE')
    numero_parcela = models.IntegerField(null=True, blank=True)
    metodo_pagamento = models.CharField(max_length=20, choices=METODO_CHOICES, default='CONTA')
    
    # Chaves Estrangeiras 
    usuario = models.ForeignKey(Usuario, on_delete=models.CASCADE, related_name='transacoes')
    categoria = models.ForeignKey(Categoria, on_delete=models.RESTRICT, related_name='transacoes')
    conta = models.ForeignKey(ContaBancaria, on_delete=models.CASCADE, null=True, blank=True, related_name='transacoes')
    fatura = models.ForeignKey(Fatura, on_delete=models.CASCADE, null=True, blank=True, related_name='transacoes_cartao')
    contrato_parcelado = models.ForeignKey(ContratoParcelado, on_delete=models.CASCADE, null=True, blank=True, related_name='transacoes_filhas')
    recorrencia = models.ForeignKey(LancamentoRecorrente, on_delete=models.SET_NULL, null=True, blank=True, related_name='transacoes_geradas')
    cartao_credito = models.ForeignKey('CartaoCredito', on_delete=models.SET_NULL, null=True, blank=True)

    def __str__(self):
        return f"{self.descricao} - R$ {self.valor}"
