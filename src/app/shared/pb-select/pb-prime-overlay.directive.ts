import { Directive, Optional, Self } from '@angular/core';
import { Dropdown } from 'primeng/dropdown';
import { MultiSelect } from 'primeng/multiselect';

/**
 * PrimeNG dropdown panels render inline by default, so cards/dialogs with
 * `overflow: hidden` clip them. Attaching them to <body> lets PrimeNG position the
 * panel against the viewport (it flips above the field when there is no room below).
 * Templates that set `appendTo` explicitly keep their own value.
 */
@Directive({
  // eslint-disable-next-line @angular-eslint/directive-selector
  selector: 'p-dropdown, p-multiSelect',
})
export class PbPrimeOverlayDirective {
  constructor(@Optional() @Self() dropdown: Dropdown, @Optional() @Self() multiSelect: MultiSelect) {
    const cmp: any = dropdown || multiSelect;
    if (cmp && !cmp.appendTo) cmp.appendTo = 'body';
  }
}
