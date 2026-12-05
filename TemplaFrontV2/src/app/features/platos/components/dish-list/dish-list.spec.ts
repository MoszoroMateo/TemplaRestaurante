import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { DishListComponent } from './dish-list';
import { Dish, DishType } from '../../models/dish.model';
import Swal from 'sweetalert2';

describe('DishListComponent', () => {
  const dish: Dish = {
    idPlato: 7,
    nombre: 'Risotto',
    descripcion: 'Rice with vegetables',
    precio: 12000,
    tipoPlato: DishType.Main,
    disponible: true,
    foto: null,
    ingredientes: [{ idProducto: 3, cantidad: 0.2 }],
  };
  let http: HttpTestingController;

  async function setup() {
    await TestBed.configureTestingModule({
      imports: [DishListComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(DishListComponent);
    fixture.detectChanges();
    http
      .expectOne((r) => r.url.endsWith('/platos/filtrar'))
      .flush({ content: [dish], totalElements: 1, totalPages: 1, number: 0 });
    http
      .expectOne((r) => r.url.endsWith('/producto/insumos'))
      .flush({ content: [], number: 0, totalPages: 0 });
    http
      .expectOne((r) => r.url.endsWith('/platos/stats'))
      .flush({ total: 30, available: 22, unavailable: 8 });
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve, 860));
    fixture.detectChanges();
    return fixture;
  }
  afterEach(() => {
    for (const req of http?.match((r) => r.url.endsWith('/platos/stats')) ?? [])
      req.flush({ total: 30, available: 22, unavailable: 8 });
    http?.verify();
    vi.restoreAllMocks();
  });

  it('renders the migrated dish catalogue and photo fallback', async () => {
    const fixture = await setup();
    expect(fixture.nativeElement.textContent).toContain('Dishes');
    const cards = fixture.nativeElement.querySelectorAll('app-kpi-card');
    expect(cards[0].textContent).toContain('30');
    expect(cards[0].textContent).toContain('This page');
    expect(fixture.nativeElement.textContent).not.toContain('Clear filters');
    const badge = fixture.nativeElement.querySelector('article .absolute.top-3.right-3');
    expect(badge.textContent).toContain('Available');
    expect(fixture.nativeElement.textContent).toContain('Risotto');
    expect(fixture.nativeElement.textContent).toContain('Main course');
    expect(fixture.nativeElement.textContent).toContain('Ingredient #3');
  });

  it('keeps the editor open and shows server validation errors', async () => {
    const fixture = await setup();
    const component = fixture.componentInstance;
    component.openEdit(dish);
    component.saveDish({
      dish: {
        nombre: dish.nombre,
        descripcion: dish.descripcion,
        precio: dish.precio,
        tipoPlato: dish.tipoPlato,
        ingredientes: dish.ingredientes,
      },
    });
    http
      .expectOne((r) => r.url.endsWith('/platos/actualizar'))
      .flush({ mensaje: 'Duplicate name' }, { status: 409, statusText: 'Conflict' });
    expect(component.modalOpen()).toBe(true);
    expect(component.saving()).toBe(false);
    expect(component.saveError()).toBe('Duplicate name');
  });

  it('keeps the parent editor and its unsaved recipe when the native photo picker is cancelled', async () => {
    const fixture = await setup();
    fixture.componentInstance.openEdit(dish);
    fixture.detectChanges();
    const name = fixture.nativeElement.querySelector('#dish-name') as HTMLInputElement;
    name.value = 'Unsaved dish name';
    name.dispatchEvent(new Event('input', { bubbles: true }));
    const file = fixture.nativeElement.querySelector('input[type="file"]') as HTMLInputElement;
    file.dispatchEvent(new Event('cancel', { bubbles: true }));
    fixture.detectChanges();
    expect(fixture.componentInstance.modalOpen()).toBe(true);
    expect(fixture.nativeElement.querySelector('#dish-name').value).toBe('Unsaved dish name');
    fixture.nativeElement.querySelector('button[aria-label="Close dish form"]').click();
    fixture.detectChanges();
      expect(fixture.componentInstance.modalOpen()).toBe(true);
      fixture.nativeElement.querySelectorAll('app-discard-changes button')[1].click();
      fixture.detectChanges();
    expect(fixture.componentInstance.modalOpen()).toBe(false);
  });

  it('offers removal only for unavailable dishes', async () => {
    const fixture = await setup();
    expect(fixture.nativeElement.querySelector('button[aria-label="Remove Risotto"]')).toBeNull();
    fixture.componentInstance.catalogue.load();
    http
      .expectOne((r) => r.url.endsWith('/platos/filtrar'))
      .flush({
        content: [{ ...dish, disponible: false }],
        totalElements: 1,
        totalPages: 1,
        number: 0,
      });
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve, 860));
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector('button[aria-label="Remove Risotto"]'),
    ).not.toBeNull();
  });

  it('refuses removal of an available dish before asking for confirmation', async () => {
    const fixture = await setup();
    const confirm = vi.spyOn(Swal, 'fire');
    await fixture.componentInstance.confirmRemove(dish);
    expect(confirm).not.toHaveBeenCalled();
    http.expectNone((r) => r.url.includes('/borrar/'));
  });

  it('refreshes the current filters after saving without losing availability', async () => {
    const fixture = await setup();
    vi.spyOn(Swal, 'fire').mockResolvedValue({
      isConfirmed: true,
      isDenied: false,
      isDismissed: false,
    });
    const component = fixture.componentInstance;
    component.openEdit(dish);
    component.saveDish({
      dish: {
        nombre: 'Updated risotto',
        descripcion: dish.descripcion,
        precio: dish.precio,
        tipoPlato: dish.tipoPlato,
        ingredientes: dish.ingredientes,
      },
    });
    http
      .expectOne((r) => r.url.endsWith('/platos/actualizar'))
      .flush({ ...dish, nombre: 'Updated risotto' });
    http
      .expectOne((r) => r.url.endsWith('/platos/filtrar'))
      .flush({ content: [dish], totalElements: 1, totalPages: 1, number: 0 });
    expect(component.modalOpen()).toBe(false);
    expect(component.saving()).toBe(false);
  });

  it('does not toggle availability when confirmation is cancelled', async () => {
    const fixture = await setup();
    vi.spyOn(Swal, 'fire').mockResolvedValue({
      isConfirmed: false,
      isDenied: false,
      isDismissed: true,
    });
    await fixture.componentInstance.confirmAvailability(dish);
    http.expectNone((r) => r.url.includes('activarDesactivarPlato'));
  });

  it('shows the backend stock warning after a confirmed availability change', async () => {
    const fixture = await setup();
    const alert = vi
      .spyOn(Swal, 'fire')
      .mockResolvedValue({ isConfirmed: true, isDenied: false, isDismissed: false });
    await fixture.componentInstance.confirmAvailability({ ...dish, disponible: false });
    http
      .expectOne((r) => r.url.includes('activarDesactivarPlato'))
      .flush({ mensaje: 'Rice has low stock' });
    http
      .expectOne((r) => r.url.endsWith('/platos/filtrar'))
      .flush({ content: [dish], totalElements: 1, totalPages: 1, number: 0 });
    expect(alert).toHaveBeenLastCalledWith(
      expect.objectContaining({ icon: 'warning', text: 'Rice has low stock' }),
    );
  });

  it('removes a dish only after confirmation and refreshes the catalogue', async () => {
    const fixture = await setup();
    vi.spyOn(Swal, 'fire').mockResolvedValue({
      isConfirmed: true,
      isDenied: false,
      isDismissed: false,
    });
    await fixture.componentInstance.confirmRemove({ ...dish, disponible: false });
    http.expectOne((r) => r.url.endsWith('/platos/borrar/7')).flush(null);
    http
      .expectOne((r) => r.url.endsWith('/platos/filtrar'))
      .flush({ content: [], totalElements: 0, totalPages: 0, number: 0 });
  });
});
