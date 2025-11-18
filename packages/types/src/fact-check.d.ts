export interface BaseEntity {
  id: string;
  createdAt: string;
  updatedAt: string;
}

export interface Fact {
  id: string;
  claim: string;
  category:
    | 'date'
    | 'statistic'
    | 'quote'
    | 'event'
    | 'person'
    | 'location'
    | 'other';
  confidence: number;
  extractedFrom: string;
  verified?: boolean;
}

export interface FactCheckResult {
  factId: string;
  verified: boolean;
  confidence: number;
  explanation: string;
  recommendation: 'accept' | 'reject' | 'verify';
  sources: Array<{
    type: 'search' | 'asset';
    source: string;
    snippet?: string;
    url?: string;
    relevance?: number;
  }>;
}

export interface FactCheckReport extends BaseEntity {
  content: string;
  assetGroupId?: string;
  facts: Fact[];
  results: FactCheckResult[];
  overallAccuracy: number;
  summary: string;
  modelId?: string;
  searchEnabled?: boolean;
}
