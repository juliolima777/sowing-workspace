import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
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

  constructor() { }

  // Método para buscar todas as transações
  getTransactions(): Observable<Transaction[]> {
    return this.http.get<Transaction[]>(this.apiUrl);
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

}