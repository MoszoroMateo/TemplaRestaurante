import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { DataTableComponent } from '../data-table/data-table';
import { PaginationComponent } from './pagination';

describe('Shared table pagination', () => {
  it('uses the catalogue pager and forwards page changes to the table consumer', () => {
    const fixture = TestBed.createComponent(DataTableComponent);
    fixture.componentRef.setInput('columns', [{ key: 'id', label: 'ID' }]);
    fixture.componentRef.setInput('data', [{ id: 1 }]);
    fixture.componentRef.setInput('totalItems', 35);
    fixture.componentRef.setInput('pageSize', 10);
    fixture.detectChanges();
    const pageChange = vi.fn();
    fixture.componentInstance.pageChange.subscribe(pageChange);
    expect(fixture.debugElement.query(By.directive(PaginationComponent))).not.toBeNull();
    fixture.nativeElement.querySelector('button[aria-label="Page 2"]').click();
    expect(pageChange).toHaveBeenCalledWith(1);
    fixture.componentRef.setInput('currentPage', 1);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Showing 11–20 of 35 records');
    expect(fixture.nativeElement.querySelector('[aria-current="page"]').textContent.trim()).toBe(
      '2',
    );
  });
});
