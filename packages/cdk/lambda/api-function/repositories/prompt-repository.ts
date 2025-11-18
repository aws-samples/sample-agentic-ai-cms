import { BaseRepository } from './base-repository';
import { PromptSetting } from '@agentic-ai-cms/types';

export class PromptRepository extends BaseRepository<PromptSetting> {
  constructor() {
    super('prompt');
  }
}
