import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { AuthService } from '../../core/services/auth-service';
import { RoleAccessService } from '../../core/services/role-access.service';
import { MenuListComponent } from './components/menu-list/menu-list';

export const menusGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const access = inject(RoleAccessService);
  if (!auth.getUserRole()) return router.createUrlTree(['/login']);
  return access.hasPermission('canViewMenu') || router.createUrlTree(['/principal']);
};

export const MENU_ROUTES: Routes = [
  { path: '', component: MenuListComponent, canActivate: [menusGuard], title: 'Menus · Templa' },
];
