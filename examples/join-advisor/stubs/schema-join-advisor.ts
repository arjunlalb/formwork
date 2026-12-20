import type { JoinAdvisor } from './join-advisor.types';

export declare class SchemaJoinAdvisor implements JoinAdvisor {
  getJoinableSources: JoinAdvisor['getJoinableSources'];
  suggestKeys: JoinAdvisor['suggestKeys'];
  validatePredicate: JoinAdvisor['validatePredicate'];
}
