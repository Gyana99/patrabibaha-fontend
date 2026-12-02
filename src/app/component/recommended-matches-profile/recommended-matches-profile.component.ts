
import { ChangeDetectorRef, Component, ElementRef, Input, NgZone, OnDestroy, OnInit, Output, ViewChild } from '@angular/core';
import * as _ from 'lodash';
import { BlockUI, NgBlockUI } from 'ng-block-ui';
import { ApiParameterScript } from 'src/app/script/api-parameter';
import { AppService } from 'src/app/services/app.service';
import Party from 'party-js';
import { CommonService } from 'src/app/services/common.service';
import { SharedDataService } from 'src/app/shared/shared-data-service.service';

let railSeq = 0;

@Component({
  selector: 'app-recommended-matches-profile',
  templateUrl: './recommended-matches-profile.component.html',
  styleUrls: ['./recommended-matches-profile.component.scss']
})
export class RecommendedMatchesProfileComponent implements OnInit, OnDestroy {

  @BlockUI() blockUI: NgBlockUI;
  @Input() sectionNameRequired: boolean = true
  @Input() sectionName: String = "Recommended Matches For You"
  // @Input() sectionCategory: String = "Vegetable"
  @Input() matchUserList: any[] = [];
  @Input() loadingSkeltonLoader: boolean = true;
  @Input() imageURL: string = "https://choicemarriage.com/"
  @Input() nodataVisible: boolean = false
  @Input() link: any = '';
  @Output() count:number = 0;
  @Input() query: string = 'select'
  @Input() apiName: string = ''
  @Input() requiredApiCall: boolean = true
  @Input() sideScollView: boolean = true
  visible: boolean = false;
  imgURL: string = "https://choicemarriage.com/"

  // ---- Previous / Next for the side-scroll slider ----
  readonly railId = 'pb-match-rail-' + ++railSeq;
  canPrev = false;
  canNext = false;
  private railEl?: HTMLElement;
  private railCleanup?: () => void;

  @ViewChild('rail') set rail(ref: ElementRef<HTMLElement> | undefined) {
    const el = ref?.nativeElement;
    if (el === this.railEl) return;
    this.railCleanup?.();
    this.railCleanup = undefined;
    this.railEl = el;
    // reset after this check (the heading above has already been rendered)
    if (!el) { Promise.resolve().then(() => this.setNav(false, false)); return; }
    // listeners outside Angular: change detection runs only when a button state changes
    this.zone.runOutsideAngular(() => {
      // at most one check per 60ms while scrolling/resizing (plus a final one when it stops)
      let timer: any = 0;
      const update = () => { if (!timer) timer = setTimeout(() => { timer = 0; this.updateNav(); }, 60); };
      el.addEventListener('scroll', update, { passive: true });
      const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : undefined;
      ro?.observe(el);
      window.addEventListener('resize', update);
      update();
      this.railCleanup = () => {
        clearTimeout(timer);
        el.removeEventListener('scroll', update);
        ro?.disconnect();
        window.removeEventListener('resize', update);
      };
    });
  }

  constructor(
    private ApiParameterScript: ApiParameterScript,
    private AppService: AppService,
    private commonService: CommonService,
    private SharedDataService: SharedDataService,
    private zone: NgZone,
    private cdr: ChangeDetectorRef
  ) {
    this.imgURL = this.AppService.getFilePath()
  }

  ngOnInit(): void {
    if (this.requiredApiCall) {
      this.getDynamicApiCallForFetchData()
    } else {
      this.loadingSkeltonLoader = false
    }
  }

  like(data: any, index: number) {
    // this.blockUI.start("Please Wait...")
    data['isLiked'] = data['isLiked'] ? false : true;
    this.matchUserList[index] = data;
    var like = document.getElementById(`profile_animation_id_${index}`);
    if (like != null && data['isLiked']) {
      Party.confetti(like, {
        // Specify further (optional) configuration here.
        count: Party.variation.range(10, 50),
        spread: 10,
        size: Party.variation.range(0.6, 1.4),
      });
    }
    this.matchUserList[index] = data;
    this.commonService.likeDislikeProfile(data)
  }


  getDynamicApiCallForFetchData() {
    //console.log('lllll');

    this.AppService.generateApiEndPoint.subscribe((apiendpoint: string) => {
      this.loadingSkeltonLoader = true
      this.matchUserList = []
      this.apiName = this.apiName == '' ? apiendpoint : this.apiName
     // this.ApiParameterScript.fetchdata('user_like', { "projection": ["liked_profile"], "whereConditions": { liked_by_profile_id: this.AppService.authStatus.profile_id, isLiked: 1 } }).subscribe((likeProfileRes: any) => {
        this.ApiParameterScript.getmatches({ user_id: this.AppService.authStatus.profile_id }, this.apiName).subscribe(
          (matchData: any) => {
            let count:any =[]
            this.loadingSkeltonLoader = false
            if (matchData.success && matchData['data'].length > 0) {

             // var likeProfiles = _.map(likeProfileRes['data'], "liked_profile")


              // _.map(matchData['data'], (e: any) => {
              //   e['isLiked'] = likeProfiles.includes(e.user_id)
              // })
              this.matchUserList = matchData['data'];
              console.log(this.matchUserList);

            } else {
              this.matchUserList = []
            }
          }, (eror: any) => {
            this.loadingSkeltonLoader = false;
            this.matchUserList = []
          }
        )
      })
    //})
  }

  /** Scrolls the slider by about one visible width; scroll-snap lines it up on a card. */
  slide(dir: 1 | -1) {
    const el = this.railEl;
    if (!el) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    el.scrollBy({ left: dir * Math.max(el.clientWidth * 0.9, 1), behavior: reduce ? 'auto' : 'smooth' });
  }

  private updateNav() {
    const el = this.railEl;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    // scrollLeft is negative in right-to-left layouts; the 8px tolerance covers the
    // rail's padding / scroll-snap resting point at either end
    const pos = Math.abs(el.scrollLeft);
    const edge = 8;
    this.setNav(max > edge && pos > edge, max > edge && pos < max - edge);
  }

  private setNav(prev: boolean, next: boolean) {
    if (prev === this.canPrev && next === this.canNext) return;
    this.zone.run(() => { this.canPrev = prev; this.canNext = next; this.cdr.markForCheck(); });
  }

  ngOnDestroy(): void {
    this.railCleanup?.();
  }

  trackById(_i: number, p: any) {
    return p?.user_id || p?.auth_ID;
  }

  hight(data:number){
    let flore = data * 0.0328084
    let inc = (data * 0.0328084 % 1) * 12;
    return Math.floor(flore)+' ft '+ Math.ceil(inc)+' in'
  }

}
