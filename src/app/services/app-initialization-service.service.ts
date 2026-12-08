import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { AppService } from './app.service';
import { BlockUI, NgBlockUI } from 'ng-block-ui';
import { ApiService } from './api.service';
import { pbLogger } from './logger';

@Injectable({
  providedIn: 'root',
})
export class AppInitializationServiceService {
  @BlockUI() blockUI: NgBlockUI;
  constructor(private http: HttpClient, private app: AppService,private api:ApiService) {}

  getAppConfiguration() {
    this.blockUI.start('Please Wait This App Is Getting Ready For You...');
    const simpleObservable = new Observable((observer) => {
      this.api.dynamicGetApi('setting',{cacheEnable:true,cacheTTL:10 * 60 *60* 1000}).subscribe(
      // this.http.get(this.app.getApipath() + 'setting').subscribe(
        (config: any) => {
          this.blockUI.stop();
          localStorage.setItem('AppConfig', JSON.stringify(config));
          observer.complete();
        },
        (e: any) => {
          // Settings are not essential to start: stop the overlay and start the app anyway (the last
          // cached AppConfig, if any, stays in localStorage; every reader already handles it missing).
          // Erroring here used to abort bootstrap and leave a blank page with the loader spinning.
          this.blockUI.stop();
          pbLogger.error('App settings could not be loaded', e);
          observer.complete();
        }
      );
    });
    return simpleObservable;
  }
}
