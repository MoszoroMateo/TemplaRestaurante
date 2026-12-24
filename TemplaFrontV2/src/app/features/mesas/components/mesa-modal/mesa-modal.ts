import { ChangeDetectionStrategy, Component, input, OnInit, output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CatalogueSelectComponent } from '../../../../shared/components/catalogue-select/catalogue-select';
import { DiscardChangesComponent } from '../../../../shared/components/discard-changes/discard-changes';
import { createFormCloseGuard } from '../../../../shared/forms/form-close-guard';
import { FormDialogDirective } from '../../../../shared/forms/form-dialog';
import { EstadoMesa, GetMesaDto, MESA_STATE_OPTIONS, PostMesaDto } from '../../models/mesa.model';

@Component({
  selector: 'app-mesa-modal',
  imports: [
    CatalogueSelectComponent,
    DiscardChangesComponent,
    FormDialogDirective,
    ReactiveFormsModule,
  ],
  templateUrl: './mesa-modal.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MesaModalComponent implements OnInit {
  readonly mesa = input<GetMesaDto>();
  readonly saving = input(false);
  readonly apiError = input<string | null>(null);
  readonly save = output<PostMesaDto>();
  readonly cancel = output<void>();

  protected readonly statuses = MESA_STATE_OPTIONS;
  protected readonly form = new FormGroup({
    numeroMesa: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/\S/), Validators.maxLength(20)],
    }),
    estadoMesa: new FormControl<EstadoMesa | null>(null, { validators: Validators.required }),
  });
  protected readonly closeGuard = createFormCloseGuard({
    value: () => this.form.getRawValue(),
    saving: () => this.saving(),
    dismiss: () => this.cancel.emit(),
  });

  ngOnInit(): void {
    const mesa = this.mesa();
    if (mesa) {
      this.form.setValue({ numeroMesa: mesa.numeroMesa, estadoMesa: mesa.estadoMesa });
      this.form.controls.numeroMesa.disable();
    }
    this.closeGuard.captureInitialValue();
  }

  protected submit(): void {
    if (this.saving()) return;
    this.form.markAllAsTouched();
    const { numeroMesa, estadoMesa } = this.form.getRawValue();
    if (this.form.invalid || !estadoMesa || estadoMesa === this.mesa()?.estadoMesa) return;
    this.save.emit({ numeroMesa: numeroMesa.trim(), estadoMesa });
  }
}
