import { TestBed } from '@angular/core/testing';
import { DishModalComponent } from './dish-modal';
import { Dish, DishType } from '../../models/dish.model';
import { TipoProducto, UnidadMedida } from '../../../productos/models/producto.model';

describe('DishModalComponent', () => {
  it('selects numeric ingredient IDs and adds rows without submitting the form', async () => {
    const fixture = await setup();
    const component = fixture.componentInstance;
    const save = vi.fn();
    component.save.subscribe(save);
    fixture.nativeElement.querySelector('#ingredient-0').click();
    fixture.detectChanges();
    fixture.nativeElement.querySelector('#ingredient-0-options-0').click();
    fixture.detectChanges();
    expect(component.rows()[0].controls.idProducto.value).toBe(3);
    fixture.nativeElement.querySelector('button[appAddContent]').click();
    fixture.detectChanges();
    expect(component.rows()).toHaveLength(2);
    expect(save).not.toHaveBeenCalled();
    expect(component.form.controls.nombre.touched).toBe(false);
  });
  it('keeps the editor open when the file picker emits a bubbling cancel event', async () => {
    const fixture = await setup();
    const cancel = vi.fn();
    fixture.componentInstance.dismiss.subscribe(cancel);
    const input = fixture.nativeElement.querySelector('input[type="file"]') as HTMLInputElement;
    input.dispatchEvent(new Event('cancel', { bubbles: true, cancelable: true }));
    expect(cancel).not.toHaveBeenCalled();
    const dialog = fixture.nativeElement.querySelector('dialog') as HTMLDialogElement;
    const escape = new Event('cancel', { cancelable: true });
    dialog.dispatchEvent(escape);
    expect(escape.defaultPrevented).toBe(true);
    expect(cancel).toHaveBeenCalledOnce();
  });
  const dish: Dish = {
    idPlato: 7,
    nombre: 'Risotto',
    descripcion: 'Seasonal vegetables with rice',
    precio: 12000,
    tipoPlato: DishType.Main,
    disponible: false,
    foto: 'https://example.com/dish.jpg',
    ingredientes: [{ idProducto: 3, cantidad: 0.2 }],
  };

  async function setup(existing?: Dish) {
    await TestBed.configureTestingModule({ imports: [DishModalComponent] }).compileComponents();
    const fixture = TestBed.createComponent(DishModalComponent);
    fixture.componentRef.setInput('dish', existing);
    fixture.componentRef.setInput('ingredients', [
      {
        id: 3,
        nombre: 'Rice',
        precio: 5,
        stockActual: 10,
        stockMinimo: 2,
        tipo: TipoProducto.INSUMO,
        unidadMedida: UnidadMedida.KILOGRAMO,
        activo: true,
      },
    ]);
    fixture.detectChanges();
    return fixture;
  }

  it('requires a recipe and prevents blank names, zero prices and zero quantities', async () => {
    const fixture = await setup();
    const component = fixture.componentInstance;
    const save = vi.fn();
    component.save.subscribe(save);
    component.form.patchValue({
      nombre: '   ',
      descripcion: 'Test description',
      precio: 0,
      tipoPlato: DishType.Main,
    });
    component.submit();
    expect(save).not.toHaveBeenCalled();
    expect(component.form.touched).toBe(true);
    component.form.patchValue({ nombre: 'Rice', precio: 5 });
    component.form.controls.ingredientes.at(0).patchValue({ idProducto: 3, cantidad: 0 });
    expect(component.form.invalid).toBe(true);
  });

  it('loads edit data and emits trimmed fields with typed ingredient ids', async () => {
    const fixture = await setup(dish);
    const component = fixture.componentInstance;
    const save = vi.fn();
    component.save.subscribe(save);
    expect(component.form.controls.ingredientes.getRawValue()).toEqual(dish.ingredientes);
    component.form.controls.nombre.setValue('  Updated risotto  ');
    component.submit();
    expect(save).toHaveBeenCalledWith({
      dish: {
        nombre: 'Updated risotto',
        descripcion: dish.descripcion,
        precio: 12000,
        tipoPlato: DishType.Main,
        ingredientes: dish.ingredientes,
      },
      image: undefined,
    });
  });

  it('rejects duplicate ingredients without silently merging the recipe', async () => {
    const fixture = await setup(dish);
    const component = fixture.componentInstance;
    component.addIngredient();
    component.form.controls.ingredientes.at(1).patchValue({ idProducto: 3, cantidad: 0.5 });
    expect(component.form.controls.ingredientes.hasError('duplicate')).toBe(true);
    component.removeIngredient(1);
    expect(component.form.valid).toBe(true);
  });

  it('confirms recipe and photo changes, but closes an untouched edit without prompting', async () => {
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:draft');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const fixture = await setup(dish);
    const component = fixture.componentInstance;
    const dismissed = vi.fn();
    component.dismiss.subscribe(dismissed);
    component.form.controls.ingredientes.at(0).controls.cantidad.setValue(0.5);
    component.close();
    fixture.detectChanges();
    expect(dismissed).not.toHaveBeenCalled();
    fixture.nativeElement.querySelector('app-discard-changes button').click();
    fixture.detectChanges();
    component.form.controls.ingredientes.at(0).controls.cantidad.setValue(0.2);
    component.selectImage(new File(['photo'], 'photo.jpg', { type: 'image/jpeg' }));
    component.close();
    fixture.detectChanges();
    expect(dismissed).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('app-discard-changes')).not.toBeNull();
    fixture.nativeElement.querySelector('app-discard-changes button').click();
    fixture.detectChanges();
    component.resetImage();
    component.close();
    expect(dismissed).toHaveBeenCalledOnce();
    vi.restoreAllMocks();
  });

  it('keeps the last recipe row and blocks submit and cancel while saving', async () => {
    const fixture = await setup(dish);
    const component = fixture.componentInstance;
    component.removeIngredient(0);
    expect(component.form.controls.ingredientes.length).toBe(1);
    fixture.componentRef.setInput('saving', true);
    const save = vi.fn();
    const cancel = vi.fn();
    component.save.subscribe(save);
    component.dismiss.subscribe(cancel);
    component.submit();
    component.close();
    expect(save).not.toHaveBeenCalled();
    expect(cancel).not.toHaveBeenCalled();
  });

  it('rejects unsupported or oversized photos before submitting', async () => {
    const fixture = await setup(dish);
    const component = fixture.componentInstance;
    component.selectImage(new File(['bad'], 'bad.svg', { type: 'image/svg+xml' }));
    expect(component.imageError()).toContain('JPEG');
    expect(component.selectedImage()).toBeUndefined();
    const large = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'large.jpg', {
      type: 'image/jpeg',
    });
    component.selectImage(large);
    expect(component.imageError()).toContain('5 MB');
  });

  it('releases photo preview URLs when replacing, resetting and destroying the modal', async () => {
    const create = vi
      .spyOn(URL, 'createObjectURL')
      .mockReturnValueOnce('blob:first')
      .mockReturnValueOnce('blob:second');
    const revoke = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const fixture = await setup(dish);
    const component = fixture.componentInstance;
    const file = new File(['image'], 'dish.jpg', { type: 'image/jpeg' });
    component.selectImage(file);
    expect(component.preview()).toBe('blob:first');
    component.selectImage(file);
    expect(revoke).toHaveBeenCalledWith('blob:first');
    component.resetImage();
    expect(component.preview()).toBe(dish.foto);
    expect(revoke).toHaveBeenCalledWith('blob:second');
    create.mockReturnValue('blob:third');
    component.selectImage(file);
    fixture.destroy();
    expect(revoke).toHaveBeenCalledWith('blob:third');
    vi.restoreAllMocks();
  });

  it('keeps a missing ingredient selectable during editing instead of dropping it', async () => {
    const fixture = await setup({ ...dish, ingredientes: [{ idProducto: 99, cantidad: 1 }] });
    expect(fixture.nativeElement.textContent).toContain('Ingredient #99');
    expect(fixture.componentInstance.form.valid).toBe(true);
  });
});
