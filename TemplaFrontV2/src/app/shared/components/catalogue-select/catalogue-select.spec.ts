import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { CatalogueSelectComponent } from './catalogue-select';

@Component({
  imports: [CatalogueSelectComponent, ReactiveFormsModule],
  template: `<fieldset [disabled]="busy">
      <label for="choice">Ingredient</label>
      <app-catalogue-select inputId="choice" [formControl]="control" [options]="options" />
    </fieldset>
    <button id="outside">Outside</button>`,
})
class Host {
  busy = false;
  control = new FormControl<number | null>(2);
  options = [
    { value: 1, label: 'Unavailable', disabled: true },
    { value: 2, label: 'Rice', group: 'Supplies' },
    { value: 3, label: 'Tomato', description: 'kg', group: 'Supplies' },
  ];
}

describe('CatalogueSelectComponent', () => {
  async function setup() {
    await TestBed.configureTestingModule({ imports: [Host] }).compileComponents();
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    const key = (value: string) => {
      input.dispatchEvent(
        new KeyboardEvent('keydown', { key: value, bubbles: true, cancelable: true }),
      );
      fixture.detectChanges();
    };
    return { fixture, input, key, host: fixture.componentInstance };
  }

  it('keeps numeric values, skips disabled options and selects with the keyboard', async () => {
    const { host, input, key } = await setup();
    expect(input.value).toBe('Rice');
    key('ArrowDown');
    key('ArrowDown');
    key('Enter');
    expect(host.control.value).toBe(3);
    expect(input.value).toBe('Tomato');
    expect(host.control.touched).toBe(true);
  });

  it('searches without changing the form and Escape only closes the popup', async () => {
    const { host, fixture, input, key } = await setup();
    input.click();
    input.value = 'tom';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('[role="option"]')).toHaveLength(1);
    expect(host.control.value).toBe(2);
    const outerEscape = vi.fn();
    fixture.nativeElement.addEventListener('keydown', outerEscape);
    key('Escape');
    expect(outerEscape).not.toHaveBeenCalled();
    expect(input.value).toBe('Rice');
    expect(input.getAttribute('aria-expanded')).toBe('false');
  });

  it('respects disabled form controls and inherited fieldset disabling', async () => {
    const { host, fixture, input, key } = await setup();
    host.control.disable();
    fixture.detectChanges();
    expect(input.disabled).toBe(true);
    host.control.enable();
    host.busy = true;
    fixture.detectChanges();
    key('ArrowDown');
    expect(input.getAttribute('aria-expanded')).toBe('false');
    expect(host.control.value).toBe(2);
  });

  it('closes outside and on Tab without selecting search text', async () => {
    const { host, fixture, input, key } = await setup();
    input.click();
    fixture.detectChanges();
    fixture.nativeElement
      .querySelector('#outside')
      .dispatchEvent(new Event('pointerdown', { bubbles: true }));
    fixture.detectChanges();
    expect(input.getAttribute('aria-expanded')).toBe('false');
    key('ArrowUp');
    key('Tab');
    expect(input.getAttribute('aria-expanded')).toBe('false');
    expect(host.control.value).toBe(2);
  });
});
