import { Routes } from '@angular/router';

export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('@features/admin/layout/admin-layout').then((mod) => mod.AdminLayout),
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'users',
      },
      {
        path: 'usage',
        loadComponent: () =>
          import('@features/admin/components/admin-usage/admin-usage').then(
            (mod) => mod.AdminUsage,
          ),
      },
      {
        path: 'users',
        loadComponent: () =>
          import('@features/admin/components/user-list/user-list').then((mod) => mod.UserList),
      },
      {
        path: 'users/:id',
        loadComponent: () =>
          import('@features/admin/components/user-edit/user-edit').then((mod) => mod.UserEdit),
      },
      {
        path: 'formats',
        loadComponent: () =>
          import('@features/admin/components/admin-formats/admin-formats').then(
            (mod) => mod.AdminFormats,
          ),
      },
      {
        path: 'champions',
        loadComponent: () =>
          import('@features/admin/components/admin-game-data/admin-game-data').then(
            (mod) => mod.AdminGameData,
          ),
      },
      {
        path: 'seed',
        loadComponent: () =>
          import('@features/admin/components/admin-seed/admin-seed').then((mod) => mod.AdminSeed),
      },
      {
        path: 'logs',
        loadComponent: () =>
          import('@features/admin/components/admin-logs/admin-logs').then((mod) => mod.AdminLogs),
      },
    ],
  },
];
