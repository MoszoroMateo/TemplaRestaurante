import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../../environments/environment';
import { Page } from '../../../core/models/page.model';
import { Dish, DishDraft, DishType } from '../models/dish.model';
import { ProductoDTO, TipoProducto, UnidadMedida } from '../../productos/models/producto.model';
import { DishService } from './dish.service';

export const sampleDish: Dish = {
  idPlato: 7,
  nombre: 'Risotto',
  descripcion: 'Rice with seasonal vegetables.',
  precio: 12000,
  tipoPlato: DishType.Main,
  disponible: true,
  foto: null,
  ingredientes: [{ idProducto: 3, cantidad: 0.2 }],
};

function page<T>(content: T[], number = 0, totalPages = 1): Page<T> {
  return {
    content,
    number,
    totalPages,
    totalElements: content.length,
    size: 12,
    first: number === 0,
    last: number === totalPages - 1,
    empty: content.length === 0,
  };
}

describe('DishService', () => {
  let service: DishService;
  let http: HttpTestingController;
  const url = `${environment.apiUrl}/platos`;
  const draft: DishDraft = {
    nombre: sampleDish.nombre,
    descripcion: sampleDish.descripcion,
    precio: sampleDish.precio,
    tipoPlato: sampleDish.tipoPlato,
    ingredientes: sampleDish.ingredientes,
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [DishService, provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(DishService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('loads server pagination and signals without sending TODOS as a type', () => {
    service.load();
    expect(service.loading()).toBe(true);
    const req = http.expectOne((r) => r.url === `${url}/filtrar`);
    expect(req.request.params.get('page')).toBe('0');
    expect(req.request.params.get('size')).toBe('12');
    expect(req.request.params.has('tipoPlato')).toBe(false);
    req.flush(page([sampleDish]));
    expect(service.dishes()).toEqual([sampleDish]);
    expect(service.totalElements()).toBe(1);
    expect(service.loading()).toBe(false);
  });

  it('keeps filters across pages and resets the page when searching', () => {
    service.setFilters({ type: DishType.Main, status: 'DISPONIBLES', search: '  rice  ' });
    const filtered = http.expectOne((r) => r.url === `${url}/filtrar`);
    expect(filtered.request.params.get('buscarFiltro')).toBe('rice');
    expect(filtered.request.params.get('tipoPlato')).toBe('PRINCIPAL');
    expect(filtered.request.params.get('estado')).toBe('DISPONIBLES');
    filtered.flush(page([sampleDish], 0, 3));
    service.goToPage(2);
    const next = http.expectOne((r) => r.params.get('page') === '2');
    expect(next.request.params.get('buscarFiltro')).toBe('rice');
    next.flush(page([sampleDish], 2, 3));
    service.setFilters({ search: 'soup' });
    http.expectOne((r) => r.params.get('page') === '0').flush(page([]));
    expect(service.filters().type).toBe(DishType.Main);
  });

  it('cancels stale requests so a slow response cannot replace new filters', () => {
    service.load();
    const stale = http.expectOne((r) => r.url === `${url}/filtrar`);
    service.setFilters({ search: 'new' });
    expect(stale.cancelled).toBe(true);
    http.expectOne((r) => r.params.get('buscarFiltro') === 'new').flush(page([]));
    expect(service.loading()).toBe(false);
  });

  it('exposes load errors, clears loading, and allows retry', () => {
    service.load();
    http
      .expectOne((r) => r.url === `${url}/filtrar`)
      .flush({ mensaje: 'No access' }, { status: 403, statusText: 'Forbidden' });
    expect(service.error()).toBe('No access');
    expect(service.loading()).toBe(false);
    service.load();
    http.expectOne((r) => r.url === `${url}/filtrar`).flush(page([sampleDish]));
    expect(service.error()).toBeNull();
  });

  it('ignores invalid page navigation', () => {
    service.goToPage(-1);
    service.goToPage(4);
    http.expectNone((r) => r.url === `${url}/filtrar`);
  });

  it('returns to the last valid page after removing the only dish on a page', () => {
    service.setFilters({ page: 1 });
    http.expectOne((r) => r.params.get('page') === '1').flush(page([], 1, 1));
    http.expectOne((r) => r.params.get('page') === '0').flush(page([sampleDish]));
    expect(service.filters().page).toBe(0);
  });

  it('creates multipart data using id for ingredients and lets the browser set its boundary', () => {
    const image = new File(['image'], 'dish.png', { type: 'image/png' });
    service.create(draft, image).subscribe();
    const req = http.expectOne(`${url}/crear`);
    expect(req.request.method).toBe('POST');
    expect(req.request.headers.has('Content-Type')).toBe(false);
    const data = req.request.body as FormData;
    expect(data.get('imagen')).toMatchObject({
      name: image.name,
      type: image.type,
      size: image.size,
    });
    expect((data.get('plato') as Blob).type).toBe('application/json');
    expect(service.createRequest(draft).ingredientes).toEqual([{ id: 3, cantidad: 0.2 }]);
    req.flush(sampleDish);
  });

  it('updates multipart data preserving the existing id, availability, photo and ingredient contract', () => {
    service.update(sampleDish, { ...draft, nombre: 'New name' }).subscribe();
    const req = http.expectOne(`${url}/actualizar`);
    expect(req.request.method).toBe('PUT');
    expect((req.request.body as FormData).has('imagen')).toBe(false);
    const body = service.updateRequest(sampleDish, { ...draft, nombre: 'New name' });
    expect(body).toMatchObject({
      idPlato: 7,
      disponible: true,
      foto: null,
      nombre: 'New name',
      ingredientes: [{ idProducto: 3, cantidad: 0.2 }],
    });
    req.flush(sampleDish);
  });

  it('keeps stock warnings from the availability endpoint', () => {
    let warning: string | null = null;
    service.toggleAvailability(7).subscribe((response) => (warning = response.mensaje));
    const req = http.expectOne(`${url}/activarDesactivarPlato/7`);
    expect(req.request.method).toBe('DELETE');
    req.flush({ mensaje: 'Low stock' });
    expect(warning).toBe('Low stock');
  });

  it('uses the logical removal endpoint', () => {
    service.remove(7).subscribe();
    const req = http.expectOne(`${url}/borrar/7`);
    expect(req.request.method).toBe('DELETE');
    req.flush(null);
  });

  it('loads all ingredient pages instead of silently truncating the recipe catalogue', () => {
    const supply: ProductoDTO = {
      id: 3,
      nombre: 'Rice',
      precio: 900,
      stockActual: 10,
      stockMinimo: 2,
      tipo: TipoProducto.INSUMO,
      unidadMedida: UnidadMedida.KILOGRAMO,
      activo: true,
    };
    let ingredients: ProductoDTO[] = [];
    service.getIngredients().subscribe((items) => (ingredients = items));
    http
      .expectOne((r) => r.url.endsWith('/producto/insumos') && r.params.get('page') === '0')
      .flush(page([supply], 0, 2));
    http
      .expectOne((r) => r.url.endsWith('/producto/insumos') && r.params.get('page') === '1')
      .flush(page([{ ...supply, id: 4 }], 1, 2));
    expect(ingredients.map((item) => item.id)).toEqual([3, 4]);
  });
});
