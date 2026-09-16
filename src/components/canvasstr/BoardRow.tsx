import { CheckCircle2, Circle, CircleDollarSign, Copy, Stamp, XCircle } from 'lucide-react';
import { formatDistanceToNowStrict } from 'date-fns';
import { ContributionDetails } from './ContributionDetails';
import { PubkeyChip } from './PubkeyChip';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { formatSats } from '@/lib/catallax';
import type { LedgerRow } from '@/lib/ledger';
import type { Score } from '@/lib/pov';
import { cn } from '@/lib/utils';

const STATUS: Record<LedgerRow['status'], { icon: React.ReactNode; label: string; tone: string }> = {
  candidate: { icon: <Circle className="h-4 w-4" />, label: 'candidate', tone: 'text-muted-foreground' },
  accepted: { icon: <CheckCircle2 className="h-4 w-4" />, label: 'accepted', tone: 'text-blue-600 dark:text-blue-400' },
  paid: { icon: <CircleDollarSign className="h-4 w-4" />, label: 'paid', tone: 'text-green-600 dark:text-green-400' },
  rejected: { icon: <XCircle className="h-4 w-4" />, label: 'rejected', tone: 'text-destructive' },
};

/** The tagged profile carries its own rank badge: a low score on a familiar name is the impostor tell. */
function describe(row: LedgerRow, scores: Map<string, Score>, unranked: boolean | undefined, relays?: string[]): React.ReactNode {
  const c = row.contribution;
  switch (c.kindOfContribution) {
    case 'profile-tag': return <>tagged {c.taggedRef ? <PubkeyChip pubkey={c.taggedRef} score={scores.get(c.taggedRef)} unranked={unranked} relays={relays} avatarClassName="h-5 w-5" nameClassName="font-medium" /> : 'someone'}{c.tagCoord ? ` as ${c.tagCoord.split(':').pop()}` : ''}</>;
    case 'event-tag': return `tagged an event as ${c.label}`;
    default: return `added "${c.label}"`;
  }
}

export function BoardRow({ row, scores, unranked, dim, relays, votes, arbiterView, children }: { row: LedgerRow; /** Ranks under the lens, for the contributor and anyone they tagged. */ scores: Map<string, Score>; unranked?: boolean; dim?: boolean; relays?: string[]; votes?: React.ReactNode; /** Judging aids (submission time, duplicate marker) — purser of this campaign only. */ arbiterView?: boolean; children?: React.ReactNode }) {
  const s = STATUS[row.status];
  return (
    <li className={cn('rounded-md border px-3 py-2 transition-colors', row.status === 'paid' && 'bg-green-50 dark:bg-green-950/30', dim && 'opacity-50')}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <div className="flex min-w-0 flex-1 basis-[28rem] flex-wrap items-center gap-x-3 gap-y-1">
          <span className="w-6 shrink-0 text-right text-xs tabular-nums text-muted-foreground">{row.position}</span>
          <PubkeyChip pubkey={row.contribution.pubkey} score={scores.get(row.contribution.pubkey)} unranked={unranked} relays={relays} className="shrink-0" nameClassName="font-medium" />
          <span className="min-w-0" title={row.contribution.ref}>{describe(row, scores, unranked, relays)}</span>
        </div>
        <div className="ml-auto flex flex-wrap items-center justify-end gap-x-3 gap-y-1">
          {arbiterView && <time className="text-xs tabular-nums text-muted-foreground" dateTime={new Date(row.contribution.created_at * 1000).toISOString()} title={`${new Date(row.contribution.created_at * 1000).toLocaleString()} (author-claimed time)`}>
            {formatDistanceToNowStrict(row.contribution.created_at * 1000, { addSuffix: true })}
          </time>}
          {arbiterView && row.duplicateOf !== undefined && <Badge variant="outline" className="gap-1 text-muted-foreground" title={row.duplicateOf === 'existing' ? 'This was already on the list before the campaign started' : 'Same item submitted earlier by another contributor'}><Copy className="h-3 w-3" />{row.duplicateOf === 'existing' ? 'already on the list' : `same as #${row.duplicateOf}`}</Badge>}
          {votes}
          {row.purserEndorsement && (
            <Tooltip>
              <TooltipTrigger asChild><Badge variant="outline" className="cursor-default gap-1 text-muted-foreground"><Stamp className="h-3 w-3" />purser co-signed</Badge></TooltipTrigger>
              <TooltipContent className="max-w-xs">The purser also published this entry under their own key ({new Date(row.purserEndorsement.created_at * 1000).toLocaleString()}). Counts as an endorsement in any web of trust that trusts the purser.</TooltipContent>
            </Tooltip>
          )}
          {row.selfDealing && <Badge variant="outline" className="text-muted-foreground" title="Added by the patron or purser; never paid and never takes a slot">own entry, not eligible</Badge>}
          {!row.fundable && !row.selfDealing && row.status === 'candidate' && <Badge variant="outline" className="text-muted-foreground">beyond budget</Badge>}
          {row.paidSats !== undefined && <span className="text-sm tabular-nums">{formatSats(row.paidSats)}</span>}
          <span className={cn('flex items-center gap-1 text-sm', s.tone)}>{s.icon}{s.label}</span>
          {children}
        </div>
      </div>
      <ContributionDetails contribution={row.contribution} relays={relays} />
    </li>
  );
}
