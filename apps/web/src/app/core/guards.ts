import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Auth } from './auth';
import { Toast } from './toast';

export const authGuard: CanActivateFn = async (_route, state) => {
  const auth = inject(Auth);
  const router = inject(Router);
  return (
    (await auth.restore()) !== null ||
    router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } })
  );
};

/** Zakłada, że wcześniej zadziałał authGuard trasy nadrzędnej. */
export const adminGuard: CanActivateFn = async () => {
  const auth = inject(Auth);
  const router = inject(Router);
  const toast = inject(Toast);
  const user = await auth.restore();
  if (user?.role === 'admin') return true;
  if (user) toast.error('Brak uprawnień');
  return router.createUrlTree(['/desks']);
};
