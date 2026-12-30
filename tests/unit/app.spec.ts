import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AppearanceService } from '@modules/settings/application/appearance.service';
import { InMemoryStorageService } from '@modules/dashboard/infrastructure/in-memory-storage.service';
import { aDashboard } from '@tests/support/builders';
import { setupApplication } from '@tests/support/setup-application';
import { App } from '../../src/app/app';

describe('App', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', () => ({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
  });

  afterEach(() => vi.unstubAllGlobals());

  it('should show the year in figures and switch away from the look of the device', async () => {
    const { store } = await setupApplication(aDashboard({ accent: 'sea' }), undefined, [
      provideRouter([]),
    ]);
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    expect([...element.querySelectorAll('dd')].map((dd) => dd.textContent)).toEqual([
      '0',
      '0',
      '1',
    ]);
    expect(document.documentElement.dataset['accent']).toBe('sea');

    const toggle = element.querySelector<HTMLButtonElement>('[role=switch]');
    expect(toggle?.getAttribute('aria-checked')).toBe('true');
    toggle?.click();
    await fixture.whenStable();
    expect(store.dashboard().theme).toBe('light');
    expect(toggle?.getAttribute('aria-checked')).toBe('false');
  });

  it('should apply the chosen theme to the page', async () => {
    await setupApplication(aDashboard({ theme: 'dark' }), undefined, [provideRouter([])]);
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    expect(document.documentElement.dataset['theme']).toBe('dark');

    await TestBed.inject(AppearanceService).chooseTheme('light');
    await fixture.whenStable();
    expect(document.documentElement.dataset['theme']).toBe('light');
  });

  it('should say when the stored data is unreadable', async () => {
    const storage = new InMemoryStorageService();
    vi.spyOn(storage, 'load').mockRejectedValue(new Error('unreadable'));
    await setupApplication(null, storage, [provideRouter([])]);
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('[role=alert]')?.textContent).toContain("can't be read");
  });
});
