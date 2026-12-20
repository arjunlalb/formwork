import type { JoinAdvisor } from './join-advisor.types';

export interface DashboardConfigJoinAdvisor {
  /** Host override. When unset the schema-based default is used. */
  joinAdvisor?: JoinAdvisor;
}

export declare function getJoinAdvisor(config: DashboardConfigJoinAdvisor): JoinAdvisor;
