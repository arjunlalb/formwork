import type { Formwork } from './schema/manifest';

export interface PlannedTest {
  /** Stable id of the thing the test traces to (scenario id, edge id, invariant id, ...). */
  id: string;
  source: 'scenario' | 'forbidden-edge' | 'allowed-edge' | 'invariant' | 'transition' | 'migration';
  /** Suggested test name; scenario tests lead with the scenario id. */
  name: string;
  level: 'unit' | 'integration' | 'contract' | 'architecture' | 'review';
  priority: 'high' | 'normal' | 'low';
  /** Where the code under test lives (component location or stub symbol), when known. */
  target?: string;
  given?: string;
  when?: string;
  then?: string;
}

export interface TestPlan {
  manifest: string;
  tests: PlannedTest[];
}

/**
 * Derives the test plan from an approved or in-review manifest. Pure: same input, same plan.
 * Scenarios are the primary source; edges, invariants, transitions and migrations add the structural tests.
 */
export function deriveTestPlan(m: Formwork): TestPlan {
  const tests: PlannedTest[] = [];
  const loc = new Map(m.components.map((c) => [c.id, c.location]));

  for (const c of m.contracts) {
    for (const s of c.scenarios) {
      tests.push({
        id: s.id,
        source: 'scenario',
        name: `${s.id}: ${s.name}`,
        level: s.level,
        priority: s.priority ?? (s.kind === 'error' || s.kind === 'regression' ? 'high' : 'normal'),
        target: `${c.stub.file}#${c.stub.symbol}`,
        given: s.given,
        when: s.when,
        then: s.then,
      });
    }
  }

  m.edges.forEach((e, i) => {
    const id = e.id ?? `edge-${i + 1}`;
    const forbidden = e.rule === 'forbidden';
    tests.push({
      id,
      source: forbidden ? 'forbidden-edge' : 'allowed-edge',
      name: forbidden ? `${id}: ${e.from} must not ${e.kind} ${e.to}` : `${id}: ${e.from} ${e.kind} ${e.to}`,
      level: forbidden ? 'architecture' : 'integration',
      priority: forbidden ? 'high' : 'normal',
      target: loc.get(e.from),
      then: e.note,
    });
  });

  for (const inv of m.invariants) {
    tests.push({
      id: inv.id,
      source: 'invariant',
      name: `${inv.id}: ${inv.statement}`,
      level: inv.enforcement === 'review' ? 'review' : inv.enforcement === 'test' ? 'unit' : 'architecture',
      priority: 'high',
      then: inv.target ? `${inv.statement} (target: ${inv.target})` : inv.statement,
    });
  }

  for (const sm of m.stateMachines) {
    sm.transitions.forEach((t, i) => {
      const id = t.scenario ?? `${sm.id}-T${i + 1}`;
      tests.push({
        id,
        source: 'transition',
        name: `${sm.id}: ${t.from} -> ${t.to} on ${t.trigger}`,
        level: 'unit',
        priority: 'normal',
        target: loc.get(sm.component),
        given: `state ${t.from}`,
        when: t.trigger,
        then: `state ${t.to}${t.guard ? ` (guard: ${t.guard})` : ''}`,
      });
    });
  }

  m.migrations.forEach((mg, i) => {
    tests.push({
      id: mg.id ?? mg.scenario ?? `migration-${i + 1}`,
      source: 'migration',
      name: `compatibility: ${mg.description}`,
      level: 'contract',
      priority: 'high',
      then: `Consumers affected: ${mg.affectedConsumers.join(', ')}`,
    });
  });

  return { manifest: m.id, tests };
}

export function testPlanMarkdown(plan: TestPlan): string {
  const lines = [`# Test plan: ${plan.manifest}`, '', `${plan.tests.length} tests derived from the manifest.`, ''];
  for (const t of plan.tests) {
    lines.push(`- [ ] **${t.name}** (${t.source}, ${t.level}, ${t.priority})`);
    if (t.target) lines.push(`  - target: \`${t.target}\``);
    if (t.given) lines.push(`  - given: ${t.given}`);
    if (t.when) lines.push(`  - when: ${t.when}`);
    if (t.then) lines.push(`  - then: ${t.then}`);
  }
  return lines.join('\n') + '\n';
}
