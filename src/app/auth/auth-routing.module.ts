import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { LoginComponent } from './login/login.component';
import { AuthGuard } from './auth.guard';
import { ErrorPageComponent } from '../pages/error-page/error-page.component';
import { RegisterComponent } from './register/register.component';
import { ForgotpasswordComponent } from './forgotpassword/forgotpassword.component';
import { GenerateLinkComponent } from './generate-link/generate-link.component';

const routes: Routes = [
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full'
  },
  {
    path: 'register',
    title: 'Register Free | Patarabibaha',
    component: RegisterComponent,
    pathMatch: 'full'
  },
  {
    path: 'forgot_password',
    title: 'Forgot Password | Patarabibaha',
    component: ForgotpasswordComponent,
    pathMatch: 'full'
  },
  {
    path: 'reset_link/:token',
    title: 'Reset Password | Patarabibaha',
    component: GenerateLinkComponent,
    pathMatch: 'full'
  },

  {
    path: 'login',
    title: 'Member Login | Patarabibaha',
    component: LoginComponent,
    pathMatch: 'full'
  },
  {
    path: 'error-page',
    canActivate: [AuthGuard],
    component: ErrorPageComponent,
    pathMatch: 'full'
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class AuthRoutingModule { }
