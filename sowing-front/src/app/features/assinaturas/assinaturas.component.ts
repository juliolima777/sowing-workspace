import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TransactionService } from '../../core/services/transaction.service';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-assinaturas',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './assinaturas.component.html',
  styleUrl: './assinaturas.component.scss'
})
export class AssinaturasComponent implements OnInit {
  private transactionService = inject(TransactionService);
  private cdr = inject(ChangeDetectorRef);
  
  recorrencias: any[] = [];

  ngOnInit(): void {
    this.carregarRecorrencias();
  }

  carregarRecorrencias() {
    this.transactionService.getRecorrencias().subscribe({
      next: (dados) => {
        // 1. Tira do envelope de paginação (se houver)
        let dadosLimpos = dados.results ? dados.results : dados;        

        if (!Array.isArray(dadosLimpos)) {
          dadosLimpos = [dadosLimpos];
        }

        this.recorrencias = dadosLimpos;
        this.cdr.detectChanges();
      },
      error: (erro) => console.error('Erro ao buscar assinaturas', erro)
    });
  }

  alternarStatus(recorrencia: any) {
    const novoStatus = !recorrencia.ativo; // Se está true, vira false. E vice-versa.
    
    this.transactionService.toggleRecorrencia(recorrencia.id, novoStatus).subscribe({
      next: () => {
        recorrencia.ativo = novoStatus; // Atualiza a tela instantaneamente
        this.cdr.detectChanges();
      },
      error: (erro) => {
        console.error('Erro ao alterar status', erro);
        alert('Erro ao atualizar. Tente novamente.');
      }
    });
  }

  excluirRecorrencia(id: string) {
    // Confirmação de segurança para não excluir sem querer
    if (confirm('Tem certeza que deseja cancelar esta assinatura? Os lançamentos antigos serão mantidos no histórico.')) {
      this.transactionService.deleteRecorrencia(id).subscribe({
        next: () => this.carregarRecorrencias(), // Atualiza a lista tirando o excluído
        error: (erro) => console.error('Erro ao excluir assinatura', erro)
      });
    }
  }
}