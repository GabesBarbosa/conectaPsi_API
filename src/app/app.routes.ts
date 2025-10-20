import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./app').then(m => m.App)
  },
  {
    path: 'scheduling',
    loadComponent: () => import('./scheduling/scheduling.component').then(m => m.SchedulingComponent)
  },
  {
    path: '**',
    redirectTo: ''
  }
];
