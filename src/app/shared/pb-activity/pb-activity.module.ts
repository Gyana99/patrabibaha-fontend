import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ImgFallbackModule } from '../img-fallback/img-fallback.module';
import { PbMemberCardComponent } from './pb-member-card.component';
import { PbActivityPageComponent } from './pb-activity-page.component';

/** Activity / interaction list building blocks: <pb-activity-page> frame and <pb-member-card>. */
@NgModule({
  declarations: [PbMemberCardComponent, PbActivityPageComponent],
  imports: [CommonModule, RouterModule, ImgFallbackModule],
  exports: [PbMemberCardComponent, PbActivityPageComponent],
})
export class PbActivityModule {}
