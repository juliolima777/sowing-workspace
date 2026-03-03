from django.contrib import admin
from .models import Usuario, Categoria, ContaBancaria, CartaoCredito, Fatura, ContratoParcelado, Transacao, LancamentoRecorrente

# Registrando nossos modelos no painel
admin.site.register(Usuario)
admin.site.register(Categoria)
admin.site.register(ContaBancaria)
admin.site.register(CartaoCredito)
admin.site.register(Fatura)
admin.site.register(ContratoParcelado)
admin.site.register(Transacao)
admin.site.register(LancamentoRecorrente)