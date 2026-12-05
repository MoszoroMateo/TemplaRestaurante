import { TestBed } from '@angular/core/testing';
import { ViewToggleComponent } from './view-toggle';

describe('ViewToggleComponent', () => {
  it('offers the opposite mode and emits it without owning the catalogue state', () => {
    const fixture = TestBed.createComponent(ViewToggleComponent);
    fixture.componentRef.setInput('view', 'cards');
    fixture.componentRef.setInput('controls', 'example-catalogue');
    fixture.detectChanges();
    const changed = vi.fn();
    fixture.componentInstance.viewChange.subscribe(changed);
    const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    expect(button.textContent).toContain('List');
    expect(button.getAttribute('aria-label')).toBe('List view');
    expect(button.getAttribute('aria-controls')).toBe('example-catalogue');
    button.click();
    expect(changed).toHaveBeenLastCalledWith('list');
    expect(fixture.componentInstance.view()).toBe('cards');
    fixture.componentRef.setInput('view', 'list');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('button').length).toBe(1);
    expect(fixture.nativeElement.querySelector('button')).toBe(button);
    expect(button.textContent).toContain('Cards');
    expect(button.getAttribute('aria-label')).toBe('Card view');
    button.click();
    expect(changed).toHaveBeenLastCalledWith('cards');
  });
});
