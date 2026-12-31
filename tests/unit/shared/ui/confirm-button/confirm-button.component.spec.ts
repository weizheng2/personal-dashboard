import { TestBed } from '@angular/core/testing';
import { ConfirmButton } from '@shared/ui/confirm-button/confirm-button.component';

describe('ConfirmButton', () => {
  it('should confirm with one click, but not with the rest of a double click', async () => {
    const fixture = TestBed.createComponent(ConfirmButton);
    fixture.componentRef.setInput('label', 'Delete');
    fixture.componentRef.setInput('question', 'Delete it?');
    fixture.componentRef.setInput('confirmLabel', 'Delete it');
    let confirmed = 0;
    fixture.componentInstance.confirmed.subscribe(() => (confirmed += 1));
    const click = async (selector: string, detail: number) => {
      const event = new MouseEvent('click', { detail });
      (fixture.nativeElement as HTMLElement).querySelector(selector)?.dispatchEvent(event);
      await fixture.whenStable();
    };
    await fixture.whenStable();
    await click('button', 1);
    await click('.danger', 2);
    expect(confirmed).toBe(0);
    await click('.danger', 1);
    expect(confirmed).toBe(1);
  });
});
