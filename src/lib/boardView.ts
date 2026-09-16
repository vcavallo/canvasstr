/**
 * How a viewer arranges a campaign board: which rows to hide and what order to show them in.
 * Pure; the page owns persistence. Filters never touch the ledger's numbering, so `#12`
 * still means the twelfth arrival after hiding rows.
 */
import type { LedgerRow } from './ledger';
import type { Score } from './pov';
import type { Tally } from './votes';

export type BoardSort = 'added' | 'rank' | 'votes';

export interface BoardView {
  sort: BoardSort;
  /** Hide entries that were already on the list before the campaign started. */
  hidePrior: boolean;
  hidePaid: boolean;
  /** Hide contributors whose rank under the lens is below the threshold (unscored counts as below). */
  hideBelowRank: boolean;
}

export const DEFAULT_BOARD_VIEW: BoardView = { sort: 'added', hidePrior: false, hidePaid: false, hideBelowRank: false };

export const SORT_LABEL: Record<BoardSort, string> = { added: 'when added', rank: 'rank', votes: 'votes' };

export interface BoardViewContext {
  scores?: Map<string, Score>;
  minRank?: number;
  tallies?: Map<string, Tally>;
  /** When true, net votes (from pubkeys at or above the threshold) decide the vote sort. */
  weighted?: boolean;
  /** When false (author view or no lens), rank-based filtering and sorting are no-ops. */
  ranked?: boolean;
}

/** Score to sort/filter by: undefined when unscored. */
function rankOf(ctx: BoardViewContext, pubkey: string): number | undefined {
  return ctx.scores?.get(pubkey)?.rank;
}

function voteScore(ctx: BoardViewContext, ref: string): number {
  const t = ctx.tallies?.get(ref);
  if (!t) return 0;
  return ctx.weighted ? t.upNet - t.downNet : t.up - t.down;
}

export function applyBoardView(rows: LedgerRow[], view: BoardView, ctx: BoardViewContext = {}): LedgerRow[] {
  const ranked = ctx.ranked ?? !!ctx.scores;
  let out = rows.filter((r) => {
    if (view.hidePrior && r.duplicateOf === 'existing') return false;
    if (view.hidePaid && r.status === 'paid') return false;
    if (view.hideBelowRank && ranked && (rankOf(ctx, r.contribution.pubkey) ?? -1) < (ctx.minRank ?? 0)) return false;
    return true;
  });
  if (view.sort === 'rank' && ranked) {
    // Highest first; unscored sink to the bottom; arrival order breaks ties.
    out = [...out].sort((a, b) => (rankOf(ctx, b.contribution.pubkey) ?? -1) - (rankOf(ctx, a.contribution.pubkey) ?? -1) || a.position - b.position);
  } else if (view.sort === 'votes') {
    out = [...out].sort((a, b) => voteScore(ctx, b.contribution.ref) - voteScore(ctx, a.contribution.ref) || a.position - b.position);
  }
  return out;
}
