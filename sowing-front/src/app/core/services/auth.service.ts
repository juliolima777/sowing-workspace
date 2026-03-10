import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:8000/api/token/'; // A nossa nova portaria do Django

  login(username: string, password: string) {
    // Envia o usuário e senha e, se der certo, intercepta a resposta para guardar o crachá
    return this.http.post<any>(this.apiUrl, { username, password }).pipe(
      tap(response => {
        // Guarda o token na memória do navegador (Cofre Local)
        localStorage.setItem('access_token', response.access);
        if (response.refresh) {
          localStorage.setItem('refresh_token', response.refresh);
        }
      })
    );
  }

  logout() {
    // Rasga o crachá ao sair
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
  }

  getToken() {
    return localStorage.getItem('access_token');
  }
}