import { Directive } from '@angular/core';
import { Dish } from '../../models/dish.model';

interface DishTemplateContext {
  $implicit: Dish;
  compact?: boolean;
}

/** Preserve strict template checking for the fragments shared by both views. */
@Directive({ selector: 'ng-template[appDishTemplate]' })
export class DishTemplateDirective {
  static ngTemplateContextGuard(
    _directive: DishTemplateDirective,
    _context: unknown,
  ): _context is DishTemplateContext {
    return true;
  }
}
