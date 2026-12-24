import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { AuthService } from '../../core/services/auth-service';
import { RoleAccessService } from '../../core/services/role-access.service';
import { MesaListComponent } from './components/mesa-list/mesa-list';

const mesasGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const access = inject(RoleAccessService);
  if (!auth.getUserRole()) return router.createUrlTree(['/login']);
  return access.canAccessMesas() || router.createUrlTree(['/principal']);
};

export const MESA_ROUTES: Routes = [
  { path: '', component: MesaListComponent, canActivate: [mesasGuard], title: 'Tables · Templa' },
];
