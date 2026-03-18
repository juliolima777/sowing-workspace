import { Routes } from '@angular/router';
import { LoginComponent } from './features/auth/login/login.component';
import { DashboardComponent } from './features/dashboard/dashboard.component';
import { CartoesComponent } from './features/cartoes/cartoes.component';
import { authGuard } from './core/guards/auth-guard';

export const routes: Routes = [
  // A nossa Portaria
  { path: 'login', component: LoginComponent },
  
  // O nosso Cofre (Protegido pelo Guarda!)
  { path: 'dashboard', component: DashboardComponent, canActivate: [authGuard] },
  { path: 'cartoes', component: CartoesComponent, canActivate: [authGuard] },
  { path: 'assinaturas', loadComponent: () => import('./features/assinaturas/assinaturas.component').then(m => m.AssinaturasComponent), canActivate: [authGuard] },
  
  // Regras de redirecionamento automáticas
  { path: '', redirectTo: '/login', pathMatch: 'full' }, // Se digitar só o site, vai pro login
  { path: '**', redirectTo: '/login' } // Se digitar um endereço que não existe, vai pro login
];