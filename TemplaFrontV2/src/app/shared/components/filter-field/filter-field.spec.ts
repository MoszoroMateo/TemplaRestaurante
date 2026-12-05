import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FilterFieldComponent } from './filter-field';
import { FilterGroupComponent } from '../filter-group/filter-group';

@Component({
  imports: [FilterFieldComponent, FilterGroupComponent],
  template: `
    <app-filter-field label="Search" controlId="search-test"><input id="search-test" /></app-filter-field>
    <app-filter-field label="Status">
      <app-filter-group name="status-test" [options]="options" [selected]="status()" (selectionChange)="status.set($event)" />
    </app-filter-field>
  `,
})
class FilterHost {
  readonly options = [{ value: '', label: 'All' }, { value: 'active', label: 'Active' }];
  readonly status = signal('');
}

describe('catalogue filter fields', () => {
  it('associates the visible search label with its projected input', () => {
    const fixture = TestBed.createComponent(FilterHost);
    fixture.detectChanges();
    const label = fixture.nativeElement.querySelector('label[for="search-test"]') as HTMLLabelElement;
    expect(label.textContent).toBe('Search');
    expect(label.control).toBe(fixture.nativeElement.querySelector('#search-test'));
  });

  it('names the segmented group and preserves native radio selection and bindings', () => {
    const fixture = TestBed.createComponent(FilterHost);
    fixture.detectChanges();
    const group = fixture.nativeElement.querySelector('[role="group"][aria-label="Status"]');
    expect(group).not.toBeNull();
    const radios = group.querySelectorAll('input[type="radio"]') as NodeListOf<HTMLInputElement>;
    expect(radios[0].checked).toBe(true);
    radios[1].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.status()).toBe('active');
    expect(radios[1].checked).toBe(true);
    expect(radios[0].checked).toBe(false);
  });
});
