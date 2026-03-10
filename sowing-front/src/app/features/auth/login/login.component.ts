import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router'; // O "motorista" que vai nos levar ao Dashboard
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent {
  private authService = inject(AuthService);
  private router = inject(Router);

  usuario = '';
  senha = '';
  mensagemErro = '';

  fazerLogin() {
    this.mensagemErro = ''; // Limpa erros antigos

    if (!this.usuario || !this.senha) {
      this.mensagemErro = 'Preencha todos os campos.';
      return;
    }

    this.authService.login(this.usuario, this.senha).subscribe({
      next: () => {
        // Se o Django der o crachá, navegamos para o Dashboard!
        this.router.navigate(['/dashboard']);
      },
      error: (erro) => {
        console.error('Erro no login', erro);
        this.mensagemErro = 'Usuário ou senha incorretos.';
      }
    });
  }
}