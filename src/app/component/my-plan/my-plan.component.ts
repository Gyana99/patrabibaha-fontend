import { Component, OnDestroy, OnInit } from '@angular/core';
import { forkJoin, of, Subscription } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { ApiParameterScript } from 'src/app/script/api-parameter';
import { ApiService } from 'src/app/services/api.service';
import { AppService } from 'src/app/services/app.service';
import {
  MembershipTheme,
  PlanSpec,
  assignThemes,
  inr,
  isFreePlan,
  planName,
  planSpecs,
  themeForSingle,
  themeVars,
} from 'src/app/shared/pb-membership/membership-theme';

interface UsageCard {
  key: string;
  label: string;
  icon: string;
  tone: string;
  remaining: number;
  total: number | null;
  used: number | null;
  /** 0–100, only when both numbers are known and consistent */
  percentUsed: number | null;
}

/**
 * Usage counters (existing tables, existing meaning):
 *  - plan_details         = what the plan granted (totals)
 *  - edited_plan_details  = what is left (decremented by planCalculationController on each use)
 * The previous page showed them the wrong way round ("total out of remaining").
 */
const USAGE: { key: string; label: string; icon: string; tone: string }[] = [
  { key: 'profile_viwe', label: 'Profile views', icon: 'fa-regular fa-eye', tone: 'purple' },
  { key: 'photoviwe', label: 'Photo views', icon: 'fa-regular fa-image', tone: 'amber' },
  { key: 'contact_view', label: 'Contact views', icon: 'fa-solid fa-address-book', tone: 'blue' },
  { key: 'contact_view_other', label: 'Your number shown to others', icon: 'fa-solid fa-phone', tone: 'blue' },
  { key: 'sendmessage', label: 'Messages', icon: 'fa-regular fa-paper-plane', tone: 'rose' },
  { key: 'chating', label: 'Chats', icon: 'fa-regular fa-comments', tone: 'rose' },
  { key: 'horscope', label: 'Horoscope views', icon: 'fa-solid fa-moon', tone: 'emerald' },
];

@Component({
  selector: 'app-my-plan',
  templateUrl: './my-plan.component.html',
  styleUrls: ['./my-plan.component.scss'],
})
export class MyPlanComponent implements OnInit, OnDestroy {
  state: 'loading' | 'error' | 'none' | 'ready' = 'loading';

  plan: any = null; // active user_plan_deatils row joined with membership_plan (same query as before)
  theme: MembershipTheme | null = null;
  vars: Record<string, string> = {};
  name = '';
  icon = '';
  free = false;
  amount = '';
  startDate: Date | null = null;
  endDate: Date | null = null;
  totalDays: number | null = null;
  daysLeft: number | null = null;
  expired = false;
  progress: number | null = null;

  usage: UsageCard[] = [];
  specs: PlanSpec[] = [];

  private sub?: Subscription;

  constructor(
    private ApiParameterScript: ApiParameterScript,
    private appService: AppService,
    private api: ApiService
  ) {}

  ngOnInit(): void {
    this.load();
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  load() {
    this.state = 'loading';
    this.sub?.unsubscribe();
    const me = this.appService.authStatus?.profile_id;
    if (!me) {
      this.state = 'none';
      return;
    }
    const active$ = this.ApiParameterScript.fetchDataFormQuery(
      `SELECT A.*, B.* FROM user_plan_deatils AS A JOIN membership_plan AS B
       ON A.user_plan_id = B.membership_plan_id WHERE A.active_status = 1 AND A.user_id = '${me}'`
    );
    const req = { projection: ['*'], whereConditions: { user_id: me } };
    const remaining$ = this.ApiParameterScript.fetchdata('edited_plan_details', req).pipe(catchError(() => of(null)));
    const totals$ = this.ApiParameterScript.fetchdata('plan_details', req).pipe(catchError(() => of(null)));
    const all$ = this.api.getAllData().pipe(catchError(() => of(null)));

    this.sub = forkJoin([active$, remaining$, totals$, all$]).subscribe({
      next: ([activeRes, remRes, totRes, allRes]: any[]) => {
        const plan = activeRes?.success && activeRes.data?.length ? activeRes.data[0] : null;
        if (!plan) {
          this.state = 'none';
          return;
        }
        this.plan = plan;
        const all = allRes?.success && Array.isArray(allRes.message) ? allRes.message : [];
        this.theme = all.some((x: any) => String(x.membership_plan_id) === String(plan.membership_plan_id))
          ? assignThemes(all)[plan.membership_plan_id]
          : themeForSingle(plan);
        this.vars = themeVars(this.theme);
        this.icon = this.theme.icon;
        this.name = planName(plan);
        this.free = isFreePlan(plan);
        this.amount = this.free ? 'Free' : inr(Number(plan.membership_plan_amount) || 0);
        this.computeValidity(plan);
        this.specs = planSpecs(plan);
        const rem = remRes?.success && remRes.data?.length ? remRes.data[0] : null;
        const tot = totRes?.success && totRes.data?.length ? totRes.data[0] : null;
        this.usage = rem ? this.buildUsage(rem, tot) : [];
        this.state = 'ready';
      },
      error: () => (this.state = 'error'),
    });
  }

  trackByKey(_i: number, u: UsageCard) {
    return u.key;
  }

  private computeValidity(plan: any) {
    const valid = (v: any) => {
      const d = v ? new Date(String(v).replace(' ', 'T')) : null;
      return d && !isNaN(d.getTime()) ? d : null;
    };
    this.startDate = valid(plan.plan_stating_date);
    this.endDate = valid(plan.plan_ending_date);
    const dayMs = 86400000;
    if (this.startDate && this.endDate && this.endDate > this.startDate) {
      this.totalDays = Math.round((this.endDate.getTime() - this.startDate.getTime()) / dayMs);
    } else {
      const d = Number(plan.membership_plan_validity_date);
      this.totalDays = d > 0 ? d : null;
    }
    if (this.endDate) {
      const left = Math.ceil((this.endDate.getTime() - Date.now()) / dayMs);
      this.expired = left <= 0;
      this.daysLeft = Math.max(0, left); // never negative
      this.progress = this.totalDays ? Math.min(100, Math.max(0, ((this.totalDays - this.daysLeft) / this.totalDays) * 100)) : null;
    } else {
      this.daysLeft = null;
      this.expired = false;
      this.progress = null;
    }
  }

  private buildUsage(rem: any, tot: any): UsageCard[] {
    return USAGE.map((u) => {
      const remaining = Math.max(0, Number(rem?.[u.key]) || 0);
      const t = tot ? Number(tot[u.key]) : NaN;
      const consistent = !isNaN(t) && t > 0 && remaining <= t;
      return {
        ...u,
        remaining,
        total: consistent ? t : null,
        used: consistent ? t - remaining : null,
        percentUsed: consistent ? Math.round(((t - remaining) / t) * 100) : null,
      };
    }).filter((c) => c.remaining > 0 || c.total !== null);
  }
}
