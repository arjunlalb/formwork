export interface FieldSnapshot {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'timestamp';
}

export interface SourceSnapshot {
  id: string;
  fields: FieldSnapshot[];
}

export interface JoinableRequest {
  selected: SourceSnapshot[];
  candidates: SourceSnapshot[];
  search?: string;
}

export interface JoinKeyPair {
  left: string;
  right: string;
  match: 'exact' | 'similar-name' | 'type-only';
}

export interface JoinPredicateDraft {
  left?: { source: string; field: string };
  right?: { source: string; field: string };
}

export interface PredicateValidation {
  valid: boolean;
  errors: Array<{ code: 'missing-side' | 'unknown-field' | 'type-mismatch'; message: string }>;
}

export interface JoinAdvisor {
  /** Candidates joinable with every selected source. Never rejects for business-invalid input. */
  getJoinableSources(req: JoinableRequest, signal?: AbortSignal): Promise<SourceSnapshot[]>;
  /** Ranked key pairs between two sources, best first. */
  suggestKeys(left: SourceSnapshot, right: SourceSnapshot, signal?: AbortSignal): Promise<JoinKeyPair[]>;
  validatePredicate(draft: JoinPredicateDraft, sources: SourceSnapshot[], signal?: AbortSignal): Promise<PredicateValidation>;
}
