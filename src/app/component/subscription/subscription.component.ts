import { Component, OnInit } from '@angular/core';
import { BlockUI, NgBlockUI } from 'ng-block-ui';
import { ApiService } from 'src/app/services/api.service';


@Component({
  selector: 'app-subscription',
  templateUrl: './subscription.component.html',
  styleUrls: ['./subscription.component.scss']
})
export class SubscriptionComponent implements OnInit {
  @BlockUI() blockUI: NgBlockUI;
  // **************************
  plan: any;

  constructor(
    private ApiService: ApiService
  ) { }

  ngOnInit(): void {
    this.getAllData();
  }

  getAllData() {
    this.blockUI.start("Please Wait...")
    this.ApiService.getAllData().subscribe((res: any) => {
     // 
      this.blockUI.stop()
      this.plan = res?.success && Array.isArray(res.message) ? res.message : [];
    }, () => {
      this.blockUI.stop()
      this.plan = [];
    })

  }

}
