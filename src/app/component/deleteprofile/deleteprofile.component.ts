import { Component, ElementRef, HostListener, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { Subscription, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { ApiParameterScript } from 'src/app/script/api-parameter';
import { ApiService } from 'src/app/services/api.service';
import { AppService } from 'src/app/services/app.service';
import { PlanService } from 'src/app/services/plan.service';
import { MembershipTheme, assignThemes, isFreePlan, planName, themeForSingle, themeVars } from 'src/app/shared/pb-membership/membership-theme';

/**
 * /v1/delete-profile — a deletion REQUEST to the admin (unchanged): one row in `user_delete_request`
 * with { user_id, user_cause }. Nothing is deleted from this page. When the admin approves, the backend
 * removes the profile, login, photos records, preferences and likes, and keeps name / e-mail / phone /
 * WhatsApp on the deletion record (registerController). The wording on the page follows that.
 */
@Component({
  selector: 'app-deleteprofile',
  templateUrl: './deleteprofile.component.html',
  styleUrls: ['./deleteprofile.component.scss'],
})
export class DeleteprofileComponent implements OnInit, OnDestroy {
  @ViewChild('reasonBox') reasonBox?: ElementRef<HTMLTextAreaElement>;
  @ViewChild('dialogCancel') dialogCancel?: ElementRef<HTMLButtonElement>;

  userid: any;
  reason = '';
  state: 'loading' | 'form' | 'pending' | 'error' = 'loading';
  justSubmitted = false;
  touched = false;
  confirmOpen = false;
  busy = false;
  serverError = '';

  // summary
  name = '';
  image = '';
  gender = '';
  profileStatus = '';
  planLabel = '';
  planDays: number | null = null;
  planVars: Record<string, string> = {};
  planTheme: MembershipTheme | null = null;
  paidPlan = false;

  readonly maxReason = 500;
  private subs = new Subscription();
  private lastFocus: HTMLElement | null = null;

  constructor(
    private AppService: AppService,
    private ApiParameterScript: ApiParameterScript,
    private planService: PlanService,
    private api: ApiService
  ) {}

  get reasonError(): string {
    return this.touched && !this.reason.trim() ? 'Please tell us why you want to delete your profile.' : '';
  }

  ngOnInit(): void {
    this.userid = this.AppService.authStatus?.profile_id;
    const info = this.AppService.authProfile?.user_info || {};
    this.name = info.user_full_name || [info.user_fname, info.user_lname].filter(Boolean).join(' ');
    this.image = info.user_profile_image ? this.AppService.getFilePath() + info.user_profile_image : '';
    this.gender = info.user_gender || '';
    this.profileStatus = info.user_status || '';
    this.readPlan();
    this.loadRequest();
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  /** Same check as before: an existing request means it is waiting for the admin. */
  loadRequest() {
    this.state = 'loading';
    this.subs.add(
      this.ApiParameterScript.fetchdata('user_delete_request', {
        projection: ['user_id'],
        whereConditions: { user_id: this.userid },
      }).subscribe({
        next: (res: any) => (this.state = res?.success && res.data?.length ? 'pending' : 'form'),
        error: () => (this.state = 'error'),
      })
    );
  }

  /** Current plan from the cached plan info; colour from the shared membership themes. */
  private readPlan() {
    const info: any = this.planService.getPlanInfo;
    const cur = info?.currect_active_plan_information;
    if (!info?.success || !cur) return;
    this.planLabel = planName(cur);
    this.paidPlan = !isFreePlan(cur);
    const d = Number(info.plan_expire_in_days);
    this.planDays = isNaN(d) ? null : Math.max(0, d);
    this.planTheme = themeForSingle(cur);
    this.planVars = themeVars(this.planTheme);
    this.subs.add(
      this.api.getAllData().pipe(catchError(() => of(null))).subscribe((res: any) => {
        const all = res?.success && Array.isArray(res.message) ? res.message : [];
        if (all.some((p: any) => String(p.membership_plan_id) === String(cur.membership_plan_id))) {
          this.planTheme = assignThemes(all)[cur.membership_plan_id];
          this.planVars = themeVars(this.planTheme);
        }
      })
    );
  }

  openConfirm() {
    this.touched = true;
    this.serverError = '';
    if (!this.reason.trim()) {
      this.reasonBox?.nativeElement.focus();
      return;
    }
    this.lastFocus = document.activeElement as HTMLElement;
    this.confirmOpen = true;
    setTimeout(() => this.dialogCancel?.nativeElement.focus()); // safe default: Cancel
  }

  @HostListener('document:keydown.escape')
  closeConfirm() {
    if (!this.confirmOpen || this.busy) return;
    this.confirmOpen = false;
    setTimeout(() => this.lastFocus?.focus());
  }

  /** Keep keyboard focus inside the dialog. */
  trapFocus(e: KeyboardEvent, dialog: HTMLElement) {
    if (e.key !== 'Tab') return;
    const f = Array.from(dialog.querySelectorAll<HTMLElement>('button:not([disabled])'));
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  /** Same request as before — only after explicit confirmation, once. */
  confirmDelete() {
    if (this.busy) return;
    this.busy = true;
    this.serverError = '';
    this.subs.add(
      this.ApiParameterScript.savedata('user_delete_request', {
        data: { user_id: this.userid, user_cause: this.reason.trim() },
      }).subscribe({
        next: (res: any) => {
          this.busy = false;
          this.confirmOpen = false;
          if (res?.success) {
            this.justSubmitted = true;
            this.state = 'pending';
            window.scrollTo({ top: 0, behavior: 'smooth' });
          } else {
            this.serverError = 'We could not send your request. Please try again.';
          }
        },
        error: () => {
          this.busy = false;
          this.confirmOpen = false;
          this.serverError = 'We could not reach the server. Please check your connection and try again.';
        },
      })
    );
  }
}
