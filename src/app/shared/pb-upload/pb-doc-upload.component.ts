import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  HostListener,
  Input,
  OnDestroy,
  OnInit,
  ViewChild,
} from '@angular/core';
import { HttpEventType } from '@angular/common/http';
import { Subscription } from 'rxjs';
import { ApiService } from 'src/app/services/api.service';
import { AppService } from 'src/app/services/app.service';
import { ApiParameterScript } from 'src/app/script/api-parameter';
import { environment } from 'src/environments/environment';
import { PbFileDropComponent } from './pb-file-drop.component';

export interface PbDocUploadConfig {
  /** Table holding the user's single record (ID_image, status). */
  table: 'use_id_upload' | 'use_horoscope_upload' | 'use_payment_slip_upload';
  endpoint: 'idProofUplode' | 'horoscopeUplode' | 'paymentSlipUplode';
  /** Storage folder the backend writes into. */
  folder: string;
  /** e.g. "ID proof" — used in sentences. */
  docLabel: string;
  title: string;
  lead: string;
  /** Font Awesome classes for the header drop icon. */
  icon: string;
  tips: string[];
  /** Blur previews until the owner chooses to show them. */
  sensitive?: boolean;
}

/** The backend's existing rules for these three endpoints (unchanged). */
const ACCEPT = ['image/jpeg', 'image/png', 'image/gif'];
const MAX_BYTES = 3 * 1024 * 1024;

type DocState = 'none' | 'pending' | 'verified';

/**
 * Shared page body for Upload Horoscope / ID Proof / Payment Slip.
 * Each page passes its own table, endpoint and copy; the request body and endpoints are
 * exactly what the old pages sent ({ data: <data URL>, user_Id }).
 */
@Component({
  selector: 'pb-doc-upload',
  templateUrl: './pb-doc-upload.component.html',
  styleUrls: ['./pb-doc-upload.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PbDocUploadComponent implements OnInit, OnDestroy {
  @Input() config!: PbDocUploadConfig;
  @ViewChild(PbFileDropComponent) drop?: PbFileDropComponent;

  readonly accept = ACCEPT;
  readonly maxBytes = MAX_BYTES;

  loading = true;
  loadError = false;
  current: { file: string; url: string; isImage: boolean; status: DocState } | null = null;

  selected: File | null = null;
  busy = false;
  progress: number | null = null;
  requiredError = '';
  uploadError = '';
  successMsg = '';
  revealed = false;
  viewerOpen = false;

  private subs = new Subscription();

  constructor(
    private api: ApiService,
    private app: AppService,
    private apiParams: ApiParameterScript,
    private cdr: ChangeDetectorRef
  ) {}

  get state(): DocState {
    return this.current?.status || 'none';
  }

  ngOnInit(): void {
    this.load();
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  load() {
    this.loading = true;
    this.loadError = false;
    this.cdr.markForCheck();
    const req = {
      projection: ['ID_image', 'status'],
      whereConditions: { user_ID: this.app.authStatus.profile_id },
    };
    this.subs.add(
      this.apiParams.fetchdata(this.config.table, req).subscribe({
        next: (res: any) => {
          const row = res?.success && res.data?.length ? res.data[0] : null;
          this.current = row?.ID_image
            ? {
                file: row.ID_image,
                url: environment.filePath + this.config.folder + '/' + row.ID_image,
                isImage: /\.(jpe?g|png|gif|webp)$/i.test(row.ID_image),
                status: Number(row.status) === 1 ? 'verified' : 'pending',
              }
            : null;
          this.loading = false;
          this.cdr.markForCheck();
        },
        error: () => {
          this.loading = false;
          this.loadError = true;
          this.cdr.markForCheck();
        },
      })
    );
  }

  onFile(f: File | null) {
    this.selected = f;
    this.requiredError = '';
    this.uploadError = '';
    if (f) this.successMsg = '';
  }

  upload() {
    if (this.busy) return; // no double submits
    if (!this.selected) {
      this.requiredError = `Please choose your ${this.config.docLabel} file first.`;
      this.cdr.markForCheck();
      return;
    }
    const file = this.selected;
    this.busy = true;
    this.progress = null;
    this.uploadError = '';
    this.successMsg = '';
    this.cdr.markForCheck();

    const reader = new FileReader();
    reader.onerror = () => this.fail('We could not read this file. Please choose it again.');
    reader.onload = () => {
      const param = { data: reader.result, user_Id: this.app.authStatus.profile_id };
      this.subs.add(
        this.api.documentUploadWithProgress(this.config.endpoint, param).subscribe({
          next: (ev: any) => {
            if (ev.type === HttpEventType.UploadProgress && ev.total) {
              this.progress = Math.round((100 * ev.loaded) / ev.total);
              this.cdr.markForCheck();
            } else if (ev.type === HttpEventType.Response) {
              const body: any = ev.body;
              if (body?.success) {
                this.busy = false;
                this.progress = null;
                this.selected = null;
                this.drop?.clear(false);
                this.successMsg = this.current
                  ? `Your new ${this.config.docLabel} was uploaded and is waiting for verification.`
                  : `Your ${this.config.docLabel} was uploaded and is waiting for verification.`;
                this.revealed = false;
                this.load();
              } else {
                this.fail(body?.message || 'The upload was not accepted. Please try again.');
              }
            }
          },
          error: (err: any) =>
            this.fail(
              err?.error?.message ||
                'We could not upload your file. Please check your connection and try again.'
            ),
        })
      );
    };
    reader.readAsDataURL(file);
  }

  /** Keeps the selected file so the user can simply retry. */
  private fail(msg: string) {
    this.busy = false;
    this.progress = null;
    this.uploadError = msg;
    this.cdr.markForCheck();
  }

  openViewer() {
    if (this.current?.isImage) this.viewerOpen = true;
  }

  @HostListener('document:keydown.escape')
  closeViewer() {
    if (this.viewerOpen) {
      this.viewerOpen = false;
      this.cdr.markForCheck();
    }
  }
}
