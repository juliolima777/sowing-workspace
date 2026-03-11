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

  //Envia os dados do formulário para o Django
  createTransaction(transaction: any): Observable<Transaction> {
    return this.http.post<Transaction>(this.apiUrl, transaction);
  }

  // Envia a assinatura para o Django
  createRecorrencia(recorrencia: any): Observable<any> {
    return this.http.post<any>(this.recorrenciaUrl, recorrencia);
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