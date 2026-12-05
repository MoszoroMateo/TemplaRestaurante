import { ChangeDetectionStrategy, Component, Directive, input, output } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { LucideBookOpen, LucideEye, LucidePencil, LucideBan, LucideCheck } from '@lucide/angular';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge';
import { ViewMode } from '../../../../shared/view/view-preference';
import {
  formatMenuDate,
  itemName,
  Menu,
  MenuItem,
  menuKeys,
  scheduleLabel,
} from '../../models/menu.model';

@Directive({ selector: 'ng-template[appMenuTemplate]' })
export class MenuTemplateDirective {
  static ngTemplateContextGuard(
    _directive: MenuTemplateDirective,
    _context: unknown,
  ): _context is { $implicit: Menu } {
    return true;
  }
}

@Component({
  selector: 'app-menu-collection',
  imports: [
    NgTemplateOutlet,
    MenuTemplateDirective,
    StatusBadgeComponent,
    LucideBookOpen,
    LucideEye,
    LucidePencil,
    LucideBan,
    LucideCheck,
  ],
  templateUrl: './menu-collection.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MenuCollectionComponent {
  readonly menus = input.required<Menu[]>();
  readonly items = input<MenuItem[]>([]);
  readonly view = input<ViewMode>('cards');
  readonly busy = input<number | null>(null);
  readonly canManage = input(false);
  readonly edit = output<Menu>();
  readonly details = output<Menu>();
  readonly toggle = output<Menu>();
  protected readonly keys = menuKeys;
  protected readonly name = itemName;
  protected readonly date = formatMenuDate;
  protected readonly period = scheduleLabel;
  private readonly currency = new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
  });
  protected price(value: number): string {
    return this.currency.format(value);
  }
}
