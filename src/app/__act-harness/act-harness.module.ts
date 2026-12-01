// TEMPORARY test harness (mock API) — delete this folder and its route after testing.
import { Component, Injector, NgModule, OnInit, ViewChild, ViewContainerRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { timer } from 'rxjs';
import { map } from 'rxjs/operators';
import { PagesModule } from '../pages/pages.module';
import { ApiParameterScript } from '../script/api-parameter';
import { AppService } from '../services/app.service';
import { QuickSearchComponent } from '../pages/quick-search/quick-search.component';
import { AdvanceSearchComponent } from '../pages/advance-search/advance-search.component';
import { KeywordSearchComponent } from '../pages/keyword-search/keyword-search.component';
import { IdSearchComponent } from '../pages/id-search/id-search.component';

@Component({ template: `<div id="__h"><ng-template #host></ng-template></div>` })
export class ActHarnessComponent implements OnInit {
  @ViewChild('host', { read: ViewContainerRef, static: true }) host!: ViewContainerRef;
  constructor(private route: ActivatedRoute, private injector: Injector) {}
  ngOnInit() {
    const page = this.route.snapshot.queryParamMap.get('page') || 'quick';
    const fail = this.route.snapshot.queryParamMap.get('fail') === '1';
    const w: any = window;
    w.__log = [];
    const log = (x: any) => w.__log.push(x);
    // record what the browser WOULD post, then cancel (never leave for the external site in tests)
    window.addEventListener('submit', (e: Event) => {
      const f = e.target as HTMLFormElement;
      const fd: Record<string, string[]> = {};
      new FormData(f).forEach((v, k) => (fd[k] = [...(fd[k] || []), String(v)]));
      log({ submit: { action: f.getAttribute('action'), method: f.method, blockedByPage: e.defaultPrevented, data: fd } });
      e.preventDefault();
    });
    const fake: any = {
      fetchdata: (table: string, req: any) => {
        log({ fetch: table, req });
        if (fail) return timer(400).pipe(map(() => { throw new Error('x'); }));
        const id = String(req.whereConditions.user_id).toUpperCase();
        return timer(600).pipe(map(() => ({ success: true, data: id === 'CMB2D3I8722' ? [{ user_id: 'CMB2D3I8722' }] : [] })));
      },
    };
    const router = this.injector.get(Router);
    (router as any).navigate = (cmds: any[]) => { log({ navigate: cmds }); return Promise.resolve(true); };
    const injector = Injector.create({
      providers: [
        { provide: ApiParameterScript, useValue: fake },
        { provide: AppService, useValue: { authStatus: { profile_id: 'CMTEST0001' } } },
      ],
      parent: this.injector,
    });
    const comps: any = { quick: QuickSearchComponent, advanced: AdvanceSearchComponent, keyword: KeywordSearchComponent, id: IdSearchComponent };
    this.host.createComponent(comps[page], { injector });
  }
}

@NgModule({
  declarations: [ActHarnessComponent],
  imports: [CommonModule, RouterModule.forChild([{ path: '', pathMatch: 'full', component: ActHarnessComponent }])],
})
export class ActHarnessModule {}
export const __keepScope = PagesModule;
