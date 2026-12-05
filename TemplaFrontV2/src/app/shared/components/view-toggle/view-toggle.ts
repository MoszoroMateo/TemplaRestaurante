import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { LucideLayoutGrid, LucideList } from '@lucide/angular';
import { ViewMode } from '../../view/view-preference';

@Component({
  selector: 'app-view-toggle',
  imports: [LucideLayoutGrid, LucideList],
  host: { class: 'flex' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      [attr.aria-label]="targetView() === 'list' ? 'List view' : 'Card view'"
      [title]="targetView() === 'list' ? 'Switch to list view' : 'Switch to card view'"
      [attr.aria-controls]="controls()"
      (click)="viewChange.emit(targetView())"
      class="inline-flex h-11 min-w-28 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-none border border-primary bg-primary px-4 font-nav text-[11px] font-semibold tracking-[0.1em] text-white uppercase transition-colors duration-150 hover:border-primary-hover hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      @if (targetView() === 'list') {
        <svg lucideList class="h-4 w-4" aria-hidden="true"></svg> List
      } @else {
        <svg lucideLayoutGrid class="h-4 w-4" aria-hidden="true"></svg> Cards
      }
    </button>
  `,
})
export class ViewToggleComponent {
  readonly view = input.required<ViewMode>();
  readonly controls = input.required<string>();
  readonly viewChange = output<ViewMode>();
  protected readonly targetView = computed<ViewMode>(() =>
    this.view() === 'cards' ? 'list' : 'cards',
  );
}
