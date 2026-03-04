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

  ngOnInit(): void {
    this.carregarTransacoes();
  }

  carregarTransacoes() {
    this.transactionService.getTransactions().subscribe({
      next: (dados) => this.transacoes = dados,
      error: (erro) => console.error('Erro ao buscar transações', erro)
    });
  }

  salvarTransacao() {
    // "Roubando" os IDs temporariamente para o MVP
    if (this.transacoes.length > 0) {
      this.novaTransacao.usuario = this.transacoes[0].usuario;
      this.novaTransacao.categoria = this.transacoes[0].categoria;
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
    this.tipoLancamento = 'UNICO'; // Volta ao padrão
    this.novaTransacao = { descricao: '', valor: null, data_transacao: '', tipo: 'DESPESA', status: 'EFETIVADA', dia_vencimento: null, frequencia: 'MENSAL', numero_parcelas: null };
    this.carregarTransacoes(); // Recarrega a lista para mostrar as novas prestações
  }
}
