import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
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
  Validators,
} from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { createFormCloseGuard } from '../../../../shared/forms/form-close-guard';
import { FormDialogDirective } from '../../../../shared/forms/form-dialog';
import { CatalogueSelectComponent } from '../../../../shared/components/catalogue-select/catalogue-select';
import { AddContentButtonComponent } from '../../../../shared/components/add-content-button/add-content-button';
import { FormSectionHeadingComponent } from '../../../../shared/components/form-section-heading/form-section-heading';
import { DiscardChangesComponent } from '../../../../shared/components/discard-changes/discard-changes';
import {
  itemKey,
  itemName,
  localToday,
  Menu,
  MenuDraft,
  menuEntry,
  MenuItem,
  menuKeys,
} from '../../models/menu.model';

function dateRange(control: AbstractControl) {
  const { disponibleDesde: from, disponibleHasta: to } = control.getRawValue();
  return from && to && from > to ? { dateRange: true } : null;
}

@Component({
  selector: 'app-menu-modal',
  imports: [
    ReactiveFormsModule,
    FormDialogDirective,
    DiscardChangesComponent,
    CatalogueSelectComponent,
    AddContentButtonComponent,
    FormSectionHeadingComponent,
  ],
  templateUrl: './menu-modal.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MenuModalComponent implements OnInit {
  readonly menu = input<Menu>();
  readonly items = input<MenuItem[]>([]);
  readonly itemsLoading = input(false);
  readonly itemsError = input<string | null>(null);
  readonly saving = input(false);
  readonly readonly = input(false);
  readonly apiError = input<string | null>(null);
  readonly save = output<MenuDraft>();
  readonly dismiss = output<void>();
  readonly retryItems = output<void>();
  readonly choice = new FormControl('', { nonNullable: true });
  readonly itemError = signal<string | null>(null);
  readonly form = new FormGroup(
    {
      nombre: new FormControl('', {
        nonNullable: true,
        validators: [
          Validators.required,
          Validators.pattern(/\S/),
          Validators.minLength(3),
          Validators.maxLength(255),
        ],
      }),
      descripcion: new FormControl('', {
        nonNullable: true,
        validators: [Validators.maxLength(255)],
      }),
      precio: new FormControl<number | null>(null, [
        Validators.required,
        Validators.min(0.01),
        (control) => (Number.isFinite(control.value) ? null : { number: true }),
      ]),
      disponibleDesde: new FormControl(localToday(), {
        nonNullable: true,
        validators: [Validators.required],
      }),
      disponibleHasta: new FormControl('', { nonNullable: true }),
      productos: new FormArray<FormControl<string>>(
        [],
        [
          Validators.required,
          (control) =>
            new Set(control.value).size === control.value.length ? null : { duplicate: true },
        ],
      ),
    },
    { validators: [dateRange] },
  );
  protected readonly selected = toSignal(this.form.controls.productos.valueChanges, {
    initialValue: [] as string[],
  });
  protected readonly itemOptions = computed(() =>
    ['PLATO', 'BEBIDA', 'ACOMPAÑANTE'].flatMap((type) =>
      this.items()
        .filter((item) => item.tipo === type)
        .map((item) => ({
          value: itemKey(item),
          label: item.nombre,
          disabled: !item.disponible,
          description: item.disponible ? undefined : 'Unavailable',
          group: type === 'PLATO' ? 'Dishes' : type === 'BEBIDA' ? 'Beverages' : 'Sides',
        })),
    ),
  );
  protected readonly name = itemName;
  protected readonly closeGuard = createFormCloseGuard({
    value: () => ({ form: this.form.getRawValue(), choice: this.choice.value }),
    saving: () => this.saving(),
    dismiss: () => this.dismiss.emit(),
  });

  ngOnInit(): void {
    const menu = this.menu();
    if (menu) {
      this.form.patchValue({
        nombre: menu.nombre,
        descripcion: menu.descripcion ?? '',
        precio: menu.precio,
        disponibleDesde: menu.disponibleDesde ?? '',
        disponibleHasta: menu.disponibleHasta ?? '',
      });
      for (const key of menuKeys(menu)) this.form.controls.productos.push(this.itemControl(key));
    }
    if (this.readonly()) this.form.disable();
    this.closeGuard.captureInitialValue();
  }

  private itemControl(key: string) {
    return new FormControl(key, {
      nonNullable: true,
      validators: [Validators.pattern(/^(dish|product):[1-9]\d*$/)],
    });
  }

  addItem(): void {
    if (this.saving() || this.readonly() || this.itemsLoading()) return;
    const item = this.items().find(
      (item) => itemKey(item) === this.choice.value && item.disponible,
    );
    if (!item) return;
    const key = itemKey(item);
    if (this.form.controls.productos.getRawValue().includes(key)) {
      this.itemError.set('This item is already included.');
      return;
    }
    this.form.controls.productos.push(this.itemControl(key));
    this.choice.reset();
    this.itemError.set(null);
  }

  removeItem(index: number): void {
    if (!this.saving() && !this.readonly()) this.form.controls.productos.removeAt(index);
  }

  submit(): void {
    if (this.saving() || this.readonly()) return;
    this.form.markAllAsTouched();
    if (this.form.invalid || this.itemsLoading()) return;
    const value = this.form.getRawValue();
    this.save.emit({
      ...value,
      nombre: value.nombre.trim(),
      descripcion: value.descripcion.trim(),
      precio: value.precio!,
      disponibleDesde: value.disponibleDesde || null,
      disponibleHasta: value.disponibleHasta || null,
      productos: value.productos.map(menuEntry),
    });
  }

  close(): void {
    this.closeGuard.requestClose();
  }
}
