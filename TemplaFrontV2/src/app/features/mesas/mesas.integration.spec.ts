import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Page } from '../../core/models/page.model';
import { MesaListComponent } from './components/mesa-list/mesa-list';
import { GetMesaDto } from './models/mesa.model';

describe('Tables list', () => {
  const mesa: GetMesaDto = {
    idMesa: 11,
    numeroMesa: 'Patio 11',
    estadoMesa: 'DISPONIBLE',
    posX: null,
    posY: null,
    piso: null,
  };
  let fixture: ComponentFixture<MesaListComponent>;
  let view: HTMLElement;
  let http: HttpTestingController;

  function respondWithPage(number: number, totalElements: number, content: GetMesaDto[]) {
    const request = http.expectOne((r) => r.url.endsWith('/mesas/mesasFiltradas'));
    const totalPages = Math.ceil(totalElements / 10);
    expect(request.request.params.get('page')).toBe(String(number));
    expect(request.request.params.get('size')).toBe('10');
    request.flush({
      content,
      totalElements,
      totalPages,
      number,
      size: 10,
      first: number === 0,
      last: number >= totalPages - 1,
      empty: content.length === 0,
    } satisfies Page<GetMesaDto>);
    fixture.detectChanges();
    vi.advanceTimersByTime(181);
    fixture.detectChanges();
    return request.request.params;
  }

  function type(selector: string, value: string): void {
    const input = view.querySelector<HTMLInputElement>(selector)!;
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
  }

  function setStatus(label: string): void {
    view.querySelector<HTMLInputElement>('dialog [role="combobox"]')!.click();
    fixture.detectChanges();
    const option = [...view.querySelectorAll<HTMLElement>('dialog [role="option"]')].find(
      (element) => element.textContent.trim() === label,
    )!;
    option.click();
    fixture.detectChanges();
  }

  function submit(): void {
    view
      .querySelector('dialog form')!
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();
  }

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(MesaListComponent);
    view = fixture.nativeElement;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.useRealTimers();
    http.verify();
  });

  it('keeps combined filters on pagination and returns to a valid page after a status change', () => {
    respondWithPage(0, 11, [mesa]);
    type('#mesa-search', '  Patio  ');
    vi.advanceTimersByTime(250);
    expect(respondWithPage(0, 11, [mesa]).get('buscarFiltro')).toBe('Patio');

    view.querySelector<HTMLInputElement>('input[value="DISPONIBLE"]')!.click();
    expect(respondWithPage(0, 11, [mesa]).get('estado')).toBe('DISPONIBLE');

    view.querySelector<HTMLButtonElement>('[aria-label="Page 2"]')!.click();
    const params = respondWithPage(1, 11, [mesa]);
    expect(params.get('buscarFiltro')).toBe('Patio');
    expect(params.get('estado')).toBe('DISPONIBLE');

    view
      .querySelector<HTMLButtonElement>('[aria-label="Change status for table Patio 11"]')!
      .click();
    fixture.detectChanges();
    setStatus('Reserved');
    submit();
    const change = http.expectOne((r) => r.url.endsWith('/mesas/cambiarEstado'));
    expect(change.request.method).toBe('PUT');
    expect(change.request.body).toBeNull();
    expect(change.request.params.get('id')).toBe('11');
    expect(change.request.params.get('nuevoEstado')).toBe('RESERVADA');
    change.flush({ ...mesa, estadoMesa: 'RESERVADA' });

    respondWithPage(1, 10, []);
    expect(respondWithPage(0, 10, []).get('estado')).toBe('DISPONIBLE');
    expect(view.querySelector('[aria-current="page"]')?.textContent?.trim()).toBe('1');
  });

  it('keeps the creation form open on conflict and refreshes the table on a successful retry', () => {
    respondWithPage(0, 0, []);
    view.querySelector<HTMLButtonElement>('header button')!.click();
    fixture.detectChanges();
    type('#mesa-number', '  Patio 11  ');
    setStatus('Available');
    submit();

    const create = http.expectOne((r) => r.url.endsWith('/mesas/crear'));
    expect(create.request.method).toBe('POST');
    expect(create.request.body).toEqual({ numeroMesa: 'Patio 11', estadoMesa: 'DISPONIBLE' });
    create.flush({}, { status: 409, statusText: 'Conflict' });
    fixture.detectChanges();
    expect(view.querySelector('dialog [role="alert"]')?.textContent).toContain('already exists');

    type('#mesa-number', 'Patio 12');
    submit();
    const retry = http.expectOne((r) => r.url.endsWith('/mesas/crear'));
    expect(retry.request.body.numeroMesa).toBe('Patio 12');
    retry.flush({ ...mesa, numeroMesa: 'Patio 12' });
    respondWithPage(0, 1, [{ ...mesa, numeroMesa: 'Patio 12' }]);
    expect(view.querySelector('dialog')).toBeNull();
    expect(view.querySelector('tbody')?.textContent).toContain('Patio 12');
  });
});
