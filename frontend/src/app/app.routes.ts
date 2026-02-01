import { Routes } from '@angular/router';
import { DashboardPage } from './pages/dashboard.page';
import { AddSpendPage } from './pages/add-spend.page';
import { ReviewPage } from './pages/review.page';
import { ChallengePage } from './pages/challenge.page';
import { SettingsPage } from './pages/settings.page';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  { path: 'dashboard', component: DashboardPage },
  { path: 'add', component: AddSpendPage },
  { path: 'review', component: ReviewPage },
  { path: 'challenge', component: ChallengePage },
  { path: 'settings', component: SettingsPage },
  { path: '**', redirectTo: 'dashboard' }
];
