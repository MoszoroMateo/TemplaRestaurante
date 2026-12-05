import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  forwardRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { LucideCheck, LucideChevronDown, LucideSearch } from '@lucide/angular';

export interface SelectOption {
  value: string | number | null;
  label: string;
  description?: string;
  group?: string;
  disabled?: boolean;
}

/** A single selection control. Search text never changes the form's stored value. */
@Component({
  selector: 'app-catalogue-select',
  imports: [LucideCheck, LucideChevronDown, LucideSearch],
  templateUrl: './catalogue-select.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block min-w-0', '(focusout)': 'blur($event)' },
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => CatalogueSelectComponent),
      multi: true,
    },
  ],
})
export class CatalogueSelectComponent implements ControlValueAccessor {
  readonly inputId = input.required<string>();
  readonly options = input.required<readonly SelectOption[]>();
  readonly placeholder = input('Select an option…');
  readonly invalid = input(false);
  readonly describedBy = input<string>();
  readonly required = input(false);
  readonly unavailable = input(false);
  protected readonly disabled = signal(false);
  protected readonly value = signal<SelectOption['value']>(null);
  protected readonly open = signal(false);
  protected readonly query = signal('');
  protected readonly active = signal(-1);
  protected readonly position = signal<{
    top: number | null;
    bottom: number | null;
    left: number;
    width: number;
    height: number;
  }>({ top: 0, bottom: null, left: 0, width: 0, height: 280 });
  protected readonly listId = computed(() => `${this.inputId()}-options`);
  protected readonly selected = computed(() =>
    this.options().find((option) => option.value === this.value()),
  );
  protected readonly filtered = computed(() => {
    const query = this.query().trim().toLocaleLowerCase();
    return this.options().filter((option) =>
      `${option.label} ${option.description ?? ''} ${option.group ?? ''}`
        .toLocaleLowerCase()
        .includes(query),
    );
  });
  protected readonly text = computed(() =>
    this.open() ? this.query() : (this.selected()?.label ?? ''),
  );
  private readonly trigger = viewChild.required<ElementRef<HTMLInputElement>>('trigger');
  private readonly panel = viewChild.required<ElementRef<HTMLElement>>('panel');
  private readonly host = inject(ElementRef<HTMLElement>);
  private change: (value: SelectOption['value']) => void = () => {};
  private touch: () => void = () => {};

  constructor() {
    afterRenderEffect(() => {
      if (!this.open()) return;
      const panel = this.panel().nativeElement;
      const option = panel.querySelectorAll<HTMLElement>('[role="option"]')[this.active()];
      if (!option) return;
      const top = option.offsetTop;
      const bottom = top + option.offsetHeight;
      if (top < panel.scrollTop) panel.scrollTop = top;
      else if (bottom > panel.scrollTop + panel.clientHeight)
        panel.scrollTop = bottom - panel.clientHeight;
    });
    const document = this.host.nativeElement.ownerDocument;
    const outside = (event: Event) => {
      if (!this.host.nativeElement.contains(event.target as Node)) this.close();
    };
    const scroll = (event: Event) => {
      if (this.open() && !this.panel().nativeElement.contains(event.target as Node)) this.close();
    };
    const resize = () => this.close();
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('scroll', scroll, true);
    document.defaultView?.addEventListener('resize', resize);
    inject(DestroyRef).onDestroy(() => {
      document.removeEventListener('pointerdown', outside, true);
      document.removeEventListener('scroll', scroll, true);
      document.defaultView?.removeEventListener('resize', resize);
    });
  }

  writeValue(value: SelectOption['value']): void {
    this.value.set(value);
  }
  registerOnChange(fn: typeof this.change): void {
    this.change = fn;
  }
  registerOnTouched(fn: typeof this.touch): void {
    this.touch = fn;
  }
  setDisabledState(disabled: boolean): void {
    this.disabled.set(disabled);
    if (disabled) this.close();
  }

  protected show(): void {
    const trigger = this.trigger().nativeElement;
    if (this.disabled() || this.unavailable() || trigger.matches(':disabled') || this.open())
      return;
    const rect = trigger.getBoundingClientRect();
    const viewport = trigger.ownerDocument.defaultView!;
    const below = viewport.innerHeight - rect.bottom - 12;
    const above = rect.top - 12;
    const upward = below < 220 && above > below;
    const height = Math.max(80, Math.min(280, upward ? above : below));
    const width = Math.min(Math.max(rect.width, 240), viewport.innerWidth - 24);
    this.position.set({
      top: upward ? null : rect.bottom + 4,
      bottom: upward ? viewport.innerHeight - rect.top + 4 : null,
      left: Math.max(12, Math.min(rect.left, viewport.innerWidth - width - 12)),
      width,
      height,
    });
    this.query.set('');
    this.open.set(true);
    const selected = this.filtered().findIndex(
      (option) => option.value === this.value() && !option.disabled,
    );
    this.active.set(
      selected >= 0 ? selected : this.filtered().findIndex((option) => !option.disabled),
    );
    this.panel().nativeElement.showPopover();
  }

  protected close(): void {
    if (!this.open()) return;
    this.panel().nativeElement.hidePopover();
    this.open.set(false);
    this.query.set('');
    this.active.set(-1);
  }

  protected search(event: Event): void {
    this.show();
    this.query.set((event.target as HTMLInputElement).value);
    this.active.set(this.filtered().findIndex((option) => !option.disabled));
  }

  protected choose(option: SelectOption): void {
    if (
      option.disabled ||
      this.disabled() ||
      this.unavailable() ||
      this.trigger().nativeElement.matches(':disabled')
    )
      return;
    this.value.set(option.value);
    this.change(option.value);
    this.touch();
    this.close();
    this.trigger().nativeElement.focus();
  }

  protected blur(event: FocusEvent): void {
    if (!this.host.nativeElement.contains(event.relatedTarget as Node | null)) {
      this.close();
      this.touch();
    }
  }

  protected keydown(event: KeyboardEvent): void {
    if (event.key === 'Escape' && this.open()) {
      event.preventDefault();
      event.stopPropagation();
      this.close();
    } else if (event.key === 'Tab') this.close();
    else if (event.key === 'Enter') {
      event.preventDefault();
      if (!this.open()) this.show();
      else {
        const option = this.filtered()[this.active()];
        if (option) this.choose(option);
      }
    } else if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      if (!this.open() && ['Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const wasOpen = this.open();
      this.show();
      if (!this.open()) return;
      const options = this.filtered();
      const step = event.key === 'ArrowUp' || event.key === 'End' ? -1 : 1;
      let index =
        event.key === 'Home'
          ? 0
          : event.key === 'End'
            ? options.length - 1
            : wasOpen
              ? this.active() + step
              : step > 0
                ? 0
                : options.length - 1;
      while (index >= 0 && index < options.length && options[index].disabled) index += step;
      if (index >= 0 && index < options.length) {
        this.active.set(index);
      }
    }
  }
}
