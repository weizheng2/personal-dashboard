import { PersistenceService } from '@modules/settings/application/ports/persistence.service';

export class FakePersistence implements PersistenceService {
  isGranted = true;

  async keep(): Promise<boolean> {
    return this.isGranted;
  }
}
