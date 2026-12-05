import { CatalogueSelectComponent } from '../../../../shared/components/catalogue-select/catalogue-select';
import { FilterFieldComponent } from '../../../../shared/components/filter-field/filter-field';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NgTemplateOutlet } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { debounceTime, distinctUntilChanged, finalize, Subscription } from 'rxjs';
import {
  LucideUtensilsCrossed,
  LucidePlus,
  LucideSearch,
  LucidePencil,
  LucideTrash2,
  LucideCheck,
  LucideBan,
} from '@lucide/angular';
import Swal from 'sweetalert2';
import { PaginationComponent } from '../../../../shared/components/pagination/pagination';
import { minimumLoading } from '../../../../shared/loading/minimum-loading';
import { KpiCardComponent } from '../../../../shared/components/kpi-card/kpi-card';
import { DishService, dishErrorMessage } from '../../services/dish.service';
import { DISH_TYPES, Dish, DishIngredient, DishSaveEvent, DishType } from '../../models/dish.model';
import { DishModalComponent } from '../dish-modal/dish-modal';
import {
  FilterGroupComponent,
  FilterOption,
} from '../../../../shared/components/filter-group/filter-group';
import { ProductoDTO, UnidadMedida } from '../../../productos/models/producto.model';
import { DishTemplateDirective } from './dish-template';
import { ViewToggleComponent } from '../../../../shared/components/view-toggle/view-toggle';
import { createViewPreference } from '../../../../shared/view/view-preference';

@Component({
  selector: 'app-dish-list',
  imports: [
    ReactiveFormsModule,
    FormsModule,
    CatalogueSelectComponent,
    NgTemplateOutlet,
    DishTemplateDirective,
    KpiCardComponent,
    FilterFieldComponent,
    PaginationComponent,
    DishModalComponent,
    FilterGroupComponent,
    LucideUtensilsCrossed,
    LucidePlus,
    LucideSearch,
    LucidePencil,
    LucideTrash2,
    LucideCheck,
    LucideBan,
    ViewToggleComponent,
  ],
  providers: [DishService],
  templateUrl: './dish-list.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DishListComponent implements OnInit {
  protected readonly viewPreference = createViewPreference('templa:dishes:view');
  protected readonly viewMode = this.viewPreference.view;
  readonly catalogue = inject(DishService);
  readonly displayLoading = minimumLoading(
    computed(() => this.catalogue.loading() || this.catalogue.statsLoading()),
  );
  private readonly destroyRef = inject(DestroyRef);
  private ingredientRequest?: Subscription;
  private destroyed = false;
  private readonly currency = new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 2,
  });
  readonly search = new FormControl('', { nonNullable: true });
  readonly modalOpen = signal(false);
  readonly editing = signal<Dish | undefined>(undefined);
  readonly saving = signal(false);
  readonly saveError = signal<string | null>(null);
  readonly busyDish = signal<number | null>(null);
  readonly ingredients = signal<ProductoDTO[]>([]);
  readonly ingredientsLoading = signal(false);
  readonly ingredientsError = signal<string | null>(null);
  readonly failedPhotos = signal<Set<number>>(new Set());
  protected readonly categoryOptions = [{ value: '', label: 'All categories' }, ...DISH_TYPES];
  protected readonly typeKpis = computed(() => {
    const stats = this.catalogue.stats();
    return [
      {
        type: DishType.Starter,
        label: 'Starters',
        total: stats?.starters,
        tone: 'dish-starter' as const,
      },
      {
        type: DishType.Main,
        label: 'Main courses',
        total: stats?.mains,
        tone: 'dish-main' as const,
      },
      {
        type: DishType.Dessert,
        label: 'Desserts',
        total: stats?.desserts,
        tone: 'dish-dessert' as const,
      },
      {
        type: DishType.Beverage,
        label: 'Beverages',
        total: stats?.beverages,
        tone: 'dish-beverage' as const,
      },
    ].map((kpi) => ({
      ...kpi,
      page: this.catalogue.dishes().filter((dish) => dish.tipoPlato === kpi.type).length,
    }));
  });
  protected readonly typeBadgeClasses: Record<DishType, string> = {
    [DishType.Starter]: 'border-dish-starter-ink/15 bg-dish-starter text-dish-starter-ink',
    [DishType.Main]: 'border-dish-main-ink/15 bg-dish-main text-dish-main-ink',
    [DishType.Dessert]: 'border-dish-dessert-ink/15 bg-dish-dessert text-dish-dessert-ink',
    [DishType.Beverage]: 'border-dish-beverage-ink/15 bg-dish-beverage text-dish-beverage-ink',
  };
  protected readonly statuses: FilterOption[] = [
    { value: '', label: 'All' },
    { value: 'DISPONIBLES', label: 'Available' },
    { value: 'NO_DISPONIBLES', label: 'Unavailable' },
  ];
  protected readonly filtersActive = computed(() => {
    const f = this.catalogue.filters();
    return !!(f.search || f.type || f.status);
  });
  protected readonly availableOnPage = computed(
    () => this.catalogue.dishes().filter((dish) => dish.disponible).length,
  );
  protected readonly ingredientMap = computed(
    () => new Map(this.ingredients().map((product) => [product.id, product])),
  );
  constructor() {
    this.destroyRef.onDestroy(() => (this.destroyed = true));
    this.search.valueChanges
      .pipe(debounceTime(250), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((search) => this.catalogue.setFilters({ search }));
  }

  ngOnInit(): void {
    this.catalogue.load();
    this.catalogue.loadStats();
    this.loadIngredients();
  }

  loadIngredients(): void {
    this.ingredientRequest?.unsubscribe();
    this.ingredientsLoading.set(true);
    this.ingredientsError.set(null);
    this.ingredientRequest = this.catalogue
      .getIngredients()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.ingredientsLoading.set(false)),
      )
      .subscribe({
        next: (items) => this.ingredients.set(items),
        error: (error) => this.ingredientsError.set(dishErrorMessage(error)),
      });
  }

  protected changeType(value: string): void {
    this.catalogue.setFilters({ type: value as DishType | '' });
  }

  protected changeStatus(value: string): void {
    if (value === '' || value === 'DISPONIBLES' || value === 'NO_DISPONIBLES')
      this.catalogue.setFilters({ status: value });
  }

  protected clearFilters(): void {
    // Emit to replace any pending debounced search as well as resetting immediately.
    this.search.setValue('');
    this.catalogue.setFilters({ search: '', type: '', status: '' });
  }

  protected typeLabel(type: DishType): string {
    return DISH_TYPES.find((option) => option.value === type)?.label ?? type;
  }

  protected formatPrice(price: number): string {
    return this.currency.format(price);
  }

  protected ingredientLabel(ingredient: DishIngredient): string {
    const product = this.ingredientMap().get(ingredient.idProducto);
    const units: Record<UnidadMedida, string> = {
      KILOGRAMO: 'kg',
      GRAMO: 'g',
      LITRO: 'L',
      UNIDAD: 'units',
    };
    return product
      ? `${ingredient.cantidad} ${units[product.unidadMedida]} ${product.nombre}`
      : `${ingredient.cantidad} × Ingredient #${ingredient.idProducto}`;
  }

  protected photoFailed(id: number): void {
    this.failedPhotos.update((ids) => new Set([...ids, id]));
  }

  openNew(): void {
    this.editing.set(undefined);
    this.saveError.set(null);
    this.modalOpen.set(true);
  }

  openEdit(dish: Dish): void {
    this.editing.set(dish);
    this.saveError.set(null);
    this.modalOpen.set(true);
  }

  closeModal(): void {
    if (this.saving()) return;
    this.modalOpen.set(false);
    this.editing.set(undefined);
    this.saveError.set(null);
  }

  saveDish(event: DishSaveEvent): void {
    if (this.saving()) return;
    this.saving.set(true);
    this.saveError.set(null);
    const existing = this.editing();
    const request = existing
      ? this.catalogue.update(existing, event.dish, event.image)
      : this.catalogue.create(event.dish, event.image);
    request
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.saving.set(false)),
      )
      .subscribe({
        next: () => {
          this.modalOpen.set(false);
          this.editing.set(undefined);
          this.failedPhotos.set(new Set());
          this.catalogue.load();
          this.catalogue.loadStats();
          void Swal.fire({
            icon: 'success',
            title: existing ? 'Dish updated' : 'Dish created',
            timer: 1500,
            showConfirmButton: false,
          });
        },
        error: (error) => this.saveError.set(dishErrorMessage(error)),
      });
  }

  async confirmAvailability(dish: Dish): Promise<void> {
    if (this.busyDish() !== null) return;
    const available = !dish.disponible;
    const result = await Swal.fire({
      title: available ? 'Make dish available?' : 'Make dish unavailable?',
      text: `“${dish.nombre}” will be ${available ? 'available' : 'unavailable'}.`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: available ? 'Make available' : 'Make unavailable',
      cancelButtonText: 'Cancel',
      reverseButtons: true,
      focusCancel: true,
    });
    if (!result.isConfirmed || this.destroyed || this.busyDish() !== null) return;
    this.busyDish.set(dish.idPlato);
    this.catalogue
      .toggleAvailability(dish.idPlato)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busyDish.set(null)),
      )
      .subscribe({
        next: (response) => {
          this.catalogue.load();
          this.catalogue.loadStats();
          if (response.mensaje)
            void Swal.fire({
              icon: 'warning',
              title: 'Dish updated — check ingredients',
              text: response.mensaje,
              confirmButtonText: 'Understood',
            });
          else
            void Swal.fire({
              icon: 'success',
              title: available ? 'Dish available' : 'Dish unavailable',
              timer: 1500,
              showConfirmButton: false,
            });
        },
        error: (error) => {
          void Swal.fire({
            icon: 'error',
            title: 'Could not update dish',
            text: dishErrorMessage(error),
          });
        },
      });
  }

  async confirmRemove(dish: Dish): Promise<void> {
    if (dish.disponible || this.busyDish() !== null) return;
    const result = await Swal.fire({
      title: 'Remove dish?',
      text: `“${dish.nombre}” will be removed from the catalogue. This cannot be undone here.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Remove dish',
      cancelButtonText: 'Cancel',
      reverseButtons: true,
      focusCancel: true,
    });
    if (!result.isConfirmed || this.destroyed || this.busyDish() !== null) return;
    this.busyDish.set(dish.idPlato);
    this.catalogue
      .remove(dish.idPlato)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busyDish.set(null)),
      )
      .subscribe({
        next: () => {
          this.catalogue.load();
          this.catalogue.loadStats();
          void Swal.fire({
            icon: 'success',
            title: 'Dish removed',
            timer: 1500,
            showConfirmButton: false,
          });
        },
        error: (error) => {
          void Swal.fire({
            icon: 'error',
            title: 'Could not remove dish',
            text: dishErrorMessage(error),
          });
        },
      });
  }
}
