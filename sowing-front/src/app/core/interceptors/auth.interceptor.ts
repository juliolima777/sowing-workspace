import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError } from 'rxjs/operators';
import { throwError } from 'rxjs';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = localStorage.getItem('access_token');
  const router = inject(Router); // Pegamos o motorista do Angular

  let requisicao = req;

  // 1. Se tem crachá, cola na carta
  if (token) {
    requisicao = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });
  }

  // 2. Envia a carta, mas fica "escutando" a resposta do Django
  return next(requisicao).pipe(
    catchError((erro: HttpErrorResponse) => {
      // Se o Django gritar "401 Não Autorizado" (crachá vencido ou falso)
      if (erro.status === 401) {
        console.warn('Sessão expirada. Redirecionando para o login...');
        
        // Rasgamos o crachá velho
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        
        // Mandamos o usuário de volta para a tela de Login
        router.navigate(['/login']);
      }
      
      // Repassa o erro para frente caso outra parte do sistema queira saber
      return throwError(() => erro);
    })
  );
};