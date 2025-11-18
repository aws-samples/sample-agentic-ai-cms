import { BaseRepository } from './base-repository';
import { AssetGroup } from '@agentic-ai-cms/types';

export class AssetGroupRepository extends BaseRepository<AssetGroup> {
  constructor() {
    super('asset-group');
  }
}
