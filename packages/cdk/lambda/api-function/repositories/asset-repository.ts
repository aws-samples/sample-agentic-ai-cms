import { NestedBaseRepository } from './nested-base-repository';
import { Asset } from '@agentic-ai-cms/types';

export class AssetRepository extends NestedBaseRepository<Asset> {
  constructor() {
    super('asset');
  }
}
