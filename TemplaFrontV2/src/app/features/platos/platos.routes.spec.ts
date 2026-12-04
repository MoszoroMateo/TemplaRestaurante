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
import { DISH_ROUTES, dishesGuard } from './platos.routes';
import { routes } from '../../app.routes';

describe('Dishes routing', () => {
  function check(role: RolUsuario | null, permitted: boolean) {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { getUserRole: () => role } },
        { provide: RoleAccessService, useValue: { hasPermission: () => permitted } },
      ],
    });
    return TestBed.runInInjectionContext(() =>
      dishesGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );
  }

  it('redirects visitors to login', () => {
    const result = check(null, false);
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/login');
  });

  it('redirects users without dish permissions to home', () => {
    const result = check(RolUsuario.CLIENTE, false);
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/principal');
  });

  it('allows roles permitted by the existing access configuration', () => {
    expect(check(RolUsuario.ADMINISTRADOR, true)).toBe(true);
  });

  it('lazy loads the guarded catalogue from the existing sidebar URL', async () => {
    const feature = routes
      .find((route) => route.children)
      ?.children?.find((route) => route.path === 'platos');
    expect(feature?.loadChildren).toBeDefined();
    const children = await (feature!.loadChildren! as () => Promise<unknown>)();
    expect(children).toBe(DISH_ROUTES);
    expect(DISH_ROUTES[0].canActivate).toContain(dishesGuard);
  });
});
