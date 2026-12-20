import type { JoinAdvisor, JoinKeyPair } from './join-advisor.types';

export interface FakeJoinAdvisorOptions {
  mode: 'permit-all' | 'deny-all';
  keys?: JoinKeyPair[];
}

export declare function createFakeJoinAdvisor(opts: FakeJoinAdvisorOptions): JoinAdvisor;
