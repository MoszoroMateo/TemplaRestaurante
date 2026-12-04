import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EMPTY, expand, finalize, map, Observable, reduce, Subscription } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Page } from '../../../core/models/page.model';
import { ProductoDTO } from '../../productos/models/producto.model';
import { CreateDishRequest, Dish, DishDraft, DishFilters, DishStats } from '../models/dish.model';

export function dishErrorMessage(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    const body: unknown = error.error;
    if (typeof body === 'string' && body.trim() && !body.includes('<html')) return body;
    if (body && typeof body === 'object') {
      for (const key of ['mensaje', 'message', 'detail', 'error']) {
        const value = (body as Record<string, unknown>)[key];
        if (typeof value === 'string' && value.trim()) return value;
      }
    }
    if (error.status === 0) return 'Cannot reach the server. Check your connection and try again.';
    if (error.status === 401) return 'Your session has expired. Please sign in again.';
    if (error.status === 403) return 'You do not have permission to perform this action.';
  }
  return 'Something went wrong. Please try again.';
}

/** Scoped to the catalogue component: filters and pending requests end on navigation. */
@Injectable()
export class DishService {
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);
  private readonly apiUrl = `${environment.apiUrl}/platos`;
  private request?: Subscription;
  private requestNumber = 0;
  private readonly pageState = signal<Page<Dish> | null>(null);
  private readonly loadingState = signal(false);
  private readonly errorState = signal<string | null>(null);
  private readonly filtersState = signal<DishFilters>({
    search: '',
    type: '',
    status: '',
    page: 0,
    size: 12,
  });

  readonly filters = this.filtersState.asReadonly();
  readonly loading = this.loadingState.asReadonly();
  readonly error = this.errorState.asReadonly();
  readonly dishes = computed(() => this.pageState()?.content ?? []);
  readonly totalElements = computed(() => this.pageState()?.totalElements ?? 0);
  readonly totalPages = computed(() => this.pageState()?.totalPages ?? 0);
  readonly stats = signal<DishStats | null>(null);
  readonly statsLoading = signal(false);

  loadStats(): void {
    this.statsLoading.set(true);
    this.http
      .get<DishStats>(`${this.apiUrl}/stats`)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.statsLoading.set(false)),
      )
      .subscribe({ next: (stats) => this.stats.set(stats), error: () => this.stats.set(null) });
  }

  load(): void {
    const requestNumber = ++this.requestNumber;
    this.request?.unsubscribe();
    const filters = this.filtersState();
    let params = new HttpParams().set('page', filters.page).set('size', filters.size);
    if (filters.search.trim()) params = params.set('buscarFiltro', filters.search.trim());
    // The legacy API skips text search when tipoPlato=TODOS, so omit empty filters.
    if (filters.type) params = params.set('tipoPlato', filters.type);
    if (filters.status) params = params.set('estado', filters.status);

    this.loadingState.set(true);
    this.errorState.set(null);
    this.request = this.http
      .get<Page<Dish>>(`${this.apiUrl}/filtrar`, { params })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          if (this.requestNumber === requestNumber) this.loadingState.set(false);
        }),
      )
      .subscribe({
        next: (page) => {
          this.pageState.set(page);
          if (page.content.length === 0 && filters.page > 0) {
            this.filtersState.update((current) => ({
              ...current,
              page: Math.max(0, page.totalPages - 1),
            }));
            this.load();
          }
        },
        error: (error) => {
          this.pageState.set(null);
          this.errorState.set(dishErrorMessage(error));
        },
      });
  }

  setFilters(changes: Partial<DishFilters>): void {
    this.filtersState.update((current) => ({ ...current, ...changes, page: changes.page ?? 0 }));
    this.load();
  }

  goToPage(page: number): void {
    if (
      !Number.isInteger(page) ||
      page < 0 ||
      page >= this.totalPages() ||
      page === this.filters().page
    )
      return;
    this.setFilters({ page });
  }

  createRequest(draft: DishDraft): CreateDishRequest {
    return {
      ...draft,
      ingredientes: draft.ingredientes.map(({ idProducto, cantidad }) => ({
        id: idProducto,
        cantidad,
      })),
    };
  }

  updateRequest(existing: Dish, draft: DishDraft): Dish {
    return { ...existing, ...draft };
  }

  create(draft: DishDraft, image?: File): Observable<Dish> {
    return this.http.post<Dish>(
      `${this.apiUrl}/crear`,
      this.multipart(this.createRequest(draft), image),
    );
  }

  update(existing: Dish, draft: DishDraft, image?: File): Observable<Dish> {
    return this.http.put<Dish>(
      `${this.apiUrl}/actualizar`,
      this.multipart(this.updateRequest(existing, draft), image),
    );
  }

  toggleAvailability(id: number): Observable<{ mensaje: string | null }> {
    return this.http.delete<{ mensaje: string | null }>(
      `${this.apiUrl}/activarDesactivarPlato/${id}`,
    );
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/borrar/${id}`);
  }

  getIngredients(): Observable<ProductoDTO[]> {
    const getPage = (page: number) =>
      this.http.get<Page<ProductoDTO>>(`${environment.apiUrl}/producto/insumos`, {
        params: new HttpParams().set('page', page).set('size', 100),
      });
    return getPage(0).pipe(
      expand((page) => (page.number + 1 < page.totalPages ? getPage(page.number + 1) : EMPTY)),
      map((page) => page.content),
      reduce((all, items) => [...all, ...items], [] as ProductoDTO[]),
    );
  }

  private multipart(dish: CreateDishRequest | Dish, image?: File): FormData {
    const form = new FormData();
    form.append('plato', new Blob([JSON.stringify(dish)], { type: 'application/json' }));
    if (image) form.append('imagen', image, image.name);
    return form;
  }
}
