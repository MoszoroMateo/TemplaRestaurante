import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ViewMode } from '../../view/view-preference';

/** Presentation only: the screen owns its loading state and minimum delay. */
@Component({
  selector: 'app-catalogue-skeleton',
  host: { 'aria-hidden': 'true', class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (view() === 'cards') {
      <div
        class="grid gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 motion-safe:animate-pulse"
      >
        @for (row of [1, 2, 3, 4, 5, 6]; track row) {
          <div class="border border-muted/10 bg-surface">
            <div class="h-16 border-b border-muted/10 bg-primary/5"></div>
            <div class="space-y-4 p-5">
              <div class="h-5 w-2/3 bg-muted/15"></div>
              <div class="h-3 bg-muted/10"></div>
              <div class="h-3 w-4/5 bg-muted/10"></div>
              <div class="h-12 bg-muted/5"></div>
              <div class="h-16 bg-muted/5"></div>
              <div class="h-9 bg-muted/5"></div>
            </div>
          </div>
        }
      </div>
    } @else {
      <div class="overflow-hidden border border-muted/15 bg-surface motion-safe:animate-pulse">
        <div class="h-12 bg-deep"></div>
        @for (row of [1, 2, 3, 4, 5, 6]; track row) {
          <div class="grid min-w-[960px] grid-cols-6 gap-8 border-b border-muted/10 px-5 py-6">
            @for (column of [1, 2, 3, 4, 5, 6]; track column) {
              <div class="h-8 bg-muted/10"></div>
            }
          </div>
        }
      </div>
    }
  `,
})
export class CatalogueSkeletonComponent {
  readonly view = input<ViewMode>('cards');
}
