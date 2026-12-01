import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  EventEmitter,
  Input,
  OnDestroy,
  Output,
} from '@angular/core';
import { DomSanitizer, SafeUrl } from '@angular/platform-browser';

let nextId = 0;

/** Human readable file size (1 decimal for MB). */
export function formatBytes(bytes: number): string {
  if (!bytes && bytes !== 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(/\.0$/, '')} MB`;
}

/**
 * Single-file picker with drag & drop, client-side checks, preview and upload progress.
 *
 * Purely presentational: it never uploads anything. The page decides what to do with the
 * file (fileChange), and passes `busy` / `progress` back while its own request runs.
 * Each page keeps its own rules (accept, maxBytes); this only enforces what it is given.
 * Client checks are a convenience — the server stays responsible for real validation.
 */
@Component({
  selector: 'pb-file-drop',
  templateUrl: './pb-file-drop.component.html',
  styleUrls: ['./pb-file-drop.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PbFileDropComponent implements OnDestroy {
  /** MIME types; `image/*` style wildcards allowed. */
  @Input() accept: string[] = ['image/*'];
  /** Shown to the user, e.g. "JPG, PNG or GIF". */
  @Input() acceptLabel = 'Image files';
  /** Files of this size or larger are rejected (null = no client limit). */
  @Input() maxBytes: number | null = null;
  @Input() label = 'Drag & drop your file here';
  @Input() icon = 'fa-solid fa-cloud-arrow-up';
  @Input() disabled = false;
  /** The parent's upload request is running. */
  @Input() busy = false;
  /** Measured upload percentage; null while busy = indeterminate bar (no fake numbers). */
  @Input() progress: number | null = null;
  /** Blur the preview until the user chooses to show it (identity documents). */
  @Input() sensitive = false;
  /** Required-field message shown by the parent (e.g. Upload clicked with no file). */
  @Input() externalError = '';

  @Output() fileChange = new EventEmitter<File | null>();

  readonly inputId = `pb-file-${++nextId}`;
  file: File | null = null;
  previewUrl: string | null = null;
  /** Same object URL, marked safe for <img> (it is created here from the user's own local file). */
  previewSafe: SafeUrl | null = null;
  isImage = false;
  error = '';
  dragging = false;
  revealed = false;
  readonly size = formatBytes;

  constructor(private cdr: ChangeDetectorRef, private sanitizer: DomSanitizer) {}

  get acceptAttr(): string {
    return this.accept.join(',');
  }

  get shownError(): string {
    return this.error || this.externalError;
  }

  get typeLabel(): string {
    const ext = this.file?.name.split('.').pop();
    return ext && ext !== this.file?.name ? ext.toUpperCase() : this.file?.type || 'File';
  }

  get locked(): boolean {
    return this.disabled || this.busy;
  }

  onInput(event: Event) {
    const input = event.target as HTMLInputElement;
    const f = input.files?.[0];
    input.value = ''; // picking the same file again must still fire (change)
    if (f) this.take(f);
  }

  onDragOver(event: DragEvent) {
    event.preventDefault();
    if (this.locked) return;
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
    this.dragging = true;
  }

  onDragLeave(event: DragEvent) {
    const next = event.relatedTarget as Node | null;
    if (next && (event.currentTarget as HTMLElement).contains(next)) return;
    this.dragging = false;
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    this.dragging = false;
    if (this.locked) return;
    const files = event.dataTransfer?.files;
    if (!files || !files.length) return;
    if (files.length > 1) {
      this.error = 'Please add one file at a time.';
      this.cdr.markForCheck();
      return;
    }
    this.take(files[0]);
  }

  /** Remove the selection (also used by the parent after a successful upload). */
  clear(emit = true) {
    this.revoke();
    this.file = null;
    this.isImage = false;
    this.error = '';
    this.revealed = false;
    this.cdr.markForCheck();
    if (emit) this.fileChange.emit(null);
  }

  ngOnDestroy() {
    this.revoke();
  }

  private take(f: File) {
    const err = this.validate(f);
    if (err) {
      this.error = err; // keep any previous valid selection
      this.cdr.markForCheck();
      return;
    }
    this.revoke();
    this.error = '';
    this.revealed = false;
    this.file = f;
    this.isImage = f.type.startsWith('image/');
    this.previewUrl = this.isImage ? URL.createObjectURL(f) : null;
    this.previewSafe = this.previewUrl ? this.sanitizer.bypassSecurityTrustUrl(this.previewUrl) : null;
    this.cdr.markForCheck();
    this.fileChange.emit(f);
  }

  private validate(f: File): string {
    if (!f.size) return 'This file is empty. Please choose another file.';
    const ok = this.accept.some((a) =>
      a.endsWith('/*') ? f.type.startsWith(a.slice(0, -1)) : f.type === a
    );
    if (!ok) return `"${f.name}" is not a supported format. Please choose a ${this.acceptLabel} file.`;
    if (this.maxBytes && f.size >= this.maxBytes) {
      return `This file is ${formatBytes(f.size)}. Please choose a file smaller than ${formatBytes(this.maxBytes)}.`;
    }
    return '';
  }

  private revoke() {
    if (this.previewUrl) URL.revokeObjectURL(this.previewUrl);
    this.previewUrl = null;
    this.previewSafe = null;
  }
}
