import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AuthService } from 'src/app/auth/auth.service';
import { ApiParameterScript } from 'src/app/script/api-parameter';
import { environment } from 'src/environments/environment';

@Component({
  selector: 'app-success-story',
  templateUrl: './success-story.component.html',
  styleUrls: ['./success-story.component.scss'],
})
export class SuccessStoryComponent implements OnInit {
  maritalstatus: any[] = [];
  show: boolean = true;
  url: any = environment.filePath + 'successstory/';
  constructor(
    private auth: AuthService,
    private ApiParameter: ApiParameterScript,
    private activatedroute: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.activatedroute.params.subscribe((ress: any) => {
      console.log(ress);

      if (ress.id !== undefined) {
        if (ress.id !== '') {
          // console.log('The id parameter has a value:', ress.id);
          this.getAllData(ress.id);
        } else {
          this.getAllData('');
        }
      } else {
        this.getAllData('');
      }
    });
  }
  loading = true;
  isDetail = false;

  getAllData(data: any) {
    this.loading = true;
    this.isDetail = data !== '' && data !== undefined;
    this.ApiParameter.unsecuredFatchquary('success_story_by_user', {
      projection: ['*'],
      whereConditions: { status: 1 },
    }).subscribe({
      next: (res: any) => {
        const all = res?.success && Array.isArray(res['data']) ? res['data'] : [];
        this.maritalstatus = this.isDetail ? all.filter((ele: any) => ele.id == data) : all;
        this.loading = false;
      },
      error: () => {
        this.maritalstatus = [];
        this.loading = false;
      },
    });
  }
}
