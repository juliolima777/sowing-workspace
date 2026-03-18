import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Transaction } from '../models/transaction.model';

@Injectable({
  providedIn: 'root'
})
export class TransactionService {
  private http = inject(HttpClient);
  
  // URL da nossa API Django que está rodando no Docker/Localhost
  private apiUrl = 'http://localhost:8000/api/transactions/';
  private recorrenciaUrl = 'http://localhost:8000/api/recorrencias/';
  private contratoUrl = 'http://localhost:8000/api/contratos/';
  private categoryUrl = 'http://localhost:8000/api/categories/';
  private cartoesUrl = 'http://localhost:8000/api/cartoes/';
  private faturasUrl = 'http://localhost:8000/api/faturas/';
  private recorrenciasUrl = 'http://localhost:8000/api/recorrencias/';

  constructor() { }

  // Método para buscar todas as transações
  getTransactions(mes: number, ano: number): Observable<Transaction[]> {
    let params = new HttpParams()
      .set('month', mes.toString())
      .set('year', ano.toString());
    
    return this.http.get<Transaction[]>(this.apiUrl, { params });
  }

  getCategories(): Observable<any> {
    return this.http.get<any>(this.categoryUrl);
  }

  getCartoes(): Observable<any> {
    return this.http.get<any>(this.cartoesUrl);
  }

  getFaturas(mes: number, ano: number): Observable<any> {
    return this.http.get<any>(`${this.faturasUrl}?month=${mes}&year=${ano}`);
  }

  //Busca todas as faturas de UM cartão específico
  getFaturasPorCartao(cartaoId: string): Observable<any> {
    return this.http.get<any>(`${this.faturasUrl}?cartao=${cartaoId}`);
  }
  
  //Envia os dados do formulário para o Django
  createTransaction(transaction: any): Observable<Transaction> {
    return this.http.post<Transaction>(this.apiUrl, transaction);
  }

  // Envia a assinatura para o Django
  createRecorrencia(recorrencia: any): Observable<any> {
    return this.http.post<any>(this.recorrenciaUrl, recorrencia);
  }

  // BUSCA todas as assinaturas do usuário
  getRecorrencias(): Observable<any> {
    return this.http.get<any>(this.recorrenciasUrl); // <-- Usando a URL nova
  }

  // PAUSA ou ATIVA uma assinatura
  toggleRecorrencia(id: string, statusAtivo: boolean): Observable<any> {
    return this.http.patch<any>(`${this.recorrenciasUrl}${id}/`, { ativo: statusAtivo });
  }

  // EXCLUI a assinatura para sempre
  deleteRecorrencia(id: string): Observable<any> {
    return this.http.delete<any>(`${this.recorrenciasUrl}${id}/`);
  }
  
// Envia o parcelamento para o Django
  createContrato(contrato: any): Observable<any> {
    return this.http.post<any>(this.contratoUrl, contrato);
  }

  updateTransaction(id: string, dados: any): Observable<any> {
    // Usamos o PATCH porque queremos atualizar apenas o campo 'status', e não a transação inteira
    return this.http.patch<any>(`${this.apiUrl}${id}/`, dados);
  }

  deleteTransaction(id: string): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}${id}/`);
  }

}