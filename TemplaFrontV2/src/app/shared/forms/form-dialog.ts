import { afterNextRender, DestroyRef, Directive, ElementRef, inject, output } from '@angular/core';

/** Native focus trap and Escape handling, with deliberate backdrop clicks only. */
@Directive({
  selector: 'dialog[appFormDialog]',
  host: {
    '(cancel)': 'onCancel($event)',
    '(pointerdown)': 'onPointerDown($event)',
    '(click)': 'onClick($event)',
  },
})
export class FormDialogDirective {
  readonly dismissRequested = output<void>();
  private readonly element = inject<ElementRef<HTMLDialogElement>>(ElementRef);
  private startedOutside = false;

  constructor() {
    afterNextRender(() => this.element.nativeElement.showModal());
    inject(DestroyRef).onDestroy(() => {
      if (this.element.nativeElement.open) this.element.nativeElement.close();
    });
  }

  protected onCancel(event: Event): void {
    event.stopPropagation();
    // Cancelling a native photo picker must never dismiss the form.
    if (event.target !== this.element.nativeElement) return;
    event.preventDefault();
    this.dismissRequested.emit();
  }

  protected onPointerDown(event: PointerEvent): void {
    this.startedOutside = this.isOutside(event);
  }

  protected onClick(event: MouseEvent): void {
    const dismiss = this.startedOutside && this.isOutside(event);
    this.startedOutside = false;
    if (dismiss) this.dismissRequested.emit();
  }

  private isOutside(event: MouseEvent): boolean {
    const dialog = this.element.nativeElement;
    if (event.target !== dialog) return false;
    const rect = dialog.getBoundingClientRect();
    return (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    );
  }
}
