import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { PbSearchPageComponent } from './pb-search-page.component';
import { PbMultiCheckComponent } from './pb-multi-check.component';
import { PbMatchSearchFormComponent } from './pb-match-search-form.component';
import { PbSelectModule } from '../pb-select/pb-select.module';

/** Search pages: <pb-search-page> frame + tabs, <pb-match-search-form> (Quick/Advanced), <pb-multi-check>. */
@NgModule({
  declarations: [PbSearchPageComponent, PbMultiCheckComponent, PbMatchSearchFormComponent],
  imports: [CommonModule, FormsModule, RouterModule, PbSelectModule],
  exports: [PbSearchPageComponent, PbMultiCheckComponent, PbMatchSearchFormComponent],
})
export class PbSearchModule {}
