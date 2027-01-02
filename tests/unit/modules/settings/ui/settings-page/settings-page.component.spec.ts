import { TestBed } from '@angular/core/testing';
import { DASHBOARD_VERSION } from '@modules/dashboard/domain/dashboard';
import { aDashboard } from '@tests/support/builders';
import { setupApplication } from '@tests/support/setup-application';
import { SettingsPage } from '@modules/settings/ui/settings-page/settings-page.component';

async function open() {
  const { store } = await setupApplication(aDashboard());
  const fixture = TestBed.createComponent(SettingsPage);
  await fixture.whenStable();
  const page = fixture.nativeElement as HTMLElement;
  const button = (text: string) =>
    [...page.querySelectorAll('button')].find((b) => b.textContent.trim() === text);
  const choose = async (content: string) => {
    const input = page.querySelector<HTMLInputElement>('input[type=file]');
    if (!input) throw new Error('The file input is missing');
    Object.defineProperty(input, 'files', {
      configurable: true,
      value: [{ text: () => Promise.resolve(content) }],
    });
    input.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
  };
  return { page, button, choose, fixture, store };
}

describe('SettingsPage', () => {
  it('should replace the data only after confirming an import', async () => {
    const { page, button, choose, fixture, store } = await open();
    await choose(JSON.stringify(aDashboard({ goals: [], theme: 'dark' })));
    expect(page.textContent).toContain('1 habit and 0 goals');
    expect(store.dashboard().goals).toHaveLength(1);
    button('Replace my data')?.click();
    await fixture.whenStable();
    expect(store.dashboard()).toEqual(aDashboard({ goals: [], theme: 'dark' }));
  });

  it('should change the accent', async () => {
    const { page, fixture, store } = await open();
    page.querySelector<HTMLInputElement>('input[value=rose]')?.click();
    await fixture.whenStable();
    expect(store.dashboard().accent).toBe('rose');
  });

  it('should explain why a file is rejected and change nothing', async () => {
    const { page, choose, store } = await open();
    await choose(JSON.stringify({ version: DASHBOARD_VERSION, theme: 'sepia' }));
    expect(page.querySelector('[role=alert]')?.textContent).toContain('theme should be one of');
    expect(store.dashboard()).toEqual(aDashboard());
  });
});
