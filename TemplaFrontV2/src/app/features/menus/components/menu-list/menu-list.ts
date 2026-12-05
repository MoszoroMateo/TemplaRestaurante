import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { debounceTime, distinctUntilChanged, finalize } from 'rxjs';
import { LucideBookOpen, LucidePlus, LucideSearch } from '@lucide/angular';
import Swal from 'sweetalert2';
import { AuthService } from '../../../../core/services/auth-service';
import { RolUsuario } from '../../../../core/models/auth.model';
import { FilterFieldComponent } from '../../../../shared/components/filter-field/filter-field';
import {
  FilterGroupComponent,
  FilterOption,
} from '../../../../shared/components/filter-group/filter-group';
import { KpiCardComponent } from '../../../../shared/components/kpi-card/kpi-card';
import { PaginationComponent } from '../../../../shared/components/pagination/pagination';
import { ViewToggleComponent } from '../../../../shared/components/view-toggle/view-toggle';
import { CatalogueSkeletonComponent } from '../../../../shared/components/catalogue-skeleton/catalogue-skeleton';
import { apiErrorMessage } from '../../../../shared/http/api-error-message';
import { minimumLoading } from '../../../../shared/loading/minimum-loading';
import { createViewPreference } from '../../../../shared/view/view-preference';
import { Menu, MenuDraft } from '../../models/menu.model';
import { MenuApi } from '../../services/menu-api';
import { MenuCatalogue } from '../../services/menu-catalogue';
import { MenuCollectionComponent } from '../menu-collection/menu-collection';
import { MenuModalComponent } from '../menu-modal/menu-modal';

@Component({
  selector: 'app-menu-list',
  imports: [
    ReactiveFormsModule,
    FilterFieldComponent,
    FilterGroupComponent,
    KpiCardComponent,
    PaginationComponent,
    ViewToggleComponent,
    CatalogueSkeletonComponent,
    MenuCollectionComponent,
    MenuModalComponent,
    LucideBookOpen,
    LucidePlus,
    LucideSearch,
  ],
  providers: [MenuApi, MenuCatalogue],
  templateUrl: './menu-list.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MenuListComponent implements OnInit {
  readonly catalogue = inject(MenuCatalogue);
  private readonly api = inject(MenuApi);
  private readonly auth = inject(AuthService);
  private readonly destroy = inject(DestroyRef);
  private destroyed = false;
  protected readonly presentation = createViewPreference('templa:menus:view');
  readonly search = new FormControl('', { nonNullable: true });
  readonly modalOpen = signal(false);
  readonly editing = signal<Menu | undefined>(undefined);
  readonly readonly = signal(false);
  readonly saving = signal(false);
  readonly saveError = signal<string | null>(null);
  readonly busy = signal<number | null>(null);
  protected readonly canManage = computed(() =>
    [RolUsuario.ADMINISTRADOR, RolUsuario.ENCARGADO].includes(this.auth.getUserRole()!),
  );
  protected readonly activeOnPage = computed(
    () => this.catalogue.menus().filter((menu) => menu.activo).length,
  );
  protected readonly displayLoading = minimumLoading(
    computed(
      () =>
        this.catalogue.loading() || this.catalogue.statsLoading() || this.catalogue.itemsLoading(),
    ),
  );
  protected readonly filtersActive = computed(
    () => !!(this.catalogue.filters().search || this.catalogue.filters().status),
  );
  protected readonly statuses: FilterOption[] = [
    { value: '', label: 'All' },
    { value: 'ACTIVO', label: 'Active' },
    { value: 'INACTIVO', label: 'Inactive' },
  ];

  constructor() {
    this.destroy.onDestroy(() => (this.destroyed = true));
    this.search.valueChanges
      .pipe(debounceTime(250), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((search) => this.catalogue.setFilters({ search }));
  }
  ngOnInit(): void {
    this.catalogue.load();
    this.catalogue.loadStats();
    this.catalogue.loadItems();
  }

  protected changeStatus(status: string): void {
    if (status === '' || status === 'ACTIVO' || status === 'INACTIVO')
      this.catalogue.setFilters({ status });
  }
  protected clearFilters(): void {
    this.search.setValue('');
    this.catalogue.setFilters({ search: '', status: '' });
  }

  openNew(): void {
    if (!this.canManage() || this.busy() !== null) return;
    this.editing.set(undefined);
    this.readonly.set(false);
    this.saveError.set(null);
    this.modalOpen.set(true);
  }
  openMenu(menu: Menu, readonly = false): void {
    if (this.busy() !== null) return;
    this.editing.set(menu);
    this.readonly.set(readonly || !this.canManage());
    this.saveError.set(null);
    this.modalOpen.set(true);
  }
  closeModal(): void {
    if (this.saving()) return;
    this.modalOpen.set(false);
    this.editing.set(undefined);
    this.saveError.set(null);
  }
  saveMenu(draft: MenuDraft): void {
    if (!this.canManage() || this.readonly() || this.saving()) return;
    this.saving.set(true);
    this.saveError.set(null);
    const existing = this.editing();
    (existing ? this.api.update(existing, draft) : this.api.create(draft))
      .pipe(
        takeUntilDestroyed(this.destroy),
        finalize(() => this.saving.set(false)),
      )
      .subscribe({
        next: () => {
          this.modalOpen.set(false);
          this.editing.set(undefined);
          this.catalogue.load();
          this.catalogue.loadStats();
          void Swal.fire({
            icon: 'success',
            title: existing ? 'Menu updated' : 'Menu created',
            timer: 1500,
            showConfirmButton: false,
          });
        },
        error: (error) => this.saveError.set(apiErrorMessage(error)),
      });
  }

  async confirmStatus(menu: Menu): Promise<void> {
    if (!this.canManage() || this.busy() !== null) return;
    const result = await Swal.fire({
      title: menu.activo ? 'Deactivate menu?' : 'Activate menu?',
      text: `“${menu.nombre}” will be ${menu.activo ? 'inactive' : 'active'}.`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: menu.activo ? 'Deactivate' : 'Activate',
      cancelButtonText: 'Cancel',
      reverseButtons: true,
      focusCancel: true,
    });
    if (!result.isConfirmed || this.destroyed || this.busy() !== null) return;
    this.busy.set(menu.id);
    this.api
      .toggle(menu.id)
      .pipe(
        takeUntilDestroyed(this.destroy),
        finalize(() => this.busy.set(null)),
      )
      .subscribe({
        next: (response) => {
          this.catalogue.load();
          this.catalogue.loadStats();
          if (response.mensaje)
            void Swal.fire({
              icon: 'warning',
              title: 'Menu updated — check its contents',
              text: response.mensaje,
              confirmButtonText: 'Understood',
            });
          else
            void Swal.fire({
              icon: 'success',
              title: menu.activo ? 'Menu deactivated' : 'Menu activated',
              timer: 1500,
              showConfirmButton: false,
            });
        },
        error: (error) => {
          void Swal.fire({
            icon: 'error',
            title: 'Could not update menu',
            text: apiErrorMessage(error),
          });
        },
      });
  }
}
