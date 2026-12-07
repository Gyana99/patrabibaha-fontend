import {
  Component,
  EventEmitter,
  HostListener,
  Inject,
  Input,
  NgZone,
  OnDestroy,
  OnInit,
  Output,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { NavigationEnd, NavigationStart, Router } from '@angular/router';
import { Location, PopStateEvent } from '@angular/common';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { LoginComponent } from 'src/app/auth/login/login.component';
import { AuthService } from 'src/app/auth/auth.service';
import { AppService } from 'src/app/services/app.service';
import { ApiParameterScript } from 'src/app/script/api-parameter';
import { BlockUI, NgBlockUI } from 'ng-block-ui';
import * as moment from 'moment';
import { ApiService } from 'src/app/services/api.service';
import Swal from 'sweetalert2';
import { AppInitializationServiceService } from 'src/app/services/app-initialization-service.service';
import { environment } from 'src/environments/environment';

@Component({
  selector: 'app-nav-bar',
  templateUrl: './nav-bar.component.html',
  styleUrls: ['./nav-bar.component.scss'],
})
export class NavBarComponent implements OnInit, OnDestroy {
  @BlockUI() blockUI: NgBlockUI;
  // **************************
  public isCollapsed = true;
  private lastPoppedUrl: any;
  private yScrollStack: number[] = [];
  public version: any;
  public screenWidth: any;
  public navBtnCollapse: Boolean = false;
  public isLogin: Boolean = false;
  public LoginInformation: any;
  public authInfo: any;
  public profile_image = '';
  @Input() sidebarVisible: boolean = false;
  perfectshoe: boolean = false;
  applicationlinkios: any;
  applicationlinkand: any;
  image: any;
  url: any = environment.filePath + '/logo_image/';
  @HostListener('window:resize', ['$event'])
  onResizes(event: any) {
    this.screenWidth = window.innerWidth;
  }
  /**
   * Header shadow on scroll. Listened to outside Angular (passive, once per frame): a window:scroll
   * HostListener ran change detection for the whole app on every scroll event.
   */
  private scrollCleanup?: () => void;
  private watchScroll() {
    this.zone.runOutsideAngular(() => {
      let frame = 0;
      const check = () => {
        frame = 0;
        const scrolled = window.scrollY > 8;
        if (scrolled !== this.isScrolled) this.zone.run(() => (this.isScrolled = scrolled));
      };
      const onScroll = () => { if (!frame) frame = requestAnimationFrame(check); };
      window.addEventListener('scroll', onScroll, { passive: true });
      check();
      this.scrollCleanup = () => {
        cancelAnimationFrame(frame);
        window.removeEventListener('scroll', onScroll);
      };
    });
  }

  ngOnDestroy(): void {
    this.scrollCleanup?.();
  }

  @HostListener('document:keydown.escape')
  onEscape() {
    if (this.menuOpen) this.closeMenu();
  }

  // ---- Revamp: header / drawer state ----
  menuOpen = false;
  isScrolled = false;
  openGroup: string | null = null;
  fallbackLogo = 'assets/img/brand/patarabibaha-logo.png';

  readonly guestLinks = [
    { label: 'Home', link: '/', exact: true },
    { label: 'Membership', link: '/subscription/plan' },
    { label: 'Success Stories', link: '/success_story' },
    { label: 'About Us', link: '/about-us' },
    { label: 'Contact Us', link: '/contact-us' },
  ];

  /**
   * Logged-in navigation groups — one definition for desktop dropdowns and the mobile drawer.
   * Stored as a property (NOT a getter): *ngFor over a getter that returns new objects
   * recreates every routerLinkActive link on each change-detection pass, which loops forever.
   */
  memberGroups: any[] = this.buildMemberGroups();

  private buildMemberGroups(): any[] {
    const matches: any[] = [
      { label: 'Recommended Matches', link: '/v1/search_match/recommend_matches' },
      { label: 'Premium Matches', link: '/v1/search_match/premium_matches' },
      { label: 'Match of the Day', link: '/v1/search_match/premium_matches' },
    ];
    if (this.perfectshoe) {
      matches.push({ label: 'Perfect Match', link: '/v1/search_match/Perfect_Match' });
    }
    return [
      {
        key: 'profile', label: 'Profile', icon: 'fa-regular fa-user',
        items: [
          { label: 'View Profile', link: '/v1/my-profile' },
          { label: 'My Messages', link: '/chat' },
          { label: 'Upload Photo', link: '/v1/upload_photo' },
          { label: 'Upload Horoscope', link: '/v1/upload-horoscope' },
          { label: 'Upload ID Proof', link: '/v1/upload_id_proof' },
          { label: 'Upload Payment Slip', link: '/v1/upload_payment_slip' },
        ],
      },
      {
        key: 'activity', label: 'Activity', icon: 'fa-regular fa-eye',
        items: [
          { label: 'I Viewed Profile', link: '/v1/activity/my_view_profile_list' },
          { label: 'Viewed My Profile', link: '/v1/activity/who_view_my_profile_list' },
          { label: 'I Viewed Contact', link: '/v1/contact/i_viewed' },
          { label: 'Viewed My Contact', link: '/v1/contact/viewed_my_contact' },
          { label: 'Shortlisted Profiles', link: '/v1/shortlisted_profile_list' },
          { label: 'Blocked Profiles', link: '/v1/ignore_profile_list' },
          { label: 'Requested Profiles', link: '/v1/acceptance' },
          { label: 'Liked Profiles', link: '/v1/like-profile' },
        ],
      },
      { key: 'matches', label: 'Matches', icon: 'fa-regular fa-heart', items: matches },
      {
        key: 'search', label: 'Search', icon: 'fa-solid fa-magnifying-glass',
        items: [
          { label: 'Quick Search', link: '/quick-search' },
          { label: 'Advanced Search', link: '/advance-search' },
          { label: 'Keyword Search', link: '/keyword-search' },
          { label: 'ID Search', link: '/id-search' },
        ],
      },
      {
        key: 'membership', label: 'Membership', icon: 'fa-regular fa-gem',
        items: [
          { label: 'Current Plan & Expiry', link: '/v1/my-plan' },
          { label: 'Upgrade Plan & Offers', link: '/subscription/plan' },
        ],
      },
      {
        key: 'story', label: 'Stories', icon: 'fa-regular fa-star',
        items: [
          { label: 'View Success Stories', link: '/success_story' },
          { label: 'Add Your Story', link: '/add_success_story' },
        ],
      },
      {
        key: 'help', label: 'Help', icon: 'fa-regular fa-circle-question',
        items: [
          { label: 'Contact Us', link: '/contact-us' },
          { label: 'Contact Admin', link: '/contact-to-admin' },
          { label: 'Privacy Policy', link: '/privacy_policy' },
          { label: 'Terms & Conditions', link: '/terms_conditions' },
        ],
      },
    ];
  }

  /**
   * Header always shows the Patarabibaha brand mark. The admin-uploaded logo
   * (appConfig.logoList, still loaded into `image`) currently holds a different
   * brand's artwork, so it is not used here. To switch back to the admin logo:
   * return this.image ? this.url + this.image : this.fallbackLogo;
   */
  get logoSrc(): string {
    return this.fallbackLogo;
  }

  get profileImageUrl(): string {
    return this.profile_image ? this.app.getFilePath() + this.profile_image : 'assets/img/border-male.gif';
  }

  get completion(): number {
    return Math.min(100, this.persentage || 0);
  }

  toggleMenu() {
    this.menuOpen ? this.closeMenu() : this.openMenu();
  }

  openMenu() {
    this.menuOpen = true;
    this.document.body.style.overflow = 'hidden';
    this.borgerclicked();
  }

  closeMenu() {
    this.menuOpen = false;
    this.openGroup = null;
    this.document.body.style.overflow = '';
  }

  toggleGroup(key: string) {
    this.openGroup = this.openGroup === key ? null : key;
  }

  onLogoError(event: Event) {
    const img = event.target as HTMLImageElement;
    if (!img.src.endsWith(this.fallbackLogo)) img.src = this.fallbackLogo;
  }
  persentage: number = 0;
  activeServiceDropDown: boolean = false;
  logoUrl: any = '';
  user_privacy: any;
  notificationCount: any = 0;
  elem: any;
  // @Inject(DOCUMENT) private document: any
  activeFullScreenMode: boolean = false;
  constructor(
    private appservices: AppService,
    public location: Location,
    private router: Router,
    private modalService: NgbModal,
    private auth: AuthService,
    private app: AppService,
    private ApiParameterScript: ApiParameterScript,
    private ApiService: ApiService,
    private AppInitializationServiceService: AppInitializationServiceService,
    @Inject(DOCUMENT) private document: any,
    private zone: NgZone
  ) {}

  openFullscreen() {
   // console.log('active FullScreen Mode');
    if (!this.activeFullScreenMode) {
      this.activeFullScreenMode = true;
      if (this.elem.requestFullscreen) {
        this.elem.requestFullscreen();
      } else if (this.elem.mozRequestFullScreen) {
        /* Firefox */
        this.elem.mozRequestFullScreen();
      } else if (this.elem.webkitRequestFullscreen) {
        /* Chrome, Safari and Opera */
        this.elem.webkitRequestFullscreen();
      } else if (this.elem.msRequestFullscreen) {
        /* IE/Edge */
        this.elem.msRequestFullscreen();
      }
    } else {
      this.activeFullScreenMode = false;
      this.closeFullscreen();
    }
  }
  /* Close fullscreen */
  closeFullscreen() {
    //console.log('In active FullScreen Mode');
    if (this.document.exitFullscreen) {
      this.document.exitFullscreen();
    } else if (this.document.mozCancelFullScreen) {
      /* Firefox */
      this.document.mozCancelFullScreen();
    } else if (this.document.webkitExitFullscreen) {
      /* Chrome, Safari and Opera */
      this.document.webkitExitFullscreen();
    } else if (this.document.msExitFullscreen) {
      /* IE/Edge */
      this.document.msExitFullscreen();
    }
  }

  ngOnInit() {
    this.watchScroll();
    this.getSocialMedia();
    this.getLogo();
    this.logoUrl =
      this.app.getFilePath() +
      'logo_image/' +
      this.app.appConfig['logoList'].image;
    this.elem = document.documentElement;
    this.auth.authCredential.subscribe((res: any) => {
      if (res) {
        this.isLogin = res.token ? true : false;
        this.authInfo = this.auth.getAuthStatus()
          ? this.auth.getAuthStatus()
          : res;


        this.ApiParameterScript.fetchdata('user_info', {
          projection: ['user_privacy', 'user_profile_image'],
          whereConditions: { user_id: this.app.authStatus?.profile_id },
        }).subscribe((res: any) => {
          if (res.success && res['data'].length > 0) {
            this.ApiParameterScript.fetchdata('user_profile_images', {
              projection: ['user_profile_images'],
              whereConditions: { user_id: this.app.authStatus?.profile_id },
            }).subscribe((res: any) => {
              if (res.success && res['data'].length > 0) {
               // console.log(res['data']);

                let profile_image_array = res['data'].map((ele: any) => {
                  return ele.user_profile_images;
                });
                if (profile_image_array.includes(this.app.authProfile.user_info.user_profile_image)){
                  this.profile_image = this.app.authProfile.user_info.user_profile_image;
                }else{
                  this.profile_image = profile_image_array[0];
                }
                //console.log(this.profile_image);
              }
            });
            this.user_privacy =
              res['data'][0].user_privacy == 'public' ? true : false;
          }
        });
        this.matchPerfect();
      }
    });
    this.router.events.subscribe((event) => {
      this.isCollapsed = true;
      if (event instanceof NavigationStart) {
        if (event.url != this.lastPoppedUrl)
          this.yScrollStack.push(window.scrollY);
      } else if (event instanceof NavigationEnd) {
        if (this.menuOpen) this.closeMenu();
        if (event.url == this.lastPoppedUrl) {
          this.lastPoppedUrl = undefined;
          //    window.scrollTo(0, this.yScrollStack.pop());
        } else window.scrollTo(0, 0);
      }
    });
    this.location.subscribe((ev: PopStateEvent) => {
      this.lastPoppedUrl = ev.url;
    });

    const notification = setInterval(() => {
      if (!this.app.authStatus) {
        clearInterval(notification);
      } else {
        var query = `SELECT COUNT(notify_status_view) as count FROM notification INNER JOIN user_info ON notification.notify_by_id=user_info.user_id AND notification.notify_to_id='${this.app.authStatus?.profile_id}' AND notification.notify_status_view=0`;
        this.ApiParameterScript.fetchDataFormQuery(query).subscribe(
          (res: any) => {
            if (res.success) {
              this.notificationCount = res['data'][0].count;
              this.app.notificationCount.next(parseInt(res['data'][0].count));
            }
          }
        );
      }
    }, 15000);

    
  }
  matchPerfect() {
    let param = {
      user_id: this.appservices.authStatus?.profile_id,
    };
    this.ApiService.perfactMatch(param).subscribe((res: any) => {
      if (res.success) {
        this.perfectshoe = true;
        this.memberGroups = this.buildMemberGroups();
      } else {
        this.perfectshoe = false;
        this.memberGroups = this.buildMemberGroups();
        //this.router.navigate(['v1/search_match/recommend_matches']);
      }
    });
  }

  isHome() {
    var titlee = this.location.prepareExternalUrl(this.location.path());

    if (titlee === '#/home') {
      return true;
    } else {
      return false;
    }
  }
  isDocumentation() {
    var titlee = this.location.prepareExternalUrl(this.location.path());
    if (titlee === '#/documentation') {
      return true;
    } else {
      return false;
    }
  }

  public toggleNavBtn() {
    // if (this.isLogin) {
    this.sidebarVisible = true;
    // } else {
    //   this.navBtnCollapse = !this.navBtnCollapse;
    // }
  }

  activeDropDownForMobail() {
    if (this.activeServiceDropDown) {
      this.activeServiceDropDown = false;
    } else {
      this.activeServiceDropDown = true;
    }
  }
  onclickHideNav() {
    if (this.navBtnCollapse) {
      this.navBtnCollapse = !this.navBtnCollapse;
    }

    var navbar = document.getElementById('navbar');
    navbar?.classList.remove('navbar-mobile');
  }

  public logout() {
    var date = moment.utc().format('YYYY-MM-DD HH:mm:ss');
    var localTime: any = moment.utc(date).toDate();
    localTime = moment(localTime).format('YYYY-MM-DD HH:mm:ss');
    let logindata = {
      data: {
        logout_date_time: localTime,
        current_login_states: 0,
      },
      whereConditions: {
        user_id: this.app.authStatus.profile_id,
        current_login_states: 1,
      },
    };

    this.ApiParameterScript.updatedata('login_activity', logindata).subscribe(
      (res) => {}
    );
    var apidata = {
      data: { online_status: 0 },
      whereConditions: { user_id: this.app.authStatus.profile_id },
    };

    this.blockUI.start('Please Wait We Are Reverting Your Access');
    this.ApiParameterScript.updatedata('user_info', apidata).subscribe(
      (res: any) => {
        this.blockUI.stop();
        // if(res.success){
        this.auth.logout();
        // }
      }
    );
  }

  public changePrivacy() {
    //this.blockUI.start('Please wait...')
    this.ApiParameterScript.updatedata('user_info', {
      data: { user_privacy: this.user_privacy ? 'public' : 'private' },
      whereConditions: { user_id: this.app.authStatus.profile_id },
    }).subscribe((res: any) => {
     // console.log(res);
      this.blockUI.stop();
    });
  }

  requestForDeletemyAcount() {
    this.sidebarVisible = false;
    let alldata = this.auth.getAuthStatus();
    //console.log(alldata);
    Swal.fire({
      html: `
          <p>
          ID: <strong>${alldata.profile_id}</strong>
          </p>
          <p>
          Name: <strong>${alldata.profile_name}</strong>
          </p>
          <p>
          Name: <strong>${alldata.profile_email}</strong>
          </p>

          `,
    });
  }

  getSocialMedia() {
    var fetchData = {
      projection: ['application_link_ios', 'application_link_and'],
      whereConditions: { id: 1 },
    };
    this.ApiParameterScript.unsecuredFatchquary(
      'social_media_links',
      fetchData,
      true,5 * 60 * 60 * 1000

    ).subscribe((res: any) => {
     // console.log(res['data'][0]);
      if (res.status) {
        this.applicationlinkios = res['data'][0].application_link_ios;
        this.applicationlinkand = res['data'][0].application_link_and;
      }
    });
  }
  getLogo() {
    const appConfigString = localStorage.getItem('AppConfig');
    if (appConfigString) {
      try {
        const appConfig = JSON.parse(appConfigString);
        this.image = appConfig.logoList.image;
      } catch (error) {
        console.error('Error parsing AppConfig:', error);
      }
    } else {
      console.warn('AppConfig is not found in localStorage');
    }
  }
  borgerclicked() {
    if (this.isLogin) {
      this.persentage = 0;
      this.ApiParameterScript.getprofile({
        userid: this.appservices.authStatus.profile_id,
      }).subscribe((res: any) => {
        if (res.status) {
          // console.log('about us '+ );
          // console.log('user_diet_hobbies '+typeof(res.user_diet_hobbies));
          // console.log('user_education_occupations '+typeof(res.user_education_occupations));
          // console.log('user_family '+typeof(res.user_family));
          // console.log('user_horoscope_deatils '+typeof(res.user_horoscope_deatils));
          // console.log('user_info '+typeof(res.user_info));
          // console.log('user_locations '+Object.keys(res.user_locations).length);
          // console.log('user_partnerpreference '+typeof(res.user_partnerpreference));
          // console.log('user_physical_details '+typeof(res.user_physical_details));
          // console.log('user_profile_images '+typeof(res.user_profile_images));
          // console.log('user_religion '+typeof(res.user_religion));

          if (Object.keys(res.user_about).length > 0) {
            this.persentage += 7;
          }
          if (Object.keys(res.user_diet_hobbies).length > 0) {
            this.persentage += 7;
          }
          if (Object.keys(res.user_education_occupations).length > 0) {
            this.persentage += 7;
          }
          if (Object.keys(res.user_family).length > 0) {
            this.persentage += 7;
          }
          if (Object.keys(res.user_horoscope_deatils).length > 0) {
            this.persentage += 7;
          }
          if (Object.keys(res.user_info).length > 0) {
            this.persentage += 7;
          }
          if (Object.keys(res.user_locations).length > 0) {
            this.persentage += 7;
          }
          if (Object.keys(res.user_partnerpreference).length > 0) {
            this.persentage += 6;
          }
          if (Object.keys(res.user_physical_details).length > 0) {
            this.persentage += 6;
          }
          if (Object.keys(res.user_profile_images).length > 0) {
            this.persentage += 7;
          }
          if (Object.keys(res.user_religion).length > 0) {
            this.persentage += 7;
          }
          if (res.user_profile_status == 'Completed') {
            this.persentage += 1;
          }
          var fetchData1 = {
            projection: ['*'],
            whereConditions: {
              user_ID: this.appservices.authStatus.profile_id,
            },
          };
          this.ApiParameterScript.fetchdatawitherLoder(
            'user_profile_images',
            fetchData1
          ).subscribe((images: any) => {
            if (images.status && images['data'].length > 0) {
              // alert
              this.persentage += 6;
            }
          });
          this.ApiParameterScript.fetchdatawitherLoder(
            'use_horoscope_upload',
            fetchData1
          ).subscribe((images: any) => {
            if (images.status && images['data'].length > 0) {
              this.persentage += 6;
            }
          });
          this.ApiParameterScript.fetchdatawitherLoder(
            'use_id_upload',
            fetchData1
          ).subscribe((images: any) => {
            if (images.status && images['data'].length > 0) {
              this.persentage += 6;
            }
          });
          this.ApiParameterScript.fetchdatawitherLoder(
            'use_payment_slip_upload',
            fetchData1
          ).subscribe((images: any) => {
            if (images.status && images['data'].length > 0) {
              this.persentage += 6;
            }
          });
        }
        // if(this.persentage > 100){
        //   this.borgerclicked();
        // }
      });
    }
  }
}
