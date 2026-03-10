import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  // O Guarda verifica se o usuário tem o token de sessão válido (localStorage)
  if (authService.getToken()) {
    return true;
  } else {
    router.navigate(['/login']); 
    return false;
  }
};