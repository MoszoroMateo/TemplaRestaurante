import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  input,
  output,
  viewChild,
} from '@angular/core';

@Component({
  selector: 'app-discard-changes',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog
      #dialog
      role="alertdialog"
      aria-labelledby="discard-title"
      aria-describedby="discard-description"
      (cancel)="onEscape($event)"
      class="fixed inset-0 m-auto w-[calc(100%_-_2rem)] max-w-md rounded-none border border-muted/20 bg-surface p-6 font-body text-deep shadow-xl backdrop:bg-dark/40 md:p-8"
    >
      <h2 id="discard-title" class="font-heading text-2xl italic">Discard changes?</h2>
      <p id="discard-description" class="mt-3 text-sm text-muted">
        Your changes have not been saved. If you leave now, they will be lost.
      </p>
      <div class="mt-6 flex flex-wrap justify-end gap-3">
        <button
          type="button"
          autofocus
          (click)="keep()"
          [disabled]="saving()"
          class="min-h-11 cursor-pointer rounded-none border border-muted/30 px-4 font-nav text-xs uppercase hover:bg-bg focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-40"
        >
          Keep editing
        </button>
        <button
          type="button"
          (click)="confirm()"
          [disabled]="saving()"
          class="min-h-11 cursor-pointer rounded-none bg-error px-4 font-nav text-xs text-white uppercase hover:bg-error-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-error disabled:opacity-40"
        >
          Discard changes
        </button>
      </div>
    </dialog>
  `,
})
export class DiscardChangesComponent {
  readonly saving = input(false);
  readonly keepEditing = output<void>();
  readonly discard = output<void>();
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    // A second native dialog stays above the form, including Dishes' photo picker.
    afterNextRender(() => this.dialog().nativeElement.showModal());
  }

  protected keep(): void {
    if (this.saving()) return;
    this.dialog().nativeElement.close();
    this.keepEditing.emit();
  }

  protected confirm(): void {
    if (this.saving()) return;
    this.dialog().nativeElement.close();
    this.discard.emit();
  }

  protected onEscape(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.keep();
  }
}
