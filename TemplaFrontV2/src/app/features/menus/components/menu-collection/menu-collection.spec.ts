import { TestBed } from '@angular/core/testing';
import { MenuCollectionComponent } from './menu-collection';

describe('MenuCollectionComponent', () => {
  it.each(['cards', 'list'])('keeps the same status and actions in %s view', (view) => {
    const fixture = TestBed.createComponent(MenuCollectionComponent);
    fixture.componentRef.setInput('view', view);
    fixture.componentRef.setInput('menus', [
      {
        id: 1,
        nombre: 'Lunch',
        precio: 100,
        activo: false,
        productos: [{ idPlato: 3 }],
        disponibleDesde: null,
        disponibleHasta: null,
      },
    ]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Inactive');
    expect(fixture.nativeElement.textContent).toContain('Dish #3');
    expect(fixture.nativeElement.querySelector('button[aria-label="Edit Lunch"]')).toBeNull();
    fixture.componentRef.setInput('canManage', true);
    fixture.detectChanges();
    const edit = vi.fn();
    const toggle = vi.fn();
    fixture.componentInstance.edit.subscribe(edit);
    fixture.componentInstance.toggle.subscribe(toggle);
    fixture.nativeElement.querySelector('button[aria-label="Edit Lunch"]').click();
    fixture.nativeElement.querySelector('button[aria-label="Activate: Lunch"]').click();
    expect(edit).toHaveBeenCalledOnce();
    expect(toggle).toHaveBeenCalledOnce();
    fixture.componentRef.setInput('busy', 1);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('button[aria-label="Edit Lunch"]').disabled).toBe(
      true,
    );
    expect(fixture.nativeElement.textContent).toContain('Updating menu');
  });
});
