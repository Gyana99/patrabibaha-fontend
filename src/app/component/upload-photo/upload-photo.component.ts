import { Component, HostListener, Injector, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { Subscription } from 'rxjs';
import { take, map } from 'rxjs/operators';
import * as _ from 'lodash';
import Swal from 'sweetalert2';
import { ApiParameterScript } from 'src/app/script/api-parameter';
import { AppService } from 'src/app/services/app.service';
import { ImageCroperComponent } from 'src/app/shared/image-croper/image-croper.component';
import { PbFileDropComponent } from 'src/app/shared/pb-upload/pb-file-drop.component';

@Component({
  selector: 'app-upload-photo',
  templateUrl: './upload-photo.component.html',
  styleUrls: ['./upload-photo.component.scss'],
})
export class UploadPhotoComponent implements OnInit, OnDestroy {
  @ViewChild(PbFileDropComponent) drop?: PbFileDropComponent;

  public uploadedFile: any[] = [];
  /** user_info.user_profile_image — file name of the current profile picture. */
  profileimg: any;
  gender: string | null = null;

  loading = true;
  loadError = false;
  /** Row id while a set-as-profile / delete request runs (blocks double clicks). */
  workingId: any = null;
  viewer: any = null;

  private subs = new Subscription();

  constructor(
    private modalService: NgbModal,
    private app: AppService,
    private api: ApiParameterScript,
    private injector: Injector
  ) {}

  ngOnInit(): void {
    this.load();
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  load() {
    this.loadError = false;
    const fetchData = {
      projection: ['*'],
      whereConditions: { user_ID: this.app.authStatus.profile_id },
    };
    this.subs.add(
      this.api
        .fetchdata('user_profile_images', fetchData)
        .pipe(
          take(1),
          map((res: any) => {
            if (res.success && res['data'].length > 0) {
              _.map(res['data'], (i: any) => {
                i['file_name'] = i['user_profile_images'];
                i['user_profile_images'] = this.app.getFilePath() + i['user_profile_images'];
                i['user_feature_images'] = this.app.getFilePath() + i['user_feature_images'];
              });
            }
            return res;
          })
        )
        .subscribe({
          next: (res: any) => {
            this.uploadedFile = res.success && res['data'].length > 0 ? res['data'] : [];
            this.loading = false;
          },
          error: () => {
            this.loading = false;
            this.loadError = true;
          },
        })
    );

    const fetchProfile = {
      projection: ['user_profile_image', 'user_gender'],
      whereConditions: { user_id: this.app.authStatus.profile_id },
    };
    this.subs.add(
      this.api.fetchdata('user_info', fetchProfile).subscribe((res: any) => {
        if (res.success && res['data'].length > 0) {
          this.profileimg = res['data'][0].user_profile_image;
          this.gender = res['data'][0].user_gender || null;
        }
      })
    );
  }

  // ---------- derived (plain getters over stable arrays; no new arrays for *ngFor) ----------
  get profilePictureUrl(): string {
    return this.profileimg ? this.app.getFilePath() + this.profileimg : '';
  }
  get approvedCount(): number {
    return this.uploadedFile.filter((f) => f.user_profile_images_for_approval == 1).length;
  }
  get pendingCount(): number {
    return this.uploadedFile.length - this.approvedCount;
  }
  isPrimary(file: any): boolean {
    const name = String(file.file_name || '');
    return !!this.profileimg && (name === this.profileimg || name.endsWith('/' + this.profileimg));
  }
  trackById(_i: number, f: any) {
    return f.id;
  }

  /** A photo was picked in the drop zone: crop it (3:4) in the existing cropper, then upload. */
  onPhotoChosen(file: File | null) {
    if (!file) return;
    const modalRef = this.modalService.open(ImageCroperComponent, {
      size: 'xl',
      backdrop: 'static',
      scrollable: true,
      injector: this.injector,
    });
    modalRef.componentInstance.initialFile = file;
    modalRef.componentInstance.closeOnSuccess = true;
    modalRef.result.then(
      (result) => {
        this.drop?.clear(false);
        if (result === 'uploaded') this.load();
      },
      () => this.drop?.clear(false) // dismissed: nothing uploaded
    );
  }

  /** Kept for the old "Upload Photo" entry point (opens the cropper with its own picker). */
  loadUploadComponent() {
    const modalRef = this.modalService.open(ImageCroperComponent, { size: 'xl', backdrop: 'static', scrollable: true, injector: this.injector });
    modalRef.componentInstance.closeOnSuccess = true;
    modalRef.result.then((r) => r === 'uploaded' && this.load(), () => {});
  }

  setAsProfilePicture(file: any) {
    if (this.workingId) return;
    Swal.fire({
      title: 'Set as profile picture?',
      text: 'This photo will be shown on your profile and in search results.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Yes, use this photo',
      cancelButtonText: 'Cancel',
      reverseButtons: true,
    }).then((result) => {
      if (!result.isConfirmed) return;
      this.workingId = file.id;
      const updateData = {
        // same value the old page stored: the last path segment of the file name
        data: { user_profile_image: String(file.file_name).split('/').pop() },
        whereConditions: { user_id: this.app.authStatus.profile_id },
      };
      this.api.updatedata('user_info', updateData).subscribe({
        next: (res: any) => {
          this.workingId = null;
          if (res.success) {
            this.profileimg = String(file.file_name).split('/').pop();
            Swal.fire('Done', 'Your profile picture has been updated.', 'success');
          } else {
            Swal.fire('Error', res.message || 'Could not update your profile picture.', 'error');
          }
        },
        error: () => {
          this.workingId = null;
          Swal.fire('Error', 'Could not update your profile picture. Please try again.', 'error');
        },
      });
    });
  }

  deletePhoto(file: any) {
    if (this.workingId) return;
    Swal.fire({
      title: 'Delete this photo?',
      text: this.isPrimary(file)
        ? "This is your current profile picture. You won't be able to undo this."
        : "You won't be able to undo this.",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, delete it',
      cancelButtonText: 'Cancel',
      reverseButtons: true,
    }).then((result) => {
      if (!result.isConfirmed) return;
      this.workingId = file.id;
      this.api.deletedata('user_profile_images', { whereConditions: { id: file.id } }).subscribe({
        next: (res: any) => {
          this.workingId = null;
          if (res.success) {
            this.uploadedFile = this.uploadedFile.filter((f) => f.id !== file.id);
            Swal.fire('Deleted', 'Your photo has been deleted.', 'success');
          } else {
            Swal.fire('Error', res.message || 'Could not delete the photo.', 'error');
          }
        },
        error: () => {
          this.workingId = null;
          Swal.fire('Error', 'Could not delete the photo. Please try again.', 'error');
        },
      });
    });
  }

  openViewer(file: any) {
    this.viewer = file;
  }
  @HostListener('document:keydown.escape')
  closeViewer() {
    this.viewer = null;
  }
}
