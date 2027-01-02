import { InjectionToken } from '@angular/core';

/** Whether the browser may delete the data by itself. */
export interface PersistenceService {
  /** Asks the browser to keep the data. Resolves to whether it will. */
  keep(): Promise<boolean>;
}

export const PERSISTENCE_SERVICE = new InjectionToken<PersistenceService>('PersistenceService');
