import { TestBed } from '@angular/core/testing';
import { PaginationComponent } from './pagination';

describe('PaginationComponent', () => {
  function setup(totalItems = 48, currentPage = 0, pageSize = 12) {
    const fixture = TestBed.createComponent(PaginationComponent);
    fixture.componentRef.setInput('totalItems', totalItems);
    fixture.componentRef.setInput('currentPage', currentPage);
    fixture.componentRef.setInput('pageSize', pageSize);
    fixture.detectChanges();
    return fixture;
  }

  it('uses the same Previous, numbered pages and Next controls for a single page', () => {
    const fixture = setup(7, 0, 10);
    const buttons = [...fixture.nativeElement.querySelectorAll('button')] as HTMLButtonElement[];
    expect(buttons.map((button) => button.textContent?.trim())).toEqual(['Previous', '1', 'Next']);
    expect(buttons[0].disabled).toBe(true);
    expect(buttons[2].disabled).toBe(true);
    expect(buttons[1].getAttribute('aria-current')).toBe('page');
    expect(buttons[1].classList.contains('bg-primary')).toBe(true);
  });

  it('emits zero-based pages and ignores clicks on the selected page', () => {
    const fixture = setup();
    const selected = vi.fn();
    fixture.componentInstance.pageChange.subscribe(selected);
    fixture.nativeElement.querySelector('[aria-label="Page 1"]').click();
    expect(selected).not.toHaveBeenCalled();
    fixture.nativeElement.querySelector('[aria-label="Page 3"]').click();
    expect(selected).toHaveBeenLastCalledWith(2);
    const next = [...fixture.nativeElement.querySelectorAll('button')].find(
      (button: unknown) => (button as HTMLButtonElement).textContent?.trim() === 'Next',
    ) as HTMLButtonElement;
    next.click();
    expect(selected).toHaveBeenLastCalledWith(1);
  });

  it('keeps the first, current and last pages accessible in a large catalogue', () => {
    const fixture = setup(1200, 49);
    const labels = [...fixture.nativeElement.querySelectorAll('button[aria-label]')].map(
      (button: unknown) => (button as HTMLElement).getAttribute('aria-label'),
    );
    expect(labels).toEqual(['Page 1', 'Page 49', 'Page 50', 'Page 51', 'Page 100']);
    expect(fixture.nativeElement.querySelectorAll('[aria-hidden="true"]').length).toBe(2);
  });

  it('shows the final partial-page range and disables Next', () => {
    const fixture = setup(38, 3);
    fixture.componentRef.setInput('itemLabel', 'dishes');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Showing 37–38 of 38 dishes');
    const buttons = fixture.nativeElement.querySelectorAll('button');
    expect(buttons[buttons.length - 1].disabled).toBe(true);
  });

  it('renders no page navigation for an empty catalogue', () => {
    const fixture = setup(0);
    expect(fixture.nativeElement.querySelector('nav')).toBeNull();
  });

  it('supports changing totals and ten-record table pages', () => {
    const fixture = setup(35, 1, 10);
    expect(fixture.nativeElement.textContent).toContain('Showing 11–20 of 35 records');
    fixture.componentRef.setInput('totalItems', 15);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Showing 11–15 of 15 records');
    expect(fixture.nativeElement.querySelectorAll('button').length).toBe(4);
  });
});
