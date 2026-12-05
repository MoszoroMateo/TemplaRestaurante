import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  OnDestroy,
  OnInit,
  output,
  signal,
} from '@angular/core';
import {
  AbstractControl,
  FormArray,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { DISH_TYPES, Dish, DishSaveEvent, DishType } from '../../models/dish.model';
import { ProductoDTO, UnidadMedida } from '../../../productos/models/producto.model';
import { createFormCloseGuard } from '../../../../shared/forms/form-close-guard';
import { FormDialogDirective } from '../../../../shared/forms/form-dialog';
import { CatalogueSelectComponent } from '../../../../shared/components/catalogue-select/catalogue-select';
import { AddContentButtonComponent } from '../../../../shared/components/add-content-button/add-content-button';
import { FormSectionHeadingComponent } from '../../../../shared/components/form-section-heading/form-section-heading';
import { DiscardChangesComponent } from '../../../../shared/components/discard-changes/discard-changes';

const notBlank = (control: AbstractControl): ValidationErrors | null =>
  typeof control.value === 'string' && control.value.trim() ? null : { required: true };

const finiteNumber = (control: AbstractControl): ValidationErrors | null =>
  typeof control.value === 'number' && Number.isFinite(control.value) ? null : { number: true };

function ingredientForm(idProducto: number | null = null, cantidad: number | null = null) {
  return new FormGroup({
    idProducto: new FormControl(idProducto, [Validators.required, Validators.min(1)]),
    cantidad: new FormControl(cantidad, [Validators.required, Validators.min(0.001), finiteNumber]),
  });
}

function uniqueIngredients(control: AbstractControl): ValidationErrors | null {
  const ids = (control.value as { idProducto: number | null }[])
    .map((row) => row.idProducto)
    .filter((id) => id !== null);
  return new Set(ids).size === ids.length ? null : { duplicate: true };
}

@Component({
  selector: 'app-dish-modal',
  imports: [
    ReactiveFormsModule,
    FormDialogDirective,
    DiscardChangesComponent,
    CatalogueSelectComponent,
    AddContentButtonComponent,
    FormSectionHeadingComponent,
  ],
  templateUrl: './dish-modal.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DishModalComponent implements OnInit, OnDestroy {
  readonly dish = input<Dish>();
  readonly ingredients = input<ProductoDTO[]>([]);
  readonly ingredientsLoading = input(false);
  readonly ingredientsError = input<string | null>(null);
  readonly saving = input(false);
  readonly apiError = input<string | null>(null);
  readonly save = output<DishSaveEvent>();
  readonly dismiss = output<void>();
  readonly retryIngredients = output<void>();
  readonly selectedImage = signal<File | undefined>(undefined);
  readonly imageError = signal<string | null>(null);
  readonly preview = signal<string | null>(null);
  readonly previewFailed = signal(false);
  private objectUrl?: string;
  protected readonly categoryOptions = DISH_TYPES;
  protected readonly ingredientOptions = computed(() => [
    ...this.ingredients()
      .filter((product): product is ProductoDTO & { id: number } => typeof product.id === 'number')
      .map((product) => ({
        value: product.id,
        label: product.nombre,
        description:
          this.unitLabel(product.unidadMedida) +
          (!product.activo
            ? ' · Inactive'
            : product.stockActual <= product.stockMinimo
              ? ' · Low stock'
              : ''),
      })),
    ...[...new Set(this.missingIngredients())].map((id) => ({
      value: id,
      label: 'Ingredient #' + id,
      description: 'Not in catalogue',
    })),
  ]);
  readonly form = new FormGroup({
    nombre: new FormControl('', {
      nonNullable: true,
      validators: [notBlank, Validators.minLength(3)],
    }),
    descripcion: new FormControl('', {
      nonNullable: true,
      validators: [notBlank, Validators.minLength(10)],
    }),
    precio: new FormControl<number | null>(null, [
      Validators.required,
      Validators.min(0.01),
      finiteNumber,
    ]),
    tipoPlato: new FormControl<DishType | ''>('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    ingredientes: new FormArray(
      [ingredientForm()],
      [Validators.required, Validators.minLength(1), uniqueIngredients],
    ),
  });
  private readonly values = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });
  readonly rows = signal(this.form.controls.ingredientes.controls.slice());
  protected readonly missingIngredients = computed(() => {
    const known = new Set(this.ingredients().map((product) => product.id));
    return (this.values().ingredientes ?? []).flatMap((row) =>
      row.idProducto && !known.has(row.idProducto) ? [row.idProducto] : [],
    );
  });

  protected readonly closeGuard = createFormCloseGuard({
    value: () => this.form.getRawValue(),
    saving: () => this.saving(),
    hasExtraChanges: () => this.selectedImage() !== undefined,
    dismiss: () => this.dismiss.emit(),
  });

  ngOnInit(): void {
    const existing = this.dish();
    if (existing) {
      this.form.patchValue({
        nombre: existing.nombre,
        descripcion: existing.descripcion,
        precio: existing.precio,
        tipoPlato: existing.tipoPlato,
      });
      this.form.controls.ingredientes.clear();
      for (const row of existing.ingredientes ?? []) {
        this.form.controls.ingredientes.push(ingredientForm(row.idProducto, row.cantidad));
      }
      if (this.form.controls.ingredientes.length === 0)
        this.form.controls.ingredientes.push(ingredientForm());
      this.rows.set(this.form.controls.ingredientes.controls.slice());
      this.preview.set(existing.foto);
    }
    this.closeGuard.captureInitialValue();
  }

  addIngredient(): void {
    if (this.saving()) return;
    this.form.controls.ingredientes.push(ingredientForm());
    this.rows.set(this.form.controls.ingredientes.controls.slice());
  }

  removeIngredient(index: number): void {
    if (this.saving() || this.form.controls.ingredientes.length <= 1) return;
    this.form.controls.ingredientes.removeAt(index);
    this.rows.set(this.form.controls.ingredientes.controls.slice());
  }

  protected ingredientUnit(id: number | null): string {
    const unit = this.ingredients().find((product) => product.id === id)?.unidadMedida;
    return unit ? this.unitLabel(unit) : 'units';
  }

  protected unitLabel(unit: UnidadMedida): string {
    return { KILOGRAMO: 'kg', GRAMO: 'g', LITRO: 'L', UNIDAD: 'units' }[unit];
  }

  protected fieldError(name: 'nombre' | 'descripcion' | 'precio' | 'tipoPlato'): string | null {
    const control = this.form.controls[name];
    if (!control.touched || !control.errors) return null;
    if (control.hasError('required')) return 'This field is required.';
    if (control.hasError('minlength'))
      return `Use at least ${control.getError('minlength').requiredLength} characters.`;
    if (control.hasError('min')) return 'Price must be greater than zero.';
    return 'Enter a valid value.';
  }

  protected onFileChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) this.selectImage(file);
    input.value = '';
  }

  selectImage(file: File): void {
    if (this.saving()) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      this.imageError.set('Choose a JPEG, PNG or WebP image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      this.imageError.set('Choose an image of 5 MB or less.');
      return;
    }
    this.releasePreview();
    this.objectUrl = URL.createObjectURL(file);
    this.selectedImage.set(file);
    this.preview.set(this.objectUrl);
    this.previewFailed.set(false);
    this.imageError.set(null);
  }

  resetImage(): void {
    if (this.saving()) return;
    this.releasePreview();
    this.selectedImage.set(undefined);
    this.preview.set(this.dish()?.foto ?? null);
    this.previewFailed.set(false);
    this.imageError.set(null);
  }

  submit(): void {
    if (this.saving()) return;
    this.form.markAllAsTouched();
    if (this.form.invalid || this.imageError() || this.ingredientsLoading()) return;
    const raw = this.form.getRawValue();
    this.save.emit({
      dish: {
        nombre: raw.nombre.trim(),
        descripcion: raw.descripcion.trim(),
        precio: raw.precio!,
        tipoPlato: raw.tipoPlato as DishType,
        ingredientes: raw.ingredientes.map((row) => ({
          idProducto: row.idProducto!,
          cantidad: row.cantidad!,
        })),
      },
      image: this.selectedImage(),
    });
  }

  close(): void {
    this.closeGuard.requestClose();
  }

  ngOnDestroy(): void {
    this.releasePreview();
  }

  private releasePreview(): void {
    if (this.objectUrl) URL.revokeObjectURL(this.objectUrl);
    this.objectUrl = undefined;
  }
}
