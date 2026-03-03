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
  
  // Variável que vai guardar as transações para o HTML ler
  transacoes: Transaction[] = [];
  mostrarFormulario = false;

  novaTransacao: any = {
    descricao: '',
    valor: null,
    data_transacao: '',
    tipo: 'DESPESA',
    status: 'EFETIVADA'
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

    if (this.transacoes.length > 0) {
      this.novaTransacao.usuario = this.transacoes[0].usuario;
      this.novaTransacao.categoria = this.transacoes[0].categoria;
    }

    this.transactionService.createTransaction(this.novaTransacao).subscribe({
      next: (resultado) => {
        // Se o Django salvou com sucesso, adicionamos na tela e limpamos o form
        this.transacoes.unshift(resultado); // unshift coloca no topo da lista
        this.mostrarFormulario = false; 
        this.novaTransacao = { descricao: '', valor: null, data_transacao: '', tipo: 'DESPESA', status: 'EFETIVADA' };
      },
      error: (erro) => {
        console.error('Erro ao salvar transação', erro);
        alert('Erro ao salvar. Olhe o console (F12) para detalhes.');
      }
    });
  }

 
}