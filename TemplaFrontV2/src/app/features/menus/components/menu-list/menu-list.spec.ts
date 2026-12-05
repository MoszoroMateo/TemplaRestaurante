import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService } from '../../../../core/services/auth-service';
import { RolUsuario } from '../../../../core/models/auth.model';
import { MenuListComponent } from './menu-list';
import { MenuModalComponent } from '../menu-modal/menu-modal';
import { Menu, MenuDraft } from '../../models/menu.model';
import Swal from 'sweetalert2';

describe('Menus catalogue integration', () => {
  let http: HttpTestingController;
  const menu: Menu = {
    id: 7,
    nombre: 'Seasonal Lunch',
    descripcion: 'A seasonal selection',
    precio: 12000,
    disponibleDesde: '2026-01-01',
    disponibleHasta: '2027-12-31',
    activo: true,
    productos: [{ idPlato: 3 }, { idProducto: 3 }],
  };
  const stats = { total: 30, active: 22, inactive: 8 };
  const page = { content: [menu], totalElements: 1, totalPages: 1, number: 0 };
  beforeEach(() => {
    localStorage.removeItem('templa:menus:view');
    localStorage.removeItem('templa:dishes:view');
  });
  afterEach(() => {
    for (const request of http?.match((r) => r.url.endsWith('/menu/stats')) ?? [])
      request.flush(stats);
    http?.verify();
    vi.restoreAllMocks();
    localStorage.removeItem('templa:menus:view');
    localStorage.removeItem('templa:dishes:view');
  });
  async function setup(role = RolUsuario.ADMINISTRADOR, wait = true) {
    await TestBed.configureTestingModule({
      imports: [MenuListComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { getUserRole: () => role } },
      ],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(MenuListComponent);
    fixture.detectChanges();
    http.expectOne((r) => r.url.endsWith('/menu/filtrar')).flush(page);
    http.expectOne((r) => r.url.endsWith('/menu/stats')).flush(stats);
    http
      .expectOne((r) => r.url.endsWith('/menu/items'))
      .flush([
        { id: 3, nombre: 'Risotto', tipo: 'PLATO', disponible: true },
        { id: 3, nombre: 'Drink', tipo: 'BEBIDA', disponible: true },
      ]);
    fixture.detectChanges();
    if (wait) {
      await new Promise((resolve) => setTimeout(resolve, 860));
      fixture.detectChanges();
    }
    return fixture;
  }

  it('renders global and page KPIs, cards and resolved content names', async () => {
    const fixture = await setup();
    const kpis = fixture.nativeElement.querySelectorAll('app-kpi-card');
    expect(kpis[0].textContent).toContain('30');
    expect(kpis[0].textContent).toContain('This page');
    expect(fixture.nativeElement.querySelectorAll('article').length).toBe(1);
    expect(fixture.nativeElement.textContent).toContain('Risotto');
    expect(fixture.nativeElement.textContent).toContain('Drink');
    expect(
      fixture.nativeElement.querySelector('[aria-label="Filter menus"] [aria-label="Status"]'),
    ).not.toBeNull();
    expect(fixture.nativeElement.querySelector('app-pagination')).not.toBeNull();
  });

  it('switches views without reloading or sharing Dishes preference', async () => {
    localStorage.setItem('templa:dishes:view', 'list');
    const fixture = await setup();
    fixture.nativeElement.querySelector('button[aria-label="List view"]').click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('table')).not.toBeNull();
    expect(localStorage.getItem('templa:menus:view')).toBe('list');
    expect(localStorage.getItem('templa:dishes:view')).toBe('list');
    fixture.nativeElement.querySelector('button[aria-label="Card view"]').click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('article')).not.toBeNull();
    expect(localStorage.getItem('templa:dishes:view')).toBe('list');
    http.expectNone(() => true);
  });

  it('keeps failed saves editable and sends real composition ids on retry', async () => {
    const fixture = await setup();
    const component = fixture.componentInstance;
    vi.spyOn(Swal, 'fire').mockResolvedValue({
      isConfirmed: true,
      isDenied: false,
      isDismissed: false,
    });
    component.openNew();
    fixture.detectChanges();
    const editor = fixture.debugElement.query(By.directive(MenuModalComponent))
      .componentInstance as MenuModalComponent;
    editor.form.patchValue({ nombre: 'Lunch', precio: 150, disponibleDesde: '2026-12-01' });
    editor.choice.setValue('dish:3');
    editor.addItem();
    editor.choice.setValue('product:3');
    editor.addItem();
    editor.submit();
    const request = http.expectOne((r) => r.url.endsWith('/menu/crear'));
    expect(request.request.body.productos).toEqual([{ idPlato: 3 }, { idProducto: 3 }]);
    request.flush({ mensaje: 'Check menu name' }, { status: 409, statusText: 'Conflict' });
    fixture.detectChanges();
    expect(component.modalOpen()).toBe(true);
    expect(component.saving()).toBe(false);
    expect(fixture.nativeElement.textContent).toContain('Check menu name');
    editor.submit();
    http.expectOne((r) => r.url.endsWith('/menu/crear')).flush(menu);
    http.expectOne((r) => r.url.endsWith('/menu/filtrar')).flush(page);
    expect(component.modalOpen()).toBe(false);
  });

  it('shows activation warnings as plain text and refreshes global totals', async () => {
    const fixture = await setup();
    const alert = vi
      .spyOn(Swal, 'fire')
      .mockResolvedValue({ isConfirmed: true, isDenied: false, isDismissed: false });
    await fixture.componentInstance.confirmStatus({ ...menu, activo: false });
    expect(fixture.componentInstance.busy()).toBe(7);
    http
      .expectOne((r) => r.url.endsWith('/menu/activar-desactivar/7'))
      .flush({ mensaje: '<b>Low stock</b>' });
    http.expectOne((r) => r.url.endsWith('/menu/filtrar')).flush(page);
    expect(alert).toHaveBeenLastCalledWith(
      expect.objectContaining({ icon: 'warning', text: '<b>Low stock</b>' }),
    );
    expect(fixture.componentInstance.busy()).toBeNull();
  });

  it('allows clients to read details but blocks direct mutation attempts', async () => {
    const fixture = await setup(RolUsuario.CLIENTE);
    const component = fixture.componentInstance;
    const alert = vi.spyOn(Swal, 'fire');
    expect(fixture.nativeElement.textContent).not.toContain('New Menu');
    expect(
      fixture.nativeElement.querySelector('button[aria-label="Edit Seasonal Lunch"]'),
    ).toBeNull();
    component.openNew();
    expect(component.modalOpen()).toBe(false);
    component.openMenu(menu);
    fixture.detectChanges();
    expect(component.readonly()).toBe(true);
    expect(fixture.nativeElement.querySelector('app-menu-modal button[type="submit"]')).toBeNull();
    component.saveMenu(menu as MenuDraft);
    await component.confirmStatus(menu);
    expect(alert).not.toHaveBeenCalled();
    http.expectNone(() => true);
  });

  it('keeps labels static while matching the skeleton to the requested view', async () => {
    const fixture = await setup(RolUsuario.ADMINISTRADOR, false);
    expect(
      fixture.nativeElement
        .querySelector('[aria-label="Menu catalogue"]')
        .getAttribute('aria-busy'),
    ).toBe('true');
    expect(fixture.nativeElement.querySelector('app-catalogue-skeleton')).not.toBeNull();
    fixture.nativeElement.querySelector('button[aria-label="List view"]').click();
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector('app-catalogue-skeleton .overflow-hidden'),
    ).not.toBeNull();
  });
});
