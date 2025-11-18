import { NestedBaseRepository } from './nested-base-repository';
import { FactCheckReport } from '@agentic-ai-cms/types';

export class FactCheckRepository extends NestedBaseRepository<FactCheckReport> {
  constructor() {
    super('fact-check');
  }
}
