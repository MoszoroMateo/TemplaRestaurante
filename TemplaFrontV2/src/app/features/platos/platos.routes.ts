import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { AuthService } from '../../core/services/auth-service';
import { RoleAccessService } from '../../core/services/role-access.service';
import { DishListComponent } from './components/dish-list/dish-list';

export const dishesGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const permissions = inject(RoleAccessService);
  if (!auth.getUserRole()) return router.createUrlTree(['/login']);
  return permissions.hasPermission('canViewPlatos') || router.createUrlTree(['/principal']);
};

export const DISH_ROUTES: Routes = [
  { path: '', component: DishListComponent, canActivate: [dishesGuard], title: 'Dishes · Templa' },
];
