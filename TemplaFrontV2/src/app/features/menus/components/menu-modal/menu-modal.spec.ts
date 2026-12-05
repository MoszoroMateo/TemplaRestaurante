import { TestBed } from '@angular/core/testing';
import { MenuModalComponent } from './menu-modal';
import { Menu } from '../../models/menu.model';

describe('MenuModalComponent', () => {
  it('adds a selected dish through the shared controls without submitting', () => {
    const fixture = setup();
    const component = fixture.componentInstance;
    const save = vi.fn();
    component.save.subscribe(save);
    fixture.nativeElement.querySelector('#menu-item').click();
    fixture.detectChanges();
    fixture.nativeElement.querySelector('#menu-item-options-0').click();
    fixture.detectChanges();
    fixture.nativeElement.querySelector('button[appAddContent]').click();
    fixture.detectChanges();
    expect(component.form.controls.productos.getRawValue()).toEqual(['dish:3']);
    expect(component.choice.value).toBe('');
    expect(save).not.toHaveBeenCalled();
    expect(component.form.touched).toBe(false);
  });
  const existing: Menu = {
    id: 1,
    nombre: 'Lunch',
    descripcion: 'Seasonal menu',
    precio: 100,
    disponibleDesde: '2026-12-01',
    disponibleHasta: null,
    activo: false,
    productos: [{ idPlato: 3 }, { idProducto: 3 }, { idPlato: 99 }],
  };
  function setup(menu?: Menu, readonly = false) {
    const fixture = TestBed.createComponent(MenuModalComponent);
    fixture.componentRef.setInput('menu', menu);
    fixture.componentRef.setInput('readonly', readonly);
    fixture.componentRef.setInput('items', [
      { id: 3, nombre: 'Risotto', tipo: 'PLATO', disponible: true },
      { id: 3, nombre: 'Drink', tipo: 'BEBIDA', disponible: true },
      { id: 4, nombre: 'Unavailable', tipo: 'PLATO', disponible: false },
    ]);
    fixture.detectChanges();
    return fixture;
  }

  it('validates name, finite positive price, inclusive date range and at least one item', () => {
    const fixture = setup();
    const component = fixture.componentInstance;
    const save = vi.fn();
    component.save.subscribe(save);
    component.form.patchValue({
      nombre: '  ',
      precio: 0,
      disponibleDesde: '2026-12-06',
      disponibleHasta: '2026-12-05',
    });
    component.submit();
    expect(save).not.toHaveBeenCalled();
    expect(component.form.touched).toBe(true);
    component.form.patchValue({ nombre: 'Lunch', precio: 100, disponibleHasta: '2026-12-06' });
    component.choice.setValue('dish:3');
    component.addItem();
    component.submit();
    expect(save).toHaveBeenCalledWith(
      expect.objectContaining({ nombre: 'Lunch', productos: [{ idPlato: 3 }] }),
    );
  });

  it('preserves absent and inactive references and both kinds with the same numeric id on edit', () => {
    const fixture = setup(existing);
    const component = fixture.componentInstance;
    const save = vi.fn();
    component.save.subscribe(save);
    expect(fixture.nativeElement.textContent).toContain('Dish #99');
    component.submit();
    expect(save).toHaveBeenCalledWith(expect.objectContaining({ productos: existing.productos }));
    component.choice.setValue('dish:4');
    component.addItem();
    expect(component.form.controls.productos.length).toBe(3);
    component.choice.setValue('dish:3');
    component.addItem();
    expect(component.form.controls.productos.length).toBe(3);
  });

  it('confirms unsaved composition changes and blocks all dismiss/save paths while saving', () => {
    const fixture = setup(existing);
    const component = fixture.componentInstance;
    const dismiss = vi.fn();
    const save = vi.fn();
    component.dismiss.subscribe(dismiss);
    component.save.subscribe(save);
    component.removeItem(0);
    component.close();
    fixture.detectChanges();
    expect(dismiss).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('app-discard-changes')).not.toBeNull();
    fixture.nativeElement.querySelector('app-discard-changes button').click();
    fixture.detectChanges();
    fixture.componentRef.setInput('saving', true);
    fixture.detectChanges();
    component.close();
    component.submit();
    component.removeItem(0);
    expect(component.form.controls.productos.length).toBe(2);
    expect(dismiss).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
  });

  it('provides a read-only detail view without allowing mutations', () => {
    const fixture = setup(existing, true);
    const component = fixture.componentInstance;
    const save = vi.fn();
    component.save.subscribe(save);
    component.removeItem(0);
    component.submit();
    expect(component.form.controls.productos.length).toBe(3);
    expect(save).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('button[type="submit"]')).toBeNull();
  });
});
