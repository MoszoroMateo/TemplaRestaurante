import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type KpiTone =
  | 'neutral'
  | 'primary'
  | 'accent'
  | 'error'
  | 'info'
  | 'warning'
  | 'signal'
  | 'dish-starter'
  | 'dish-main'
  | 'dish-dessert'
  | 'dish-beverage';

@Component({
  selector: 'app-kpi-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block min-w-0' },
  template: `
    <div
      class="min-h-23 border border-l-2 px-5 py-3 shadow-sm"
      [class]="toneClasses()"
      [attr.aria-busy]="loading()"
    >
      <p class="font-nav text-[10px] font-semibold tracking-[0.15em] text-muted uppercase">
        {{ label() }}
      </p>
      <div class="mt-1 flex min-h-9 items-end justify-between gap-3">
        <div>
          @if (loading()) {
            <span
              aria-hidden="true"
              class="block h-7 w-16 bg-current/15 motion-safe:animate-pulse"
            ></span>
            <span class="sr-only">Loading {{ label() }}</span>
          } @else {
            <p class="font-heading text-2xl leading-8 tabular-nums">{{ total() ?? '—' }}</p>
          }
        </div>
        @if (page() !== undefined) {
          <div class="shrink-0 text-right">
            @if (loading()) {
              <span
                aria-hidden="true"
                class="ml-auto block h-4 w-9 bg-current/15 motion-safe:animate-pulse"
              ></span>
            } @else {
              <p class="font-nav text-sm leading-5 tabular-nums">{{ page() }}</p>
            }
            <p class="font-nav text-[9px] tracking-wider text-muted uppercase">This page</p>
          </div>
        }
      </div>
    </div>
  `,
})
export class KpiCardComponent {
  readonly label = input.required<string>();
  readonly total = input<number | string | null>(null);
  readonly page = input<number | string>();
  readonly loading = input(false);
  readonly tone = input<KpiTone>('neutral');
  protected readonly toneClasses = computed(
    () =>
      ({
        'dish-starter':
          'border-dish-starter-ink/15 border-l-dish-starter-ink bg-dish-starter text-dish-starter-ink',
        'dish-main':
          'border-dish-main-ink/15 border-l-dish-main-ink bg-dish-main text-dish-main-ink',
        'dish-dessert':
          'border-dish-dessert-ink/15 border-l-dish-dessert-ink bg-dish-dessert text-dish-dessert-ink',
        'dish-beverage':
          'border-dish-beverage-ink/15 border-l-dish-beverage-ink bg-dish-beverage text-dish-beverage-ink',
        neutral: 'border-muted/15 border-l-deep/25 bg-white/40 text-deep',
        primary: 'border-primary/20 border-l-primary bg-primary/20 text-primary',
        accent: 'border-accent/20 border-l-accent bg-accent/20 text-accent',
        error: 'border-error/20 border-l-error bg-error/20 text-error',
        info: 'border-info/20 border-l-info bg-info/20 text-info',
        warning: 'border-warning/20 border-l-warning bg-warning/20 text-warning',
        signal: 'border-signal/20 border-l-signal bg-signal/20 text-signal',
      })[this.tone()],
  );
}
