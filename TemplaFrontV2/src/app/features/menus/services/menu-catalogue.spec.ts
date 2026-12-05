import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { MenuApi } from './menu-api';
import { MenuCatalogue } from './menu-catalogue';

describe('MenuCatalogue', () => {
  let catalogue: MenuCatalogue;
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [MenuApi, MenuCatalogue, provideHttpClient(), provideHttpClientTesting()],
    });
    catalogue = TestBed.inject(MenuCatalogue);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());
  const page = (total = 30) => ({
    content: [{ id: 1, nombre: 'Lunch', activo: true, productos: [] }],
    totalElements: total,
    totalPages: 3,
    number: 0,
  });

  it('cancels stale searches, resets filters to page zero and preserves independent totals', () => {
    catalogue.load();
    const stale = http.expectOne((r) => r.url.endsWith('/menu/filtrar'));
    catalogue.setFilters({ search: 'Lunch', status: 'ACTIVO' });
    expect(stale.cancelled).toBe(true);
    const current = http.expectOne((r) => r.url.endsWith('/menu/filtrar'));
    expect(current.request.params.get('page')).toBe('0');
    current.flush(page(1));
    catalogue.loadStats();
    http
      .expectOne((r) => r.url.endsWith('/menu/stats'))
      .flush({ total: 30, active: 22, inactive: 8 });
    expect(catalogue.stats()?.total).toBe(30);
    expect(catalogue.total()).toBe(1);
    expect(catalogue.menus().length).toBe(1);
    expect(catalogue.loading()).toBe(false);
  });

  it('recovers the final valid page when a mutation empties the current one', () => {
    catalogue.load();
    http.expectOne((r) => r.url.endsWith('/menu/filtrar')).flush(page());
    catalogue.goToPage(2);
    http
      .expectOne((r) => r.url.endsWith('/menu/filtrar'))
      .flush({ content: [], totalElements: 20, totalPages: 2, number: 2 });
    const recovery = http.expectOne((r) => r.url.endsWith('/menu/filtrar'));
    expect(catalogue.loading()).toBe(true);
    expect(recovery.request.params.get('page')).toBe('1');
    recovery.flush(page(20));
    expect(catalogue.filters().page).toBe(1);
    catalogue.goToPage(-1);
    http.expectNone(() => true);
  });

  it('exposes retryable lookup and list errors without pretending totals are zero', () => {
    catalogue.loadItems();
    http
      .expectOne((r) => r.url.endsWith('/menu/items'))
      .flush({}, { status: 503, statusText: 'Unavailable' });
    expect(catalogue.itemsError()).not.toBeNull();
    expect(catalogue.itemsLoading()).toBe(false);
    catalogue.loadItems();
    http.expectOne((r) => r.url.endsWith('/menu/items')).flush([]);
    expect(catalogue.itemsError()).toBeNull();
    catalogue.loadStats();
    http
      .expectOne((r) => r.url.endsWith('/menu/stats'))
      .flush({}, { status: 500, statusText: 'Error' });
    expect(catalogue.stats()).toBeNull();
    catalogue.load();
    http
      .expectOne((r) => r.url.endsWith('/menu/filtrar'))
      .flush({ mensaje: 'Please retry' }, { status: 500, statusText: 'Error' });
    expect(catalogue.error()).toBe('Please retry');
    expect(catalogue.loading()).toBe(false);
  });
});
