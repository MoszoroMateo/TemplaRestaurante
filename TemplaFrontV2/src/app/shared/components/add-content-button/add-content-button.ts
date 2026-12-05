import { ChangeDetectionStrategy, Component } from '@angular/core';
import { LucidePlus } from '@lucide/angular';

/** Native button retains inherited fieldset disabling and keyboard behaviour. */
@Component({
  selector: 'button[appAddContent]',
  imports: [LucidePlus],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    type: 'button',
    class:
      'inline-flex h-11 shrink-0 cursor-pointer items-center justify-center gap-2 border border-primary/40 bg-primary/5 px-4 font-nav text-[11px] font-semibold tracking-wider text-primary uppercase transition-colors duration-150 hover:border-primary hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none',
  },
  template: `<svg lucidePlus class="h-4 w-4 shrink-0" aria-hidden="true"></svg><ng-content />`,
})
export class AddContentButtonComponent {}
