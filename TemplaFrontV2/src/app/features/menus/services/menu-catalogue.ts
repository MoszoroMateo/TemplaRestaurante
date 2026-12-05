import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, Subscription } from 'rxjs';
import { Page } from '../../../core/models/page.model';
import { apiErrorMessage } from '../../../shared/http/api-error-message';
import { Menu, MenuFilters, MenuItem, MenuStats } from '../models/menu.model';
import { MenuApi } from './menu-api';

@Injectable()
export class MenuCatalogue {
  private readonly api = inject(MenuApi);
  private readonly destroy = inject(DestroyRef);
  private request?: Subscription;
  private requestVersion = 0;
  private statsRequest?: Subscription;
  private itemsRequest?: Subscription;
  private readonly page = signal<Page<Menu> | null>(null);
  private readonly filterState = signal<MenuFilters>({ search: '', status: '', page: 0, size: 12 });
  readonly filters = this.filterState.asReadonly();
  readonly menus = computed(() => this.page()?.content ?? []);
  readonly total = computed(() => this.page()?.totalElements ?? 0);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly stats = signal<MenuStats | null>(null);
  readonly statsLoading = signal(false);
  readonly items = signal<MenuItem[]>([]);
  readonly itemsLoading = signal(false);
  readonly itemsError = signal<string | null>(null);

  load(): void {
    const version = ++this.requestVersion;
    this.request?.unsubscribe();
    this.loading.set(true);
    this.error.set(null);
    this.request = this.api
      .page(this.filters())
      .pipe(
        takeUntilDestroyed(this.destroy),
        finalize(() => {
          if (version === this.requestVersion) this.loading.set(false);
        }),
      )
      .subscribe({
        next: (page) => {
          this.page.set(page);
          if (!page.content.length && this.filters().page > 0) {
            this.filterState.update((filters) => ({
              ...filters,
              page: Math.max(0, page.totalPages - 1),
            }));
            this.load();
          }
        },
        error: (error) => {
          this.page.set(null);
          this.error.set(apiErrorMessage(error));
        },
      });
  }

  setFilters(filters: Partial<Pick<MenuFilters, 'search' | 'status'>>): void {
    this.filterState.update((current) => ({ ...current, ...filters, page: 0 }));
    this.load();
  }

  goToPage(page: number): void {
    if (page < 0 || page >= (this.page()?.totalPages ?? 0) || page === this.filters().page) return;
    this.filterState.update((current) => ({ ...current, page }));
    this.load();
  }

  loadStats(): void {
    this.statsRequest?.unsubscribe();
    this.statsLoading.set(true);
    this.statsRequest = this.api
      .stats()
      .pipe(
        takeUntilDestroyed(this.destroy),
        finalize(() => this.statsLoading.set(false)),
      )
      .subscribe({ next: (stats) => this.stats.set(stats), error: () => this.stats.set(null) });
  }

  loadItems(): void {
    this.itemsRequest?.unsubscribe();
    this.itemsLoading.set(true);
    this.itemsError.set(null);
    this.itemsRequest = this.api
      .items()
      .pipe(
        takeUntilDestroyed(this.destroy),
        finalize(() => this.itemsLoading.set(false)),
      )
      .subscribe({
        next: (items) => this.items.set(items),
        error: (error) => this.itemsError.set(apiErrorMessage(error)),
      });
  }
}
