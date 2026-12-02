import { Component, EventEmitter, HostListener, OnDestroy, OnInit, Output } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { BlockUI, NgBlockUI } from 'ng-block-ui';
import { Subscription, filter } from 'rxjs';
import { AuthService } from 'src/app/auth/auth.service';
import { ApiParameterScript } from 'src/app/script/api-parameter';
import { AppService } from 'src/app/services/app.service';

interface BottomNavItem {
  label: string;
  icon: string;
  link: string;
  /** URL prefixes that mark this item as active. */
  match: string[];
  exact?: boolean;
}

/**
 * Mobile bottom navigation (< 768px) for signed-in members, and for guests on the home page (same
 * items; member-only links go through AuthGuard, which returns guests to the home Sign In panel).
 * Desktop keeps the header + footer.
 * Hidden while the on-screen keyboard is open, inside a chat room (it has its own input bar)
 * and on profile setup (members are held there until their profile is complete).
 */
@Component({
  selector: 'app-buttom-navigation-bar',
  templateUrl: './buttom-navigation-bar.component.html',
  styleUrls: ['./buttom-navigation-bar.component.scss'],
})
export class ButtomNavigationBarComponent implements OnInit, OnDestroy {
  @BlockUI() blockUI: NgBlockUI;
  @Output() sidebarVisibleOption: EventEmitter<boolean> = new EventEmitter();

  isLogin = false;
  authInfo: any;
  notificationCount = 0;
  url = '';
  keyboardOpen = false;

  readonly items: BottomNavItem[] = [
    { label: 'Home', icon: 'fa-solid fa-house', link: '/v1/search_match', match: ['/v1/search_match'], exact: true },
    { label: 'Matches', icon: 'fa-regular fa-heart', link: '/v1/search_match/byCastmatchesforindivisual', match: ['/v1/search_match/'] },
    { label: 'Search', icon: 'fa-solid fa-magnifying-glass', link: '/quick-search', match: ['/quick-search', '/advance-search', '/keyword-search', '/id-search'] },
    {
      label: 'Activity', icon: 'fa-regular fa-eye', link: '/v1/activity/who_view_my_profile_list',
      match: ['/v1/activity', '/v1/contact/', '/v1/shortlisted_profile_list', '/v1/like-profile', '/v1/ignore_profile_list', '/v1/acceptance'],
    },
    { label: 'My Profile', icon: 'fa-regular fa-user', link: '/v1/my-profile', match: ['/v1/my-profile', '/v1/upload_photo', '/v1/my-preference', '/v1/my-plan'] },
  ];

  private readonly hiddenOn = [/^\/chat\/[^/]+/, /^\/v1\/setup\/profile/];
  /** Public pages where guests also get the bar (the mobile footer is hidden site-wide). */
  private readonly guestPages = [/^\/$/, /^\/home$/];
  private subs = new Subscription();

  constructor(
    private auth: AuthService,
    private ApiParameterScript: ApiParameterScript,
    private App: AppService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.url = this.router.url;
    this.subs.add(
      this.router.events
        .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
        .subscribe((e) => {
          this.url = e.urlAfterRedirects;
          this.syncBodyClass();
        })
    );
    this.subs.add(
      this.auth.authCredential.subscribe((res: any) => {
        this.isLogin = !!(res && res.profile_id != null);
        this.authInfo = res ? this.auth.getAuthStatus() || res : null;
        this.syncBodyClass();
      })
    );
    this.subs.add(this.App.notificationCount.subscribe((n: number) => (this.notificationCount = n)));
  }

  get visible(): boolean {
    const path = this.url.split('?')[0];
    if (!this.isLogin) return this.isGuestPage(path);
    return !this.hiddenOn.some((r) => r.test(path));
  }

  isActive(item: BottomNavItem): boolean {
    const path = this.url.split('?')[0].split('#')[0];
    if (item.label === 'Home' && this.isGuestPage(path)) return true;
    return item.exact ? path === item.match[0] : item.match.some((m) => path.startsWith(m));
  }

  /** Guests: Home is the public home page; the other items keep their member links. */
  linkFor(item: BottomNavItem): string {
    return !this.isLogin && item.label === 'Home' ? '/' : item.link;
  }

  private isGuestPage(path: string): boolean {
    return this.guestPages.some((r) => r.test(path.split('?')[0].split('#')[0]));
  }

  /** Reserve space under page content only when the bar is actually shown. */
  private syncBodyClass() {
    document.body.classList.toggle('pb-has-bottom-nav', this.visible);
  }

  // ---- On-screen keyboard: hide the bar while a text field has focus on touch screens ----
  @HostListener('document:focusin', ['$event'])
  onFocusIn(e: FocusEvent) {
    if (this.isTextField(e.target) && window.matchMedia('(max-width: 767.98px) and (pointer: coarse)').matches) {
      this.keyboardOpen = true;
    }
  }

  @HostListener('document:focusout', ['$event'])
  onFocusOut(e: FocusEvent) {
    if (this.isTextField(e.target)) this.keyboardOpen = false;
  }

  private isTextField(t: EventTarget | null): boolean {
    const el = t as HTMLElement | null;
    if (!el) return false;
    if (el.tagName === 'TEXTAREA' || el.isContentEditable) return true;
    if (el.tagName !== 'INPUT') return false;
    const type = ((el as HTMLInputElement).type || 'text').toLowerCase();
    return !['checkbox', 'radio', 'button', 'submit', 'reset', 'file', 'range', 'color'].includes(type);
  }

  public logout() {
    var apidata = {
      data: { online_status: 0 },
      whereConditions: { user_id: this.App.authStatus.profile_id },
    };
    this.blockUI.start('Please Wait We Are Reverting Your Access');
    this.ApiParameterScript.updatedata('user_info', apidata).subscribe((res: any) => {
      this.blockUI.stop();
      this.auth.logout();
    });
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
    document.body.classList.remove('pb-has-bottom-nav');
  }
}
