import { Routes } from '@angular/router';
import { adminGuard, authGuard } from './core/guards';

export const routes: Routes = [
  {
    path: 'login',
    title: 'Logowanie | Hot Desk',
    loadComponent: () => import('./features/login/login').then((m) => m.Login),
  },
  {
    path: '',
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'desks' },
      {
        path: 'desks',
        title: 'Biurka | Hot Desk',
        loadComponent: () => import('./features/desks/desks').then((m) => m.Desks),
      },
      {
        path: 'bookings',
        title: 'Moje rezerwacje | Hot Desk',
        loadComponent: () => import('./features/bookings/bookings').then((m) => m.Bookings),
      },
      {
        path: 'admin',
        canActivate: [adminGuard],
        children: [
          { path: '', pathMatch: 'full', redirectTo: 'desks' },
          {
            path: 'desks',
            title: 'Zarządzanie biurkami | Hot Desk',
            loadComponent: () => import('./features/admin/admin-desks').then((m) => m.AdminDesks),
          },
          {
            path: 'bookings',
            title: 'Wszystkie rezerwacje | Hot Desk',
            loadComponent: () =>
              import('./features/admin/admin-bookings').then((m) => m.AdminBookings),
          },
        ],
      },
    ],
  },
  { path: '**', redirectTo: 'desks' },
];
