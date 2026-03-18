import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { TransactionService } from '../../core/services/transaction.service';
import { Transaction } from '../../core/models/transaction.model';
import { Chart } from 'chart.js/auto';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})

export class DashboardComponent implements OnInit {
  private transactionService = inject(TransactionService);
  private cdr = inject(ChangeDetectorRef);
  
  transacoes: Transaction[] = [];
  categorias: any[] = [];
  cartoes: any[] = [];
  mostrarFormulario = false;

  mesSelecionado: number = new Date().getMonth() + 1;
  anoSelecionado: number = new Date().getFullYear();

  meses = [
    { valor: 1, nome: 'Janeiro' }, { valor: 2, nome: 'Fevereiro' },
    { valor: 3, nome: 'Março' }, { valor: 4, nome: 'Abril' },
    { valor: 5, nome: 'Maio' }, { valor: 6, nome: 'Junho' },
    { valor: 7, nome: 'Julho' }, { valor: 8, nome: 'Agosto' },
    { valor: 9, nome: 'Setembro' }, { valor: 10, nome: 'Outubro' },
    { valor: 11, nome: 'Novembro' }, { valor: 12, nome: 'Dezembro' }
  ];
  anos = [2025, 2026, 2027, 2028];

  // Controle de Edição
  idEmEdicao: string | null = null; // Se for null, estamos criando. Se tiver um ID, estamos editando.
  
  // Substituímos o isRecorrente por um seletor de 3 vias
  tipoLancamento: 'UNICO' | 'RECORRENTE' | 'PARCELADO' = 'UNICO'; 
  
  novaTransacao: any = {
    descricao: '',
    valor: null,
    data_transacao: '',
    tipo: 'DESPESA',
    status: 'EFETIVADA',
    dia_vencimento: null,
    frequencia: 'MENSAL',
    numero_parcelas: null,
    categoria: null,
    metodo_pagamento: 'CONTA',
    cartao_credito: null
    
  };
  //Variáveis card de resumo
  totalReceitas: number = 0;
  totalDespesas: number = 0;
  saldoProjetado: number = 0;
  totalFaturasAbertas: number = 0;
  faturas: any[] = [];

  despesasPorCategoria: { [nome: string]: number } = {}; // Guarda a soma de cada categoria
  graficoResumo: any; //Instância do Gráfico

  ngOnInit(): void {
    this.carregarTransacoes();
    this.carregarCategorias();
    this.carregarFaturas();
    this.carregarCartoes();
  }

    carregarTransacoes() {
    this.transactionService.getTransactions(this.mesSelecionado, this.anoSelecionado).subscribe({
      next: (dados) => {
        this.transacoes = dados;
        this.calcularResumo(); 
      },
      error: (erro) => console.error('Erro ao buscar transações', erro)
    });
  }

  carregarCategorias() {
    this.transactionService.getCategories().subscribe({
      next: (dados) => this.categorias = dados,
      error: (erro) => console.error('Erro ao buscar categorias', erro)
    });
  }

  carregarCartoes() {
    this.transactionService.getCartoes().subscribe({
      next: (dados) => this.cartoes = dados,
      error: (erro) => console.error('Erro ao buscar cartões', erro)
    });
  }

  carregarFaturas() {
    this.transactionService.getFaturas(this.mesSelecionado, this.anoSelecionado).subscribe({
      next: (dados) => {
        this.faturas = dados;
        this.calcularFaturasAbertas(); // Chama a matemática logo após receber os dados
        this.cdr.detectChanges();
      },
      error: (erro) => console.error('Erro ao buscar faturas', erro)
    });
  }

  calcularFaturasAbertas() {
    this.totalFaturasAbertas = 0;
    for (let fatura of this.faturas) {
      if (fatura.status === 'ABERTA') {
        this.totalFaturasAbertas += Number(fatura.valor_total);
      }
    }
  }

  mudarFiltro() {
    this.carregarTransacoes();
    this.carregarFaturas();
  }

  calcularResumo() {
    // 1. Zera tudo antes de começar
    this.totalReceitas = 0;
    this.totalDespesas = 0;
    this.saldoProjetado = 0;
    this.despesasPorCategoria = {};

    // 2. Faz a soma
    for (let transacao of this.transacoes) {
      const valor = Number(transacao.valor); 
      if (transacao.tipo === 'RECEITA') {
        this.totalReceitas += valor;
      } else if (transacao.tipo === 'DESPESA') {
        this.totalDespesas += valor;

        if (transacao.categoria) {
          // Procura o nome da categoria na nossa lista
          const cat = this.categorias.find(c => c.id === transacao.categoria);
          const nomeCat = cat ? cat.nome : 'Outros';

          // Se a categoria ainda não existe na nossa conta, começa com 0
          if (!this.despesasPorCategoria[nomeCat]) {
            this.despesasPorCategoria[nomeCat] = 0;
          }
          // Soma o valor da despesa na caixinha dessa categoria
          this.despesasPorCategoria[nomeCat] += valor;
        }
      }
    }
    
    // 3. Atualiza o saldo
    this.saldoProjetado = this.totalReceitas - this.totalDespesas;
    this.cdr.detectChanges();

    setTimeout(() => {
      this.atualizarGrafico();
    }, 10);
  }

  atualizarGrafico() {
    if (this.graficoResumo) {
      this.graficoResumo.destroy();
    }

    // Pega os nomes das categorias e os valores somados
    const nomesCategorias = Object.keys(this.despesasPorCategoria);
    const valoresCategorias = Object.values(this.despesasPorCategoria);
    
    const paletaDeCores = ['#ef4444', '#f59e0b', '#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316'];

    this.graficoResumo = new Chart('canvasGrafico', {
      type: 'doughnut',
      data: {
        // Se houver despesas, mostra os nomes. Se não, mostra "Sem Despesas"
        labels: nomesCategorias.length > 0 ? nomesCategorias : ['Sem Despesas'],
        datasets: [{
          data: valoresCategorias.length > 0 ? valoresCategorias : [1], // Coloca 1 para desenhar um círculo cinza vazio
          backgroundColor: valoresCategorias.length > 0 ? paletaDeCores : ['#e2e8f0'],
          hoverOffset: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom' },
          tooltip: {
            callbacks: {
              // Formata o número que aparece quando passa o mouse por cima para R$
              label: function(context) {
                let label = context.label || '';
                if (label) label += ': ';
                if (context.parsed !== null) {
                  label += new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(context.parsed);
                }
                return label;
              }
            }
          }
        }
      }
    });
  }

  marcarComoPago(transacao: any) {
    // Inverte o status atual
    const novoStatus = transacao.status === 'EFETIVADA' ? 'PENDENTE' : 'EFETIVADA';
    transacao.status = novoStatus;

    this.transactionService.updateTransaction(transacao.id, { status: novoStatus }).subscribe({
      next: () => {
        // Atualiza a lista e os cards de resumo instantaneamente
        this.calcularResumo();
      },
      error: (erro) => {
        // Se a internet cair ou o Django der erro, nós desfazemos a mudança visual
        transacao.status = transacao.status === 'EFETIVADA' ? 'PENDENTE' : 'EFETIVADA';
        console.error('Erro ao atualizar status', erro);
      }
    });
  }

  excluirTransacao(id: string) {
    // Pede uma confirmação rápida para evitar cliques acidentais
    if (confirm('Tem certeza que deseja excluir este lançamento?')) {
      this.transactionService.deleteTransaction(id).subscribe({
        next: () => {
          this.carregarTransacoes(); // Atualiza a tela
        },
        error: (erro) => console.error('Erro ao excluir transação', erro)
      });
    }
  }

  //Preenche o formulário com a transação clicada
  editarTransacao(transacao: any) {
    this.idEmEdicao = transacao.id;
    this.tipoLancamento = 'UNICO'; // No MVP, editamos apenas a transação específica (como única)
    
    // Copiamos os dados da tabela para o formulário
    this.novaTransacao = {
      descricao: transacao.descricao,
      valor: transacao.valor,
      data_transacao: transacao.data_transacao,
      tipo: transacao.tipo,
      status: transacao.status,
      usuario: transacao.usuario,
      categoria: transacao.categoria
    };
    
    this.mostrarFormulario = true;
    window.scrollTo({ top: 0, behavior: 'smooth' }); // UX: Rola a página para o topo suavemente
  }

  salvarTransacao() {
    delete this.novaTransacao.usuario;

    if (this.idEmEdicao) {
      this.transactionService.updateTransaction(this.idEmEdicao, this.novaTransacao).subscribe({
        next: () => this.finalizarSalvamento(),
        error: (erro) => console.error('Erro ao editar transação', erro)
      });
      return;
    }

    if (this.tipoLancamento === 'RECORRENTE') {
      const payloadRecorrencia = {
        descricao: this.novaTransacao.descricao,
        valor: this.novaTransacao.valor,
        dia_vencimento: this.novaTransacao.dia_vencimento,
        frequencia: this.novaTransacao.frequencia,
        tipo: this.novaTransacao.tipo,
        usuario: this.novaTransacao.usuario,
        categoria: this.novaTransacao.categoria,
        ativo: true,
        cartao: this.novaTransacao.metodo_pagamento === 'CARTAO_CREDITO' ? this.novaTransacao.cartao_credito : null
      };
      this.transactionService.createRecorrencia(payloadRecorrencia).subscribe({
        next: () => this.finalizarSalvamento(),
        error: (erro) => console.error('Erro ao guardar recorrência', erro)
      });

    } else if (this.tipoLancamento === 'PARCELADO') {
      const payloadContrato = {
        descricao: this.novaTransacao.descricao,
        valor_total: this.novaTransacao.valor, 
        quantidade_parcelas: this.novaTransacao.numero_parcelas,
        data_contrato: this.novaTransacao.data_transacao,        
        tipo: this.novaTransacao.tipo,
        usuario: this.novaTransacao.usuario,
        categoria: this.novaTransacao.categoria,        
        metodo_pagamento: this.novaTransacao.metodo_pagamento,
        cartao_credito: this.novaTransacao.cartao_credito
      };

      this.transactionService.createContrato(payloadContrato).subscribe({
        next: () => this.finalizarSalvamento(),
        error: (erro) => {
          console.error('Erro ao guardar parcelamento', erro);          
        }
      });

    } else {
      // ÚNICO (Já envia o objeto novaTransacao inteiro, que agora tem as gavetas do cartão!)
      this.transactionService.createTransaction(this.novaTransacao).subscribe({
        next: () => this.finalizarSalvamento(),
        error: (erro) => console.error('Erro ao guardar transação única', erro)
      });
    }
  }

  finalizarSalvamento() {
    this.mostrarFormulario = false;
    this.idEmEdicao = null;
    this.tipoLancamento = 'UNICO'; 
    this.novaTransacao = { 
      descricao: '',
      valor: null,
      data_transacao: '',
      tipo: 'DESPESA',
      status: 'EFETIVADA',
      dia_vencimento: null,
      frequencia: 'MENSAL',
      numero_parcelas: null,
      categoria: null,      
      metodo_pagamento: 'CONTA',
      cartao_credito: null
    };

    this.carregarTransacoes(); // Recarrega a lista para mostrar as novas prestações
    this.carregarFaturas();
  }
}
