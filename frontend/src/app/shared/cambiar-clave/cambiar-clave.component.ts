import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, output, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';

import { ApiService } from '../../core/api.service';
import { erroresDeCampo, mensajeError } from '../../core/errores';
import { NotificacionesService } from '../../core/notificaciones.service';
import { ModalComponent } from '../modal/modal.component';

type Campo = 'actual' | 'nueva' | 'confirmacion';

/** El usuario que inició sesión cambia su propia contraseña (admin o trabajador). */
@Component({
  selector: 'app-cambiar-clave',
  imports: [ReactiveFormsModule, ModalComponent],
  template: `
    <app-modal titulo="Cambiar contraseña" (cerrar)="cerrar.emit()">
      <form [formGroup]="form" (ngSubmit)="guardar()">
        @if (errorGeneral()) {
          <div class="alerta">{{ errorGeneral() }}</div>
        }
        <div class="campo">
          <label for="clave-actual">Contraseña actual</label>
          <input class="input" id="clave-actual" formControlName="actual" autocomplete="current-password"
                 [type]="mostrar() ? 'text' : 'password'" [class.invalido]="errorDe('actual')" />
          @if (errorDe('actual')) { <small class="error">{{ errorDe('actual') }}</small> }
        </div>
        <div class="campo">
          <label for="clave-nueva">Nueva contraseña</label>
          <input class="input" id="clave-nueva" formControlName="nueva" autocomplete="new-password"
                 [type]="mostrar() ? 'text' : 'password'" [class.invalido]="errorDe('nueva')" />
          @if (errorDe('nueva')) {
            <small class="error">{{ errorDe('nueva') }}</small>
          } @else {
            <small class="nota">Mínimo 8 caracteres, que no sean solo números ni una contraseña común.</small>
          }
        </div>
        <div class="campo">
          <label for="clave-confirmacion">Repite la nueva contraseña</label>
          <input class="input" id="clave-confirmacion" formControlName="confirmacion" autocomplete="new-password"
                 [type]="mostrar() ? 'text' : 'password'" [class.invalido]="errorDe('confirmacion')" />
          @if (errorDe('confirmacion')) { <small class="error">{{ errorDe('confirmacion') }}</small> }
        </div>
        <label class="check">
          <input type="checkbox" [checked]="mostrar()" (change)="mostrar.set(!mostrar())" />
          Mostrar contraseñas
        </label>
        <div class="acciones">
          <button class="btn btn-borde" type="button" (click)="cerrar.emit()">Cancelar</button>
          <button class="btn btn-primario" type="submit" [disabled]="guardando()">
            {{ guardando() ? 'Guardando…' : 'Cambiar contraseña' }}
          </button>
        </div>
      </form>
    </app-modal>
  `,
  styles: `
    .campo small { display: block; margin-top: 4px; }
    .check { margin: 4px 0 12px; }
  `,
})
export class CambiarClaveComponent {
  private api = inject(ApiService);
  private notificaciones = inject(NotificacionesService);

  cerrar = output<void>();

  protected mostrar = signal(false);
  protected guardando = signal(false);
  protected errorGeneral = signal('');
  protected erroresServidor = signal<Record<string, string>>({});

  protected form = inject(FormBuilder).nonNullable.group(
    {
      actual: ['', Validators.required],
      nueva: ['', [Validators.required, Validators.minLength(8)]],
      confirmacion: ['', Validators.required],
    },
    { validators: (g: AbstractControl): ValidationErrors | null =>
        g.get('confirmacion')?.value && g.get('nueva')?.value !== g.get('confirmacion')?.value
          ? { noCoinciden: true }
          : null },
  );

  protected errorDe(campo: Campo): string {
    const control = this.form.controls[campo];
    if (control.touched) {
      if (control.hasError('required')) return 'Este campo es obligatorio.';
      if (control.hasError('minlength')) return 'Debe tener al menos 8 caracteres.';
      if (campo === 'confirmacion' && this.form.hasError('noCoinciden')) return 'Las contraseñas no coinciden.';
    }
    return this.erroresServidor()[campo] ?? '';
  }

  guardar(): void {
    this.erroresServidor.set({});
    this.errorGeneral.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.guardando.set(true);
    this.api.cambiarClave(this.form.getRawValue()).subscribe({
      next: () => {
        this.guardando.set(false);
        this.notificaciones.exito('Contraseña actualizada. Úsala la próxima vez que inicies sesión.');
        this.cerrar.emit();
      },
      error: (e: HttpErrorResponse) => {
        this.guardando.set(false);
        this.erroresServidor.set(erroresDeCampo(e));
        this.errorGeneral.set(Object.keys(erroresDeCampo(e)).length ? '' : mensajeError(e));
      },
    });
  }
}
