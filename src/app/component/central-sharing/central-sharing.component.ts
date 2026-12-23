import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription } from 'rxjs';
import { CentralSharing, MemberRequestsService } from 'src/app/services/member-requests.service';

/**
 * /v1/central-sharing — the member's own decision to appear on ChoiceMarriage too, and to share the
 * verified documents. Only the decision goes to this website's API; its server talks to ChoiceMarriage.
 */
@Component({
  selector: 'app-central-sharing',
  templateUrl: './central-sharing.component.html',
  styleUrls: ['./central-sharing.component.scss'],
})
export class CentralSharingComponent implements OnInit, OnDestroy {
  state: 'loading' | 'form' | 'unavailable' | 'error' = 'loading';
  saved: CentralSharing | null = null;
  profile = false;
  documents = false;
  busy = false;
  message = '';
  error = '';
  private sub?: Subscription;

  constructor(private requests: MemberRequestsService) {}

  ngOnInit(): void {
    this.load();
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  load(): void {
    this.state = 'loading';
    this.sub?.unsubscribe();
    this.sub = this.requests.centralSharing().subscribe({
      next: (res) => this.show(res),
      error: () => (this.state = 'error'),
    });
  }

  get changed(): boolean {
    return !!this.saved && (this.profile !== !!this.saved.profile || (this.profile && this.documents !== !!this.saved.documents));
  }

  save(): void {
    if (this.busy || !this.changed) return;
    this.busy = true;
    this.message = this.error = '';
    this.sub?.unsubscribe();
    this.sub = this.requests.centralSharing({ profile: this.profile, documents: this.profile && this.documents }).subscribe({
      next: (res) => {
        this.busy = false;
        if (!res?.success) {
          this.error = res?.message || 'Your choice could not be saved. Please try again.';
          return;
        }
        this.show(res);
        this.message = res.profile ? 'Saved. Your profile will appear on ChoiceMarriage once it is approved.' : 'Saved. Your profile will be hidden on ChoiceMarriage.';
      },
      error: () => {
        this.busy = false;
        this.error = 'Your choice could not be saved. Please try again.';
      },
    });
  }

  private show(res: CentralSharing): void {
    if (!res?.success) {
      this.state = 'error';
      return;
    }
    this.saved = res;
    this.profile = !!res.profile;
    this.documents = !!res.documents;
    this.state = res.available ? 'form' : 'unavailable';
  }
}
