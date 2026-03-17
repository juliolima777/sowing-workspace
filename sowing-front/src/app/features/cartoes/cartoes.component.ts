import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router'; 
import { TransactionService } from '../../core/services/transaction.service';

@Component({
  selector: 'app-cartoes',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './cartoes.component.html',
  styleUrls: ['./cartoes.component.scss']
})
export class CartoesComponent implements OnInit {
  private transactionService = inject(TransactionService);
  private cdr = inject(ChangeDetectorRef); 
  
  cartoes: any[] = [];

  cartaoSelecionado: any = null;
  faturasDoCartao: any[] = [];

  ngOnInit() {
    this.carregarMeusCartoes();
  }

  carregarMeusCartoes() {
    this.transactionService.getCartoes().subscribe({
      next: (dados) => {
        // Guarda os dados na variável
        if (dados.results) {
          this.cartoes = dados.results;
        } else {
          this.cartoes = dados;
        }
        
        // NOVO: Avisa o HTML que chegou coisa nova e manda desenhar NA HORA!
        this.cdr.detectChanges(); 
      },
      error: (erro) => console.error('Erro ao buscar cartões', erro)
    });
  }

  selecionarCartao(cartao: any) {
    this.cartaoSelecionado = cartao;
    
    // Pede as faturas daquele cartão
    this.transactionService.getFaturasPorCartao(cartao.id).subscribe({
      next: (dados) => {
        this.faturasDoCartao = dados.results ? dados.results : dados;
        this.cdr.detectChanges(); // O nosso "beliscão" na tela
      },
      error: (erro) => console.error('Erro ao buscar faturas do cartão', erro)
    });
  }
}