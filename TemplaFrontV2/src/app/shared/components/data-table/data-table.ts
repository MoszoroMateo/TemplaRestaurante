import { Component, input, output, TemplateRef, ContentChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PaginationComponent } from '../pagination/pagination';
import { minimumLoading } from '../../loading/minimum-loading';

export interface ColumnDef {
  key: string;
  label: string;
  class?: string;
  /** Column rendering type: text (default), badge, index, actions */
  type?: 'text' | 'badge' | 'index' | 'actions';
}

export interface BadgeEntry {
  label: string;
  class: string;
}

@Component({
  selector: 'app-data-table',
  standalone: true,
  imports: [CommonModule, PaginationComponent],
  templateUrl: './data-table.html',
})
export class DataTableComponent<T extends { [key: string]: any }> {
  // ── Data ──
  columns = input.required<ColumnDef[]>();
  data = input.required<T[]>();
  loading = input(false);
  trackBy = input('id');
  emptyMessage = input('No records found.');

  // ── Badge maps: { columnKey: { cellValue: { label, class } } } ──
  badgeMaps = input<Record<string, Record<string, BadgeEntry>>>({});
  /** Resolve custom display values for columns (e.g. for conditional badge logic).
   *  Keyed by column key, function transforms the row to the display value. */
  customValues = input<Record<string, (row: T) => string>>({});

  // ── Pagination (0-indexed page) ──
  totalItems = input(0);
  pageSize = input(10);
  currentPage = input(0);
  pageChange = output<number>();

  // ── Cell rendering — prefix element before text ──
  cellPrefixes = input<Record<string, (row: T) => string>>({});
  // ── Custom text renderers (override default row[col.key]) ──
  cellRenderers = input<Record<string, (row: T) => string>>({});

  // ── Skeleton loading mode ──
  skeleton = input(false);

  // ── Minimum loading display time (ms) — prevents flash for fast responses ──
  minLoadingMs = input(0);
  /** Internal loading state that enforces minimum display duration */
  protected readonly effectiveLoading = minimumLoading(this.loading, this.minLoadingMs);

  // ── Actions ──
  actionClick = output<{ action: string; row: T }>();

  // ── Row actions template (content-projected) ──
  @ContentChild(TemplateRef) actionsTemplate?: TemplateRef<any>;

  // ── Helpers ──

  protected getBadge(colKey: string, value: any): BadgeEntry | null {
    return this.badgeMaps()[colKey]?.[value] ?? null;
  }

  protected onAction(action: string, row: T): void {
    this.actionClick.emit({ action, row });
  }

  /** Number of the first visible item for the index column */
  protected indexOffset(): number {
    return this.currentPage() * this.pageSize() + 1;
  }
}
