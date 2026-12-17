import { Routes } from '@angular/router';
import { MainLayout } from './layouts/main-layout/main-layout';

const incidentsCrumb = { label: 'All Incidents', link: '/incidents' };
const home = { label: 'Dashboard', link: '/' };

/** Every feature page is lazy-loaded. Query params, route params and data are bound to component inputs. */
export const routes: Routes = [
  {
    path: '',
    component: MainLayout,
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'Dashboard · IncidentAgent',
        data: { crumbs: [{ label: 'Dashboard' }] },
        loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.Dashboard),
      },
      {
        path: 'incidents',
        title: 'All Incidents · IncidentAgent',
        data: { crumbs: [home, { label: 'All Incidents' }] },
        loadComponent: () => import('./features/incidents/incident-list/incident-list').then((m) => m.IncidentList),
      },
      {
        path: 'incidents/new',
        title: 'Report incident · IncidentAgent',
        data: { crumbs: [home, incidentsCrumb, { label: 'Report incident' }] },
        loadComponent: () => import('./features/incidents/incident-form/incident-form').then((m) => m.IncidentForm),
      },
      {
        path: 'incidents/:id',
        title: 'Incident · IncidentAgent',
        data: { crumbs: [home, incidentsCrumb, { label: 'Incident details' }] },
        loadComponent: () => import('./features/incidents/incident-details/incident-details').then((m) => m.IncidentDetails),
      },
      {
        path: 'incidents/:id/edit',
        title: 'Edit incident · IncidentAgent',
        data: { crumbs: [home, incidentsCrumb, { label: 'Edit incident' }] },
        loadComponent: () => import('./features/incidents/incident-form/incident-form').then((m) => m.IncidentForm),
      },
      {
        path: 'my-incidents',
        title: 'My Incidents · IncidentAgent',
        data: { crumbs: [home, { label: 'My Incidents' }], mineOnly: true },
        loadComponent: () => import('./features/incidents/incident-list/incident-list').then((m) => m.IncidentList),
      },
      {
        path: 'categories',
        title: 'Categories · IncidentAgent',
        data: { crumbs: [home, { label: 'Categories' }] },
        loadComponent: () => import('./features/categories/categories').then((m) => m.Categories),
      },
      {
        path: 'services',
        title: 'Application Services · IncidentAgent',
        data: { crumbs: [home, { label: 'Application Services' }] },
        loadComponent: () => import('./features/services/services').then((m) => m.Services),
      },
      {
        path: '**',
        title: 'Not found · IncidentAgent',
        data: { crumbs: [home, { label: 'Not found' }] },
        loadComponent: () => import('./features/not-found/not-found').then((m) => m.NotFound),
      },
    ],
  },
];
