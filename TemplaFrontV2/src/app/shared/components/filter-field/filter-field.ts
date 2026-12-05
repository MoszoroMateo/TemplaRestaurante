import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** One label treatment for both individual controls and segmented filter groups. */
@Component({
  selector: 'app-filter-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block min-w-0 max-w-full',
    '[attr.role]': "controlId() ? null : 'group'",
    '[attr.aria-label]': 'controlId() ? null : label()',
  },
  template: `
    @if (controlId()) {
      <label
        [for]="controlId()"
        class="mb-2 block font-nav text-[10px] font-semibold tracking-widest text-muted uppercase"
        >{{ label() }}</label
      >
    } @else {
      <p class="mb-2 block font-nav text-[10px] font-semibold tracking-widest text-muted uppercase">
        {{ label() }}
      </p>
    }
    <ng-content />
  `,
})
export class FilterFieldComponent {
  readonly label = input.required<string>();
  readonly controlId = input<string>();
}
