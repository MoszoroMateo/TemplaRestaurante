import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

@Component({
  selector: 'app-pagination',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  templateUrl: './pagination.html',
})
export class PaginationComponent {
  readonly totalItems = input.required<number>();
  readonly currentPage = input(0);
  readonly pageSize = input(10);
  readonly itemLabel = input('records');
  readonly navigationLabel = input('Pagination');
  readonly pageChange = output<number>();

  protected readonly totalPages = computed(() =>
    Math.ceil(this.totalItems() / Math.max(1, this.pageSize())),
  );
  protected readonly firstItem = computed(() => this.currentPage() * this.pageSize() + 1);
  protected readonly lastItem = computed(() =>
    Math.min((this.currentPage() + 1) * this.pageSize(), this.totalItems()),
  );
  protected readonly pages = computed((): (number | 'start-gap' | 'end-gap')[] => {
    const total = this.totalPages();
    const current = this.currentPage();
    const range = (from: number, to: number) =>
      Array.from({ length: to - from + 1 }, (_, index) => from + index);
    if (total <= 7) return range(0, total - 1);
    if (current < 4) return [...range(0, 4), 'end-gap', total - 1];
    if (current > total - 5) return [0, 'start-gap', ...range(total - 5, total - 1)];
    return [0, 'start-gap', current - 1, current, current + 1, 'end-gap', total - 1];
  });

  protected select(page: number): void {
    if (
      !Number.isInteger(page) ||
      page < 0 ||
      page >= this.totalPages() ||
      page === this.currentPage()
    )
      return;
    this.pageChange.emit(page);
  }
}
