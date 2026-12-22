import { REVIEW_SIZE_WARN } from '../../validate';
import type { Ctx } from '../context';
import { esc } from '../util';

/** Approval state: approved-and-unchanged, changed-since-approval, or not approved. */
export function approvalBanner({ m, locked, digestOk, digestNow }: Ctx): string {
  if (!m.approval) {
    return `<div class="banner ${locked ? 'bad' : 'warn'}"><b>Not approved.</b> Status is <code>${esc(m.status)}</code>${locked ? ' but no approval record exists.' : '; implementation must wait for explicit approval.'}</div>`;
  }
  return `<div class="banner ${digestOk ? 'ok' : 'bad'}"><b>${digestOk ? 'Approved, unchanged since approval.' : 'Spec changed after approval.'}</b>
        By ${esc(m.approval.by)} · ${esc(m.approval.at)} · digest <code>${esc(m.approval.digest.slice(0, 12))}…</code>${digestOk ? '' : ` (current <code>${esc(digestNow.slice(0, 12))}…</code>). Re-review and re-approve.`}</div>`;
}

/** "3 components · 2 edges · ..." for every non-empty part counted in the review size. */
function sizeBreakdown({ m, scenarioCount }: Ctx): string {
  const parts: Array<[string, number]> = [
    ['component', m.components.length],
    ['edge', m.edges.length],
    ['contract', m.contracts.length],
    ['scenario', scenarioCount],
    ['state machine', m.stateMachines.length],
    ['invariant', m.invariants.length],
    ['decision', m.decisions.length],
    ['assumption', m.assumptions.length],
    ['risk', m.risks.length],
    ['migration', m.migrations.length],
    ['open question', m.openQuestions.length],
  ];
  return parts
    .filter(([, n]) => n > 0)
    .map(([k, n]) => `${n} ${k}${n === 1 ? '' : 's'}`)
    .join(' · ');
}

export function sizeBanner(ctx: Ctx): string {
  const { size } = ctx;
  const note =
    size > REVIEW_SIZE_WARN
      ? ' — over the limit, consider splitting this change'
      : size === REVIEW_SIZE_WARN
        ? ' — at the limit, no headroom'
        : '';
  return `<div class="banner ${size >= REVIEW_SIZE_WARN ? 'warn' : 'ok'}"><b>Review size ${size}</b> of ${REVIEW_SIZE_WARN}${note}<div class="meta" style="margin-top:2px">${sizeBreakdown(ctx)}</div></div>`;
}

export function warnBanner({ warnings }: Ctx): string {
  return warnings.length
    ? `<div class="banner warn"><b>Validator warnings</b><ul class="tight">${warnings.map((w) => `<li><code>${esc(w.path)}</code> ${esc(w.message)}</li>`).join('')}</ul></div>`
    : '';
}
