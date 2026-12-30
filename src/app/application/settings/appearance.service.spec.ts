import { TestBed } from '@angular/core/testing';
import { aDashboard } from '@testing/builders';
import { setupApplication } from '@testing/setup-application';
import { AppearanceService } from './appearance.service';

describe('AppearanceService', () => {
  it('should save the chosen theme and accent', async () => {
    const { storage } = await setupApplication(aDashboard());
    const service = TestBed.inject(AppearanceService);
    await service.chooseTheme('dark');
    await service.chooseAccent('sea');
    expect(service.theme()).toBe('dark');
    expect(await storage.load()).toMatchObject({ theme: 'dark', accent: 'sea' });
  });
});
