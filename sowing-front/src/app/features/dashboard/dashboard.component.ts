import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TransactionService } from '../../core/services/transaction.service';
import { Transaction } from '../../core/models/transaction.model';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})

export class DashboardComponent implements OnInit {
  private transactionService = inject(TransactionService);
  
  transacoes: Transaction[] = [];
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
    numero_parcelas: null // Novo campo para as prestações
    
  };
  //Variáveis card de resumo
  totalReceitas: number = 0;
  totalDespesas: number = 0;
  saldoProjetado: number = 0;

  ngOnInit(): void {
    this.carregarTransacoes();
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
  mudarFiltro() {
    this.carregarTransacoes();
  }

  calcularResumo() {
    // Zeramos os valores antes de somar
    this.totalReceitas = 0;
    this.totalDespesas = 0;

    for (let transacao of this.transacoes) {
      // O banco de dados manda o valor como texto (ex: "1200.00"), precisamos converter para Número
      const valor = Number(transacao.valor); 

      if (transacao.tipo === 'RECEITA') {
        this.totalReceitas += valor;
      } else if (transacao.tipo === 'DESPESA') {
        this.totalDespesas += valor;
      }
    }    
    
    this.saldoProjetado = this.totalReceitas - this.totalDespesas;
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
    // "Roubando" os IDs temporariamente para o MVP
    if (!this.novaTransacao.usuario && this.transacoes.length > 0) {
      this.novaTransacao.usuario = this.transacoes[0].usuario;
      this.novaTransacao.categoria = this.transacoes[0].categoria;
    }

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
        ativo: true
      };
      this.transactionService.createRecorrencia(payloadRecorrencia).subscribe({
        next: () => this.finalizarSalvamento(),
        error: (erro) => console.error('Erro ao guardar recorrência', erro)
      });

    } else if (this.tipoLancamento === 'PARCELADO') {
      // AJUSTE: Nomes exatos que o Django espera (quantidade_parcelas e data_contrato)
      const payloadContrato = {
        descricao: this.novaTransacao.descricao,
        valor_total: this.novaTransacao.valor, 
        quantidade_parcelas: this.novaTransacao.numero_parcelas, // <-- Nome ajustado aqui
        data_contrato: this.novaTransacao.data_transacao,        // <-- Nome ajustado aqui
        tipo: this.novaTransacao.tipo,
        usuario: this.novaTransacao.usuario,
        categoria: this.novaTransacao.categoria
      };

      this.transactionService.createContrato(payloadContrato).subscribe({
        next: () => this.finalizarSalvamento(),
        error: (erro) => {
          console.error('Erro ao guardar parcelamento', erro);
          alert('Erro no back-end. Verifique a consola (F12).');
        }
      });

    } else {
      // ÚNICO
      this.transactionService.createTransaction(this.novaTransacao).subscribe({
        next: () => this.finalizarSalvamento(),
        error: (erro) => console.error('Erro ao guardar transação única', erro)
      });
    }
  }

  finalizarSalvamento() {
    this.mostrarFormulario = false;
    this.idEmEdicao = null;
    this.tipoLancamento = 'UNICO'; // Volta ao padrão
    this.novaTransacao = { descricao: '', valor: null, data_transacao: '', tipo: 'DESPESA', status: 'EFETIVADA', dia_vencimento: null, frequencia: 'MENSAL', numero_parcelas: null };
    this.carregarTransacoes(); // Recarrega a lista para mostrar as novas prestações
  }
}
