import { createFormCloseGuard } from './form-close-guard';

describe('form close guard', () => {
  function setup() {
    const value = { name: 'Original', recipe: [{ quantity: 1 }] };
    let saving = false;
    let image = false;
    const dismiss = vi.fn();
    const guard = createFormCloseGuard({
      value: () => value,
      saving: () => saving,
      hasExtraChanges: () => image,
      dismiss,
    });
    guard.captureInitialValue();
    return {
      value,
      dismiss,
      guard,
      saving: (v: boolean) => (saving = v),
      image: (v: boolean) => (image = v),
    };
  }

  it('closes unchanged forms, including when edits are undone', () => {
    const { value, guard, dismiss } = setup();
    value.name = 'Edited';
    value.name = 'Original';
    guard.requestClose();
    expect(dismiss).toHaveBeenCalledOnce();
    expect(guard.confirmationOpen()).toBe(false);
  });

  it('preserves edits until discard is explicitly confirmed', () => {
    const { value, guard, dismiss } = setup();
    value.recipe[0].quantity = 2;
    guard.requestClose();
    expect(guard.confirmationOpen()).toBe(true);
    expect(dismiss).not.toHaveBeenCalled();
    guard.keepEditing();
    expect(guard.confirmationOpen()).toBe(false);
    expect(value.recipe[0].quantity).toBe(2);
    guard.requestClose();
    guard.discard();
    expect(dismiss).toHaveBeenCalledOnce();
  });

  it('includes a selected photo even when form fields are unchanged', () => {
    const { image, guard, dismiss } = setup();
    image(true);
    guard.requestClose();
    expect(guard.confirmationOpen()).toBe(true);
    expect(dismiss).not.toHaveBeenCalled();
    guard.keepEditing();
    image(false);
    guard.requestClose();
    expect(dismiss).toHaveBeenCalledOnce();
  });

  it('blocks closing and discarding during saving', () => {
    const { guard, value, saving, dismiss } = setup();
    value.name = 'Changed';
    saving(true);
    guard.requestClose();
    expect(guard.confirmationOpen()).toBe(false);
    saving(false);
    guard.requestClose();
    saving(true);
    guard.discard();
    expect(dismiss).not.toHaveBeenCalled();
  });
});
