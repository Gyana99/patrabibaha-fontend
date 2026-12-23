import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { of, throwError } from 'rxjs';
import { MemberRequestsService } from 'src/app/services/member-requests.service';
import { CentralSharingComponent } from './central-sharing.component';

describe('CentralSharingComponent', () => {
  const api = () => jasmine.createSpyObj('MemberRequestsService', ['centralSharing']);

  it('shows the stored choice and saves only a change', () => {
    const s = api();
    s.centralSharing.and.returnValue(of({ success: true, available: true, profile: false, documents: false }));
    const c = new CentralSharingComponent(s);
    c.ngOnInit();
    expect(c.state).toBe('form');
    c.save();
    expect(s.centralSharing).toHaveBeenCalledTimes(1);
    c.profile = true;
    s.centralSharing.and.returnValue(of({ success: true, available: true, profile: true, documents: false }));
    c.save();
    expect(s.centralSharing).toHaveBeenCalledWith({ profile: true, documents: false });
    expect(c.changed).toBeFalse();
  });

  it('never shares documents without the profile, and reports errors', () => {
    const s = api();
    s.centralSharing.and.returnValue(of({ success: true, available: true, profile: true, documents: true }));
    const c = new CentralSharingComponent(s);
    c.ngOnInit();
    c.profile = false;
    s.centralSharing.and.returnValue(throwError(() => new Error('x')));
    c.save();
    expect(s.centralSharing).toHaveBeenCalledWith({ profile: false, documents: false });
    expect(c.error).toContain('could not be saved');
  });

  it('asks about documents only where they are really sent', () => {
    const s = api();
    s.centralSharing.and.returnValue(of({ success: true, available: true, documentsAvailable: false, profile: true, documents: false }));
    TestBed.configureTestingModule({ imports: [FormsModule], declarations: [CentralSharingComponent], providers: [{ provide: MemberRequestsService, useValue: s }], schemas: [NO_ERRORS_SCHEMA] });
    const fixture = TestBed.createComponent(CentralSharingComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#cs-profile')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('#cs-documents')).toBeNull();
  });

  it('renders both choices; documents need the profile', async () => {
    const s = api();
    s.centralSharing.and.returnValue(of({ success: true, available: true, documentsAvailable: true, profile: false, documents: false }));
    TestBed.configureTestingModule({ imports: [FormsModule], declarations: [CentralSharingComponent], providers: [{ provide: MemberRequestsService, useValue: s }], schemas: [NO_ERRORS_SCHEMA] });
    const fixture = TestBed.createComponent(CentralSharingComponent);
    const page: HTMLElement = fixture.nativeElement;
    const settle = async () => {
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
    };
    await settle();
    const profile = page.querySelector<HTMLInputElement>('#cs-profile')!;
    const documents = page.querySelector<HTMLInputElement>('#cs-documents')!;
    const save = page.querySelector<HTMLButtonElement>('button[type=submit]')!;
    expect([profile.checked, documents.disabled, save.disabled]).toEqual([false, true, true]);
    profile.click();
    await settle();
    expect([documents.disabled, save.disabled]).toEqual([false, false]);
    documents.click();
    await settle();
    s.centralSharing.and.returnValue(of({ success: true, available: true, documentsAvailable: true, profile: true, documents: true }));
    save.click();
    await settle();
    expect(s.centralSharing).toHaveBeenCalledWith({ profile: true, documents: true });
    expect(page.textContent).not.toMatch(/profile ID on|synchron/i);
    expect(page.querySelector('[role=status]')!.textContent).toContain('Saved');
  });
});
