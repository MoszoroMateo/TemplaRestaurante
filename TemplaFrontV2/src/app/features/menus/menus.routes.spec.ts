import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  provideRouter,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { AuthService } from '../../core/services/auth-service';
import { RoleAccessService } from '../../core/services/role-access.service';
import { RolUsuario } from '../../core/models/auth.model';
import { menusGuard, MENU_ROUTES } from './menus.routes';
import { routes } from '../../app.routes';

describe('Menus routing', () => {
  it.each([
    [null, false, '/login'],
    [RolUsuario.COCINA, false, '/principal'],
    [RolUsuario.ADMINISTRADOR, true, true],
    [RolUsuario.CLIENTE, true, true],
  ])('checks menu access for %s', (role, permitted, expected) => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { getUserRole: () => role } },
        { provide: RoleAccessService, useValue: { hasPermission: () => permitted } },
      ],
    });
    const result = TestBed.runInInjectionContext(() =>
      menusGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );
    expect(result === true ? true : TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe(
      expected,
    );
  });
  it('loads the feature from the existing sidebar URL', async () => {
    const route = routes
      .find((route) => route.children)
      ?.children?.find((route) => route.path === 'menu');
    expect(route?.loadChildren).toBeDefined();
    expect(await (route!.loadChildren as () => Promise<unknown>)()).toBe(MENU_ROUTES);
  });
});
