import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ErrorPageComponent } from './error-page/error-page.component';
import { HomeComponent } from './home/home.component';
import { AboutUsComponent } from './about-us/about-us.component';
import { ContactUsComponent } from './contact-us/contact-us.component';
import { TermConditionComponent } from './term-condition/term-condition.component';
import { PrivacyPolicyComponent } from './privacy-policy/privacy-policy.component';
import { SuccessStoryComponent } from './success-story/success-story.component';
import { AddsucessstoryComponent } from './addsucessstory/addsucessstory.component';
import { AuthGuard } from '../auth/auth.guard';
import { AdvanceSearchComponent } from './advance-search/advance-search.component';
import { IdSearchComponent } from './id-search/id-search.component';
import { KeywordSearchComponent } from './keyword-search/keyword-search.component';
import { QuickSearchComponent } from './quick-search/quick-search.component';
import { ContactToAdminComponent } from '../component/contact-to-admin/contact-to-admin.component';
import { CheckProfileStatusGuard } from '../component/check-profile-status.guard';
import { SuspendGuard } from '../component/suspend.guard';
// import { AuthGuard } from '../auth/auth.guard';
// import { LandingPageComponent } from './landing-page/landing-page.component';


const routes: Routes = [

  {
    path: "",
    title: 'Patarabibaha – Find Your Perfect Life Partner',
    component: HomeComponent
  },
  {
    path: "home",
    title: 'Patarabibaha – Find Your Perfect Life Partner',
    component: HomeComponent
  },
  {
    path:"error",
    title: 'Page Not Found | Patarabibaha',
    component:ErrorPageComponent
  },
  {
    path:"about-us",
    title: 'About Us | Patarabibaha',
    //canActivate:[CheckProfileStatusGuard],
    component:AboutUsComponent
  },
  {
    path:"contact-us",
    title: 'Contact Us | Patarabibaha',
    //canActivate:[CheckProfileStatusGuard],
    component:ContactUsComponent
  },
  {
    path:"privacy-policy",
    title: 'Return Policy | Patarabibaha',
    //canActivate:[CheckProfileStatusGuard],
    component:ContactUsComponent
  },
  {
    path:"terms_conditions",
    title: 'Terms & Conditions | Patarabibaha',
    //canActivate:[CheckProfileStatusGuard],
    component:TermConditionComponent
  },
  {
    path:"privacy_policy",
    title: 'Privacy Policy | Patarabibaha',
   // canActivate:[CheckProfileStatusGuard],
    component:PrivacyPolicyComponent
  },
  {
    path:"success_story",
    title: 'Success Stories | Patarabibaha',
    //canActivate:[CheckProfileStatusGuard],
    component:SuccessStoryComponent
  },
  {
    path:"success_story/:id",
    title: 'Success Story | Patarabibaha',
    //canActivate:[CheckProfileStatusGuard],
    component:SuccessStoryComponent
  },
  {
    path:'add_success_story',
    title: 'Share Your Story | Patarabibaha',
    canActivate : [AuthGuard , CheckProfileStatusGuard,SuspendGuard],
    component : AddsucessstoryComponent
  },
  {
    path:'quick-search',
    title: 'Quick Search | Patarabibaha',
    canActivate:[CheckProfileStatusGuard],
    component:QuickSearchComponent
  },
  {
    path:'advance-search',
    title: 'Advanced Search | Patarabibaha',
    canActivate:[CheckProfileStatusGuard],
    component:AdvanceSearchComponent
  },
  {
    path:'keyword-search',
    title: 'Keyword Search | Patarabibaha',
    canActivate:[CheckProfileStatusGuard],
    component:KeywordSearchComponent
  },
  {
    path:'id-search',
    title: 'Search by ID | Patarabibaha',
    canActivate:[CheckProfileStatusGuard],
    component:IdSearchComponent
  },
  {
    path:'contact-to-admin',
    title: 'Contact Admin | Patarabibaha',
    canActivate:[CheckProfileStatusGuard],
    component:ContactToAdminComponent
  },



];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class PagesRoutingModule { }
