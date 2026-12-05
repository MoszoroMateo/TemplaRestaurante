import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { MenuApi } from './menu-api';
import { Menu, MenuDraft } from '../models/menu.model';

describe('MenuApi', () => {
  let api: MenuApi;
  let http: HttpTestingController;
  const draft: MenuDraft = {
    nombre: 'Lunch',
    descripcion: 'Seasonal selection',
    precio: 12000,
    disponibleDesde: '2026-12-01',
    disponibleHasta: null,
    productos: [{ idPlato: 3 }, { idProducto: 3 }],
  };
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [MenuApi, provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(MenuApi);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('uses singular backend status values and omits empty filters', () => {
    api.page({ search: ' lunch ', status: 'INACTIVO', page: 2, size: 12 }).subscribe();
    const request = http.expectOne((r) => r.url.endsWith('/menu/filtrar'));
    expect(request.request.params.get('estado')).toBe('INACTIVO');
    expect(request.request.params.get('buscarFiltro')).toBe('lunch');
    expect(request.request.params.get('page')).toBe('2');
    request.flush({ content: [], totalPages: 0 });
    api.page({ search: '', status: '', page: 0, size: 12 }).subscribe();
    const empty = http.expectOne((r) => r.url.endsWith('/menu/filtrar'));
    expect(empty.request.params.has('estado')).toBe(false);
    expect(empty.request.params.has('buscarFiltro')).toBe(false);
    empty.flush({ content: [] });
  });

  it('creates with real item ids and updates without changing active state', () => {
    api.create(draft).subscribe();
    const create = http.expectOne((r) => r.url.endsWith('/menu/crear'));
    expect(create.request.method).toBe('POST');
    expect(create.request.body).toEqual(draft);
    create.flush({ ...draft, id: 1, activo: true });
    api
      .update({ ...draft, id: 1, activo: false } as Menu, { ...draft, nombre: 'Updated' })
      .subscribe();
    const update = http.expectOne((r) => r.url.endsWith('/menu/actualizar'));
    expect(update.request.method).toBe('PUT');
    expect(update.request.body).toEqual({ ...draft, id: 1, activo: false, nombre: 'Updated' });
    update.flush({});
  });

  it('loads global stats and item labels and preserves activation warnings', () => {
    api.stats().subscribe();
    http
      .expectOne((r) => r.url.endsWith('/menu/stats'))
      .flush({ total: 20, active: 12, inactive: 8 });
    api.items().subscribe();
    http.expectOne((r) => r.url.endsWith('/menu/items')).flush([]);
    let message: string | null = null;
    api.toggle(7).subscribe((response) => (message = response.mensaje));
    const request = http.expectOne((r) => r.url.endsWith('/menu/activar-desactivar/7'));
    expect(request.request.method).toBe('PUT');
    request.flush({ mensaje: 'Low stock' });
    expect(message).toBe('Low stock');
  });
});
