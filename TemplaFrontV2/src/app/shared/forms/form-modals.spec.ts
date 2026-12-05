import { TestBed } from '@angular/core/testing';
import { DishModalComponent } from '../../features/platos/components/dish-modal/dish-modal';
import { ProductoModalComponent } from '../../features/productos/components/producto-modal/producto-modal';
import { UsuarioModalComponent } from '../../features/usuarios/components/usuario-modal/usuario-modal';
import { PersonaModalComponent } from '../../features/personas/components/persona-modal/persona-modal';

describe.each([
  { label: 'Dishes', component: DishModalComponent },
  { label: 'Products', component: ProductoModalComponent },
  { label: 'Users', component: UsuarioModalComponent },
  { label: 'Staff', component: PersonaModalComponent },
])('$label form dismissal', ({ component }) => {
  async function setup(edit = false) {
    await TestBed.configureTestingModule({ imports: [component] }).compileComponents();
    const fixture = TestBed.createComponent<
      DishModalComponent | ProductoModalComponent | UsuarioModalComponent | PersonaModalComponent
    >(component);
    const instance = fixture.componentInstance;
    if (edit) {
      if (!(instance instanceof DishModalComponent))
        fixture.componentRef.setInput('isEditMode', true);
      if (instance instanceof DishModalComponent) {
        fixture.componentRef.setInput('dish', {
          idPlato: 1,
          nombre: 'Original',
          descripcion: 'Original description',
          precio: 10,
          tipoPlato: 'PRINCIPAL',
          ingredientes: [{ idProducto: 3, cantidad: 1 }],
          foto: null,
        });
      } else if (instance instanceof ProductoModalComponent) {
        fixture.componentRef.setInput('productoData', {
          id: 1,
          nombre: 'Original',
          precio: 10,
          stockActual: 1,
          stockMinimo: 0,
          tipo: 'INSUMO',
          unidadMedida: 'UNIDAD',
          activo: true,
        });
      } else if (instance instanceof UsuarioModalComponent) {
        fixture.componentRef.setInput('usuarioData', {
          id: 1,
          username: 'Original',
          rolUsuario: 'MOZO',
          activo: true,
        });
      } else {
        fixture.componentRef.setInput('personaData', {
          id: 1,
          nombre: 'Original',
          apellido: 'Person',
          dni: 12345678,
          email: 'test@example.com',
          telefono: '123456',
          tipoPersona: 'PERSONAL',
        });
      }
    }
    fixture.detectChanges();
    const dismissed = vi.fn();
    if (instance instanceof DishModalComponent) instance.dismiss.subscribe(dismissed);
    else instance.cancel.subscribe(dismissed);
    const dialog = fixture.nativeElement.querySelector(
      'dialog[appFormDialog]',
    ) as HTMLDialogElement;
    vi.spyOn(dialog, 'getBoundingClientRect').mockReturnValue({
      left: 10,
      right: 100,
      top: 10,
      bottom: 100,
    } as DOMRect);
    const change = () => {
      const input = dialog.querySelector('input')!;
      input.value = 'Unsaved name';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      fixture.detectChanges();
    };
    const outside = () => {
      dialog.dispatchEvent(
        new MouseEvent('pointerdown', { clientX: 0, clientY: 0, bubbles: true }),
      );
      dialog.dispatchEvent(new MouseEvent('click', { clientX: 0, clientY: 0, bubbles: true }));
      fixture.detectChanges();
    };
    return { fixture, dialog, dismissed, change, outside };
  }

  it('closes an unchanged form on a deliberate backdrop click', async () => {
    const { outside, dismissed } = await setup();
    outside();
    expect(dismissed).toHaveBeenCalledOnce();
  });

  it('does not treat initial edit values or reverted edits as unsaved changes', async () => {
    const { dialog, change, outside, dismissed, fixture } = await setup(true);
    const input = dialog.querySelector('input')!;
    const original = input.value;
    change();
    input.value = original;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    outside();
    expect(dismissed).toHaveBeenCalledOnce();
    expect(fixture.nativeElement.querySelector('app-discard-changes')).toBeNull();
  });

  it('preserves changes on Keep editing and Escape, then closes on explicit discard', async () => {
    const { fixture, change, outside, dismissed, dialog } = await setup();
    change();
    outside();
    expect(dismissed).not.toHaveBeenCalled();
    const confirmation = () => fixture.nativeElement.querySelector('app-discard-changes');
    expect(confirmation()).not.toBeNull();
    confirmation().querySelector('button').click();
    fixture.detectChanges();
    expect(confirmation()).toBeNull();
    expect(dialog.querySelector('input')!.value).toBe('Unsaved name');
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
    fixture.detectChanges();
    const escape = new Event('cancel', { bubbles: true, cancelable: true });
    confirmation().querySelector('dialog').dispatchEvent(escape);
    fixture.detectChanges();
    expect(escape.defaultPrevented).toBe(true);
    expect(confirmation()).toBeNull();
    expect(dismissed).not.toHaveBeenCalled();
    outside();
    confirmation().querySelectorAll('button')[1].click();
    expect(dismissed).toHaveBeenCalledOnce();
  });

  it('blocks backdrop, Escape and close button while saving', async () => {
    const { fixture, outside, dialog, dismissed } = await setup();
    fixture.componentRef.setInput('saving', true);
    fixture.detectChanges();
    outside();
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
    dialog.querySelector<HTMLButtonElement>('button[type="button"]')!.click();
    expect(dismissed).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('app-discard-changes')).toBeNull();
  });

  it('ignores dialog padding and a drag from the form to the backdrop', async () => {
    const { dialog, dismissed } = await setup();
    dialog.dispatchEvent(new MouseEvent('pointerdown', { clientX: 20, clientY: 20 }));
    dialog.dispatchEvent(new MouseEvent('click', { clientX: 20, clientY: 20 }));
    dialog.querySelector('input')!.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
    dialog.dispatchEvent(new MouseEvent('click', { clientX: 0, clientY: 0 }));
    expect(dismissed).not.toHaveBeenCalled();
  });
});
