import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AppearanceService } from '@application/appearance.service';
import { InMemoryStorageService } from '@infrastructure/in-memory-storage.service';
import { aDashboard } from '@testing/builders';
import { setupApplication } from '@testing/setup-application';
import { App } from './app';

describe('App', () => {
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
