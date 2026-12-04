import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { UsuarioListComponent } from '../../../features/usuarios/components/usuario-list/usuario-list';
import { PersonaListComponent } from '../../../features/personas/components/persona-list/persona-list';
import { ProductoListComponent } from '../../../features/productos/components/producto-list/producto-list';
import { RolUsuario } from '../../../features/usuarios/models/usuario.model';
import { KpiCardComponent } from './kpi-card';

describe('Catalogue KPI consistency', () => {
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('keeps global user totals and every KPI visible when a role is selected', () => {
    const fixture = TestBed.createComponent(UsuarioListComponent);
    fixture.detectChanges();
    http
      .expectOne((r) => r.url.endsWith('/usuario/listar'))
      .flush(
        Array.from({ length: 14 }, (_, i) => ({
          id: i + 1,
          username: `user${i}`,
          activo: true,
          rolUsuario: i < 11 ? RolUsuario.ADMINISTRADOR : RolUsuario.MOZO,
          personaNombre: null,
        })),
      );
    fixture.detectChanges();
    const cards = () =>
      fixture.debugElement
        .queryAll(By.directive(KpiCardComponent))
        .map((item) => item.componentInstance as KpiCardComponent);
    expect(cards()).toHaveLength(7);
    expect(cards()[4].total()).toBe(14);
    expect(cards()[4].page()).toBe(10);
    fixture.componentInstance.onTipoFilterChange(RolUsuario.MOZO);
    fixture.detectChanges();
    expect(cards()).toHaveLength(7);
    expect(cards()[4].total()).toBe(14);
    expect(cards()[4].page()).toBe(3);
    expect(fixture.nativeElement.querySelector('.kpi-grid')).toBeNull();
  });

  it('uses full-catalogue staff counts instead of treating a page as the total', () => {
    const fixture = TestBed.createComponent(PersonaListComponent);
    fixture.detectChanges();
    const person = {
      id: 1,
      nombre: 'Ana',
      apellido: 'Lopez',
      dni: 123,
      email: 'a@example.com',
      telefono: '123',
      tipoPersona: 'PERSONAL',
      fechaBaja: null,
    };
    http
      .expectOne((r) => r.url.endsWith('/persona/personas'))
      .flush({ content: [person], number: 0, size: 10, totalElements: 40, totalPages: 4 });
    http
      .expectOne((r) => r.url.endsWith('/persona/stats'))
      .flush({ total: 40, activos: 35, inactivos: 5, staff: 30, clients: 10 });
    fixture.detectChanges();
    const cards = fixture.debugElement
      .queryAll(By.directive(KpiCardComponent))
      .map((item) => item.componentInstance as KpiCardComponent);
    expect(cards).toHaveLength(5);
    expect(cards[2].total()).toBe(40);
    expect(cards[2].page()).toBe(1);
    expect(cards[0].total()).toBe(30);
    expect(cards[0].page()).toBe(1);
    expect(fixture.nativeElement.querySelector('.kpi-grid')).toBeNull();
  });

  it('keeps product global counts alongside per-page counts and inventory value', () => {
    const fixture = TestBed.createComponent(ProductoListComponent);
    fixture.detectChanges();
    http
      .expectOne((r) => r.url.endsWith('/producto/filtrar'))
      .flush({
        content: [
          {
            id: 1,
            nombre: 'Rice',
            precio: 25,
            stockActual: 10,
            stockMinimo: 2,
            tipo: 'INSUMO',
            unidadMedida: 'KILOGRAMO',
            activo: true,
          },
        ],
        number: 0,
        size: 10,
        totalElements: 30,
        totalPages: 3,
      });
    http
      .expectOne((r) => r.url.endsWith('/producto/stats'))
      .flush({
        total: 30,
        activos: 20,
        inactivos: 10,
        insumos: 15,
        acompanantes: 5,
        bebidas: 10,
        valorInventario: 10000,
      });
    fixture.detectChanges();
    const cards = fixture.debugElement
      .queryAll(By.directive(KpiCardComponent))
      .map((item) => item.componentInstance as KpiCardComponent);
    expect(cards).toHaveLength(7);
    expect(cards[4].total()).toBe(30);
    expect(cards[4].page()).toBe(1);
    expect(cards[0].total()).toBe(15);
    expect(cards[0].page()).toBe(1);
    expect(cards.every((card) => card.loading())).toBe(true);
    expect(fixture.nativeElement.querySelector('.kpi-grid')).toBeNull();
  });

  it('shows unavailable global staff totals without hiding successfully loaded records', () => {
    const fixture = TestBed.createComponent(PersonaListComponent);
    fixture.detectChanges();
    http
      .expectOne((r) => r.url.endsWith('/persona/personas'))
      .flush({ content: [], number: 0, size: 10, totalElements: 0, totalPages: 0 });
    http
      .expectOne((r) => r.url.endsWith('/persona/stats'))
      .flush(null, { status: 503, statusText: 'Unavailable' });
    fixture.detectChanges();
    const cards = fixture.debugElement.queryAll(By.directive(KpiCardComponent));
    expect((cards[2].componentInstance as KpiCardComponent).total()).toBeNull();
    expect((cards[2].componentInstance as KpiCardComponent).page()).toBe(0);
  });
});
