import { describe, expect, it } from 'vitest';
import { applyBoardView, DEFAULT_BOARD_VIEW } from './boardView';
import type { LedgerRow } from './ledger';
import type { Score } from './pov';
import type { Tally } from './votes';

const A = '1'.repeat(64), B = '2'.repeat(64), C = '3'.repeat(64);

function row(position: number, pubkey: string, extra: Partial<LedgerRow> = {}): LedgerRow {
  return { contribution: { id: `id${position}`, pubkey, kind: 39999, created_at: position, ref: `ref${position}`, target: 't', kindOfContribution: 'item', label: `x${position}`, polarity: 1, fields: [], event: { id: `id${position}`, pubkey, kind: 39999, created_at: position, sig: '', content: '', tags: [] } }, status: 'candidate', position, fundable: true, ...extra };
}
const score = (subject: string, rank: number): [string, Score] => [subject, { subject, rank, created_at: 0 }];
const tally = (ref: string, up: number, down: number, upNet = up, downNet = down): [string, Tally] => [ref, { up, down, upNet, downNet, voters: [] }];

const rows = [row(1, A), row(2, B, { status: 'paid' }), row(3, C, { duplicateOf: 'existing' }), row(4, B)];
const scores = new Map([score(A, 5), score(B, 80)]); // C unscored

describe('applyBoardView', () => {
  it('default view keeps arrival order and hides nothing', () => {
    expect(applyBoardView(rows, DEFAULT_BOARD_VIEW, { scores }).map((r) => r.position)).toEqual([1, 2, 3, 4]);
  });
  it('hides paid and already-on-the-list rows independently', () => {
    expect(applyBoardView(rows, { ...DEFAULT_BOARD_VIEW, hidePaid: true }).map((r) => r.position)).toEqual([1, 3, 4]);
    expect(applyBoardView(rows, { ...DEFAULT_BOARD_VIEW, hidePrior: true }).map((r) => r.position)).toEqual([1, 2, 4]);
  });
  it('hides below the rank threshold, unscored included, only when ranked', () => {
    const view = { ...DEFAULT_BOARD_VIEW, hideBelowRank: true };
    expect(applyBoardView(rows, view, { scores, minRank: 10 }).map((r) => r.position)).toEqual([2, 4]);
    expect(applyBoardView(rows, view, { scores, minRank: 10, ranked: false }).map((r) => r.position)).toEqual([1, 2, 3, 4]);
    expect(applyBoardView(rows, view, {}).map((r) => r.position)).toEqual([1, 2, 3, 4]);
  });
  it('sorts by rank, unscored last, ties by arrival', () => {
    expect(applyBoardView(rows, { ...DEFAULT_BOARD_VIEW, sort: 'rank' }, { scores }).map((r) => r.position)).toEqual([2, 4, 1, 3]);
    expect(applyBoardView(rows, { ...DEFAULT_BOARD_VIEW, sort: 'rank' }, { scores, ranked: false }).map((r) => r.position)).toEqual([1, 2, 3, 4]);
  });
  it('sorts by votes, net votes when weighted', () => {
    const tallies = new Map([tally('ref1', 3, 0, 0, 0), tally('ref3', 2, 0, 2, 0), tally('ref4', 1, 1)]);
    expect(applyBoardView(rows, { ...DEFAULT_BOARD_VIEW, sort: 'votes' }, { tallies }).map((r) => r.position)).toEqual([1, 3, 2, 4]);
    expect(applyBoardView(rows, { ...DEFAULT_BOARD_VIEW, sort: 'votes' }, { tallies, weighted: true }).map((r) => r.position)).toEqual([3, 1, 2, 4]);
  });
});
