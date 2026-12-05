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

  beforeEach(() => localStorage.removeItem('templa:dishes:view'));

  async function setup(waitForLoading = true) {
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
      .flush({
        total: 30,
        available: 22,
        unavailable: 8,
        starters: 5,
        mains: 15,
        desserts: 6,
        beverages: 4,
      });
    fixture.detectChanges();
    if (waitForLoading) {
      await new Promise((resolve) => setTimeout(resolve, 860));
      fixture.detectChanges();
    }
    return fixture;
  }
  afterEach(() => {
    for (const req of http?.match((r) => r.url.endsWith('/platos/stats')) ?? [])
      req.flush({ total: 30, available: 22, unavailable: 8 });
    http?.verify();
    vi.restoreAllMocks();
    localStorage.removeItem('templa:dishes:view');
  });

  it('renders the migrated dish catalogue and photo fallback', async () => {
    const fixture = await setup();
    expect(fixture.nativeElement.textContent).toContain('Dishes');
    const cards = fixture.nativeElement.querySelectorAll('app-kpi-card');
    expect(cards).toHaveLength(7);
    expect(cards[4].textContent).toContain('30');
    expect(cards[4].textContent).toContain('This page');
    expect(cards[0].textContent).toContain('Starters');
    expect(cards[0].textContent).toContain('5');
    expect(cards[1].textContent).toContain('15');
    expect(cards[1].textContent).toContain('1');
    expect(fixture.nativeElement.textContent).not.toContain('Clear filters');
    const badge = fixture.nativeElement.querySelector('article .absolute.top-3.right-3');
    expect(badge.textContent).toContain('Available');
    expect(fixture.nativeElement.textContent).toContain('Risotto');
    expect(fixture.nativeElement.textContent).toContain('Main course');
    expect(fixture.nativeElement.textContent).toContain('Ingredient #3');
  });

  it('switches to a list with the same colours and actions without reloading data', async () => {
    const fixture = await setup();
    const categoryClasses = fixture.nativeElement.querySelector(
      'article [aria-label^="Category:"]',
    ).className;
    const statusClasses = fixture.nativeElement.querySelector(
      'article .absolute.top-3.right-3 span',
    ).className;
    fixture.nativeElement.querySelector('button[aria-label="List view"]').click();
    fixture.detectChanges();
    const table = fixture.nativeElement.querySelector('table');
    expect(table).not.toBeNull();
    expect(fixture.nativeElement.querySelector('article')).toBeNull();
    expect(table.textContent).toContain('Risotto');
    expect(table.textContent).toContain('Ingredient #3');
    expect(table.querySelector('[aria-label="Category: Main course"]').className).toBe(
      categoryClasses,
    );
    expect(table.querySelector('[aria-label="Availability: Available"]').className).toBe(
      statusClasses,
    );
    expect(table.querySelector('button[aria-label="Remove Risotto"]')).toBeNull();
    table.querySelector('button[aria-label="Edit Risotto"]').click();
    expect(fixture.componentInstance.editing()).toEqual(dish);
    expect(fixture.componentInstance.modalOpen()).toBe(true);
    expect(fixture.nativeElement.querySelector('button[aria-label="List view"]')).toBeNull();
    expect(
      fixture.nativeElement.querySelector('button[aria-label="Card view"]').textContent,
    ).toContain('Cards');
    http.expectNone(() => true);
  });

  it('keeps filters and the current page when changing views', async () => {
    const fixture = await setup();
    const catalogue = fixture.componentInstance.catalogue;
    catalogue.setFilters({ type: DishType.Main, status: 'DISPONIBLES', search: 'Rice' });
    http
      .expectOne((r) => r.url.endsWith('/platos/filtrar'))
      .flush({ content: [dish], totalElements: 30, totalPages: 3, number: 0 });
    catalogue.goToPage(1);
    http
      .expectOne((r) => r.url.endsWith('/platos/filtrar'))
      .flush({ content: [dish], totalElements: 30, totalPages: 3, number: 1 });
    const filters = catalogue.filters();
    fixture.nativeElement.querySelector('button[aria-label="List view"]').click();
    fixture.detectChanges();
    fixture.nativeElement.querySelector('button[aria-label="Card view"]').click();
    fixture.detectChanges();
    expect(catalogue.filters()).toEqual(filters);
    expect(catalogue.filters().page).toBe(1);
    http.expectNone(() => true);
  });

  it('keeps one view button and changes its label to the opposite presentation', async () => {
    const fixture = await setup();
    const button = fixture.nativeElement.querySelector('button[aria-controls="dish-catalogue"]');
    expect(
      fixture.nativeElement.querySelectorAll('button[aria-controls="dish-catalogue"]').length,
    ).toBe(1);
    expect(button.textContent).toContain('List');
    expect(button.getAttribute('aria-label')).toBe('List view');
    button.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('button[aria-controls="dish-catalogue"]')).toBe(
      button,
    );
    expect(button.textContent).toContain('Cards');
    expect(button.getAttribute('aria-label')).toBe('Card view');
    button.click();
    fixture.detectChanges();
    expect(button.textContent).toContain('List');
    expect(fixture.nativeElement.querySelector('article')).not.toBeNull();
    http.expectNone(() => true);
  });

  it('restores the saved view preference and persists a new choice', async () => {
    localStorage.setItem('templa:dishes:view', 'list');
    const fixture = await setup();
    expect(fixture.nativeElement.querySelector('table')).not.toBeNull();
    fixture.nativeElement.querySelector('button[aria-label="Card view"]').click();
    fixture.detectChanges();
    expect(localStorage.getItem('templa:dishes:view')).toBe('cards');
    expect(fixture.nativeElement.querySelector('article')).not.toBeNull();
  });

  it('falls back to cards for invalid or inaccessible storage and still allows switching', async () => {
    localStorage.setItem('templa:dishes:view', 'unknown');
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('Storage blocked');
    });
    const fixture = await setup();
    expect(fixture.nativeElement.querySelector('article')).not.toBeNull();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Storage blocked');
    });
    fixture.nativeElement.querySelector('button[aria-label="List view"]').click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('table')).not.toBeNull();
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

  it.each(['cards', 'list'])(
    'offers removal only for unavailable dishes in %s view',
    async (view) => {
      localStorage.setItem('templa:dishes:view', view);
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
    },
  );

  it('matches the loading skeleton to the selected view without fetching again', async () => {
    localStorage.setItem('templa:dishes:view', 'list');
    const fixture = await setup(false);
    expect(
      fixture.nativeElement
        .querySelector('[aria-label="Dish catalogue"]')
        .getAttribute('aria-busy'),
    ).toBe('true');
    expect(fixture.nativeElement.querySelector('[aria-hidden="true"] table')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('table button')).toBeNull();
    fixture.nativeElement.querySelector('button[aria-label="Card view"]').click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('table')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Loading dishes');
    http.expectNone(() => true);
  });

  it.each(['empty', 'error'])(
    'keeps the shared %s state available in either view',
    async (state) => {
      localStorage.setItem('templa:dishes:view', 'list');
      const fixture = await setup();
      fixture.componentInstance.catalogue.load();
      const request = http.expectOne((r) => r.url.endsWith('/platos/filtrar'));
      if (state === 'empty')
        request.flush({ content: [], totalElements: 0, totalPages: 0, number: 0 });
      else
        request.flush(
          { mensaje: 'Server unavailable' },
          { status: 500, statusText: 'Server error' },
        );
      fixture.detectChanges();
      await new Promise((resolve) => setTimeout(resolve, 860));
      fixture.detectChanges();
      const message =
        state === 'empty' ? 'Your next creation starts here' : 'Could not load dishes';
      expect(fixture.nativeElement.textContent).toContain(message);
      fixture.nativeElement.querySelector('button[aria-label="Card view"]').click();
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).toContain(message);
      expect(fixture.nativeElement.querySelector('app-pagination')).toBeNull();
      http.expectNone(() => true);
    },
  );

  it('uses the existing availability action and disables row actions while it is pending', async () => {
    localStorage.setItem('templa:dishes:view', 'list');
    const fixture = await setup();
    vi.spyOn(Swal, 'fire').mockResolvedValue({
      isConfirmed: true,
      isDenied: false,
      isDismissed: false,
    });
    fixture.nativeElement.querySelector('button[aria-label="Make unavailable: Risotto"]').click();
    await Promise.resolve();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('tbody tr').getAttribute('aria-busy')).toBe('true');
    expect(fixture.nativeElement.querySelector('button[aria-label="Edit Risotto"]').disabled).toBe(
      true,
    );
    http.expectOne((r) => r.url.includes('activarDesactivarPlato')).flush({});
    http
      .expectOne((r) => r.url.endsWith('/platos/filtrar'))
      .flush({
        content: [{ ...dish, disponible: false }],
        totalElements: 1,
        totalPages: 1,
        number: 0,
      });
    expect(fixture.componentInstance.busyDish()).toBeNull();
    expect(localStorage.getItem('templa:dishes:view')).toBe('list');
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
