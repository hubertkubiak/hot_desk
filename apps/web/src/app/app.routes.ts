import { Routes } from '@angular/router';
import { authGuard } from './core/guards';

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
    ],
  },
  { path: '**', redirectTo: 'desks' },
];
