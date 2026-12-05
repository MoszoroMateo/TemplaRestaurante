import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { LucideTag, LucideUtensilsCrossed, LucideImage, LucideCalendarDays } from '@lucide/angular';

@Component({
  selector: 'h3[appFormSection]',
  imports: [LucideTag, LucideUtensilsCrossed, LucideImage, LucideCalendarDays],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class:
      'flex items-center gap-2 font-nav text-[11px] font-semibold tracking-[0.15em] text-deep uppercase',
  },
  template: `
    <span
      class="flex h-8 w-8 shrink-0 items-center justify-center bg-primary/10 text-primary"
      aria-hidden="true"
    >
      @switch (icon()) {
        @case ('composition') {
          <svg lucideUtensilsCrossed class="h-4 w-4"></svg>
        }
        @case ('photo') {
          <svg lucideImage class="h-4 w-4"></svg>
        }
        @case ('schedule') {
          <svg lucideCalendarDays class="h-4 w-4"></svg>
        }
        @default {
          <svg lucideTag class="h-4 w-4"></svg>
        }
      }
    </span>
    <span><ng-content /></span>
    <span class="min-w-4 flex-1 border-t border-muted/15" aria-hidden="true"></span>
  `,
})
export class FormSectionHeadingComponent {
  readonly icon = input<'details' | 'composition' | 'photo' | 'schedule'>('details');
}
