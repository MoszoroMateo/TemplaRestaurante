import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-status-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span
      class="inline-flex items-center gap-1.5 whitespace-nowrap border px-3 py-2 font-nav text-[10px] font-semibold tracking-wider uppercase"
      [class]="
        active()
          ? 'border-accent/25 bg-accent/20 text-accent'
          : 'border-error/25 bg-error/20 text-error-strong'
      "
    >
      <span class="h-1.5 w-1.5 bg-current" aria-hidden="true"></span
      >{{ active() ? activeLabel() : inactiveLabel() }}
    </span>
  `,
})
export class StatusBadgeComponent {
  readonly active = input.required<boolean>();
  readonly activeLabel = input('Active');
  readonly inactiveLabel = input('Inactive');
}
