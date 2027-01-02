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

  it('should apply the colour and switch away from the look of the device', async () => {
    const { store } = await setupApplication(aDashboard({ accent: 'sea' }), undefined, [
      provideRouter([]),
    ]);
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    expect(document.documentElement.dataset['accent']).toBe('sea');

    const toggle = element.querySelector<HTMLButtonElement>('[role=switch]');
    expect(toggle?.getAttribute('aria-checked')).toBe('true');
    toggle?.click();
    await fixture.whenStable();
    expect(store.dashboard().theme).toBe('light');
    expect(toggle?.getAttribute('aria-checked')).toBe('false');
  });

  it('should change the colour from the bar, and close the list with Escape', async () => {
    const { store } = await setupApplication(aDashboard(), undefined, [provideRouter([])]);
    const fixture = TestBed.createComponent(App);
    const element = fixture.nativeElement as HTMLElement;
    document.body.append(element);
    await fixture.whenStable();
    const button = element.querySelector<HTMLButtonElement>('[aria-label=Colour]');
    button?.click();
    await fixture.whenStable();
    element.querySelector<HTMLInputElement>('input[value=forest]')?.click();
    await fixture.whenStable();
    expect(store.dashboard().accent).toBe('forest');
    expect(document.documentElement.dataset['accent']).toBe('forest');

    const chosen = element.querySelector('input[value=forest]');
    chosen?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await fixture.whenStable();
    expect(element.querySelector('app-accent-picker')).toBeNull();
    expect(document.activeElement).toBe(button);
    element.remove();
  });

  it('should have the look and Settings behind one button of the bar', async () => {
    const { store } = await setupApplication(aDashboard({ theme: 'dark' }), undefined, [
      provideRouter([{ path: 'settings', children: [] }]),
    ]);
    const fixture = TestBed.createComponent(App);
    const menu = (fixture.nativeElement as HTMLElement).querySelector('app-phone-menu');
    await fixture.whenStable();
    menu?.querySelector('button')?.click();
    await fixture.whenStable();
    menu?.querySelector<HTMLButtonElement>('[role=switch]')?.click();
    menu?.querySelector<HTMLInputElement>('input[value=sea]')?.click();
    await fixture.whenStable();
    expect(store.dashboard()).toMatchObject({ theme: 'light', accent: 'sea' });
    menu?.querySelector<HTMLAnchorElement>('a[href="/settings"]')?.click();
    await fixture.whenStable();
    expect(menu?.querySelector('.card')).toBeNull();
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

  it('should know whether the page is scrolled', async () => {
    await setupApplication(aDashboard(), undefined, [provideRouter([])]);
    const fixture = TestBed.createComponent(App);
    const scrollTo = async (y: number) => {
      vi.stubGlobal('scrollY', y);
      window.dispatchEvent(new Event('scroll'));
      await fixture.whenStable();
    };
    const { classList } = fixture.nativeElement as HTMLElement;
    await scrollTo(40);
    expect(classList.contains('scrolled')).toBe(true);
    await scrollTo(0);
    expect(classList.contains('scrolled')).toBe(false);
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
