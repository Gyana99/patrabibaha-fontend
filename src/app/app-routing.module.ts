import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { HomeComponent } from './pages/home/home.component';
import { LoginComponent } from './auth/login/login.component';
import { AuthGuard } from './auth/auth.guard';
import { SubscriptionComponent } from './component/subscription/subscription.component';
import { RegistrationPageComponent } from './shared/registration-page/registration-page.component';
import { PartnerPreferenceComponent } from './component/partner-preference/partner-preference.component';

import { NotificationComponent } from './component/notification/notification.component';
import { PaymentPageComponent } from './component/payment-page/payment-page.component';
import { AuthViewComponent } from './layout/auth-view/auth-view.component';
import { DashboardViewComponent } from './layout/dashboard-view/dashboard-view.component';
import { DefaultViewComponent } from './layout/default-view/default-view.component';
import { CheckProfileStatusGuard } from './component/check-profile-status.guard';
import { SuspendGuard } from './component/suspend.guard';

const routes: Routes = [
  { path: '__act-test', loadChildren: () => import('./__act-harness/act-harness.module').then(m => m.ActHarnessModule) }, // TEMP harness

  {
    path: '',
    // component:DefaultViewComponent,
    // loadChildren: () => import('./component/component.module').then(m => m.ComponentModule),

    children: [
      {
        path: '',
        loadChildren: () => import('./pages/pages.module').then(m => m.PagesModule)
      },
      {
        path:'v1',
        canActivate: [AuthGuard],
        component:DashboardViewComponent,
        loadChildren: () => import('./component/component.module').then(m => m.ComponentModule),
      }



    ]
  },


  {
    path: "auth",
    component: AuthViewComponent,
    loadChildren: () => import('./auth/auth.module').then(m => m.AuthModule)
  },

  {
    path: "chat",
    title: 'Messages | Patarabibaha',
    canActivate: [AuthGuard,CheckProfileStatusGuard,SuspendGuard],
    loadChildren: () => import('./feature/chat/chat.module').then(m => m.ChatModule)
  },
  // {
  //   path: "user",
  //   loadChildren: () => import('./component/component.module').then(m => m.ComponentModule),
  //   canActivate: [AuthGuard]
  // },

  {
    path: 'subscription/plan',
    title: 'Membership Plans | Patarabibaha',
    //canActivate: [CheckProfileStatusGuard],
    component: SubscriptionComponent
  },
  {
    path: 'subscription/payment/:plan_id',
    title: 'Payment | Patarabibaha',
    canActivate: [CheckProfileStatusGuard,SuspendGuard],
    component: PaymentPageComponent
  },
  {
    path: 'register',
    title: 'Register Free | Patarabibaha',
    component: RegistrationPageComponent
  },


  {
    path: 'notification',
    title: 'Notifications | Patarabibaha',
    canActivate: [AuthGuard,CheckProfileStatusGuard,SuspendGuard],
    component: NotificationComponent
  },
  {
    path: "**",
    redirectTo: "error",
    pathMatch: 'full'
  }
];

@NgModule({
  imports: [RouterModule.forRoot(routes, { scrollPositionRestoration: 'top' })],
  exports: [RouterModule]
})
export class AppRoutingModule { }
