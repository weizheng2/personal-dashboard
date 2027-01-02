import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { LeaveDialog } from '@shared/ui/leave-dialog/leave-dialog.component';
import { unsavedGuard } from '@shared/ui/unsaved/unsaved.guard';
import { Unsaved } from '@shared/ui/unsaved/unsaved.directive';

@Component({
  selector: 'app-form-page',
  imports: [LeaveDialog, Unsaved],
  template: '<form appUnsaved><input /></form><app-leave-dialog />',
})
class FormPage {}

@Component({ selector: 'app-other-page', template: '' })
class OtherPage {}

async function open() {
  // The DOM of the tests has no modal dialogs.
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    this.open = false;
  };
  TestBed.configureTestingModule({
    providers: [
      provideRouter([
        { path: 'form/:kind', component: FormPage, canDeactivate: [unsavedGuard] },
        { path: 'other', component: OtherPage },
      ]),
    ],
  });
  const harness = await RouterTestingHarness.create('/form/week');
  const router = TestBed.inject(Router);
  const page = harness.routeNativeElement as HTMLElement;
  const write = () =>
    page.querySelector('input')?.dispatchEvent(new Event('input', { bubbles: true }));
  const leave = async (answer: string) => {
    const leaving = router.navigateByUrl('/other');
    // The page isn't stable until the question has its answer.
    await vi.waitFor(() => expect(page.querySelector('dialog')?.open).toBe(true));
    page.querySelector<HTMLButtonElement>(answer)?.click();
    await leaving;
    await harness.fixture.whenStable();
  };
  return { page, router, write, leave };
}

describe('Unsaved', () => {
  it('should leave without a question when nothing was written', async () => {
    const { router } = await open();
    await router.navigateByUrl('/other');
    expect(router.url).toBe('/other');
  });

  it('should ask before what was written is lost, as often as needed', async () => {
    const { page, router, write, leave } = await open();
    write();
    await leave('.primary');
    expect(router.url).toBe('/form/week');
    expect(page.querySelector('dialog')?.open).toBe(false);
    await leave('.danger');
    expect(router.url).toBe('/other');
    await router.navigateByUrl('/form/week');
    await router.navigateByUrl('/other');
    expect(router.url).toBe('/other');
  });

  it('should not ask on the same page, and let the browser ask when the tab closes', async () => {
    const { router, write } = await open();
    const close = () => {
      const event = new Event('beforeunload', { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect(close()).toBe(false);
    write();
    await router.navigateByUrl('/form/month');
    expect(router.url).toBe('/form/month');
    expect(close()).toBe(true);
  });
});
