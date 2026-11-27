import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular';
import { AgroSmartService } from '../services/agrosmart.service';
import { UiPreferencesService } from '../services/ui-preferences.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, IonContent],
})
export class LoginPage {
  private readonly agroService = inject(AgroSmartService);
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);
  public readonly ui = inject(UiPreferencesService);

  modo: 'login' | 'register' = 'login';
  nombre = '';
  rol = 'Operador de Campo y Fitosanidad';
  email = 'admin@agrosmart.mx';
  password = 'admin123';
  cargando = false;
  mensajeError = '';

  ionViewWillEnter(): void {
    this.cargando = false;
    this.mensajeError = '';
    this.cdr.detectChanges();
  }

  toggleTheme(): void {
    this.ui.toggleTheme();
    this.cdr.detectChanges();
  }

  toggleLang(): void {
    this.ui.toggleLang();
    this.cdr.detectChanges();
  }

  cambiarModo(nuevoModo: 'login' | 'register'): void {
    this.modo = nuevoModo;
    this.mensajeError = '';
    if (nuevoModo === 'register') {
      this.email = '';
      this.password = '';
    } else {
      this.email = 'admin@agrosmart.mx';
      this.password = 'admin123';
    }
  }

  iniciarSesion(): void {
    if (!this.email.trim() || !this.password.trim()) {
      this.mensajeError = 'Por favor ingresa tu correo y contraseña.';
      return;
    }
    this.cargando = true;
    this.mensajeError = '';

    this.agroService.login(this.email, this.password).subscribe({
      next: () => {
        this.cargando = false;
        this.cdr.detectChanges();
        this.router.navigateByUrl('/home', { replaceUrl: true });
      },
      error: (err) => {
        this.cargando = false;
        this.mensajeError = err?.error?.detail || 'No fue posible iniciar sesión. Verifica tus credenciales.';
        this.cdr.detectChanges();
      },
    });
  }

  registrarCuenta(): void {
    if (!this.nombre.trim() || !this.email.trim() || this.password.trim().length < 6) {
      this.mensajeError = 'Ingresa tu nombre, correo y una contraseña de al menos 6 caracteres.';
      return;
    }
    this.cargando = true;
    this.mensajeError = '';

    this.agroService
      .register({
        nombre: this.nombre,
        email: this.email,
        password: this.password,
        rol: this.rol,
      })
      .subscribe({
        next: () => {
          this.cargando = false;
          this.cdr.detectChanges();
          this.router.navigateByUrl('/home', { replaceUrl: true });
        },
        error: (err) => {
          this.cargando = false;
          this.mensajeError = err?.error?.detail || 'No se pudo completar el registro.';
          this.cdr.detectChanges();
        },
      });
  }

  accesoRapido(tipo: 'admin' | 'campo'): void {
    if (tipo === 'admin') {
      this.email = 'admin@agrosmart.mx';
      this.password = 'admin123';
    } else {
      this.email = 'campo@agrosmart.mx';
      this.password = 'campo123';
    }
    this.iniciarSesion();
  }
}
