import { BaseRepository } from './base-repository';
import { StyleSetting } from '@agentic-ai-cms/types';

export class StyleRepository extends BaseRepository<StyleSetting> {
  constructor() {
    super('style');
  }
}
