import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./home/home.component').then(m => m.HomeComponent)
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
