import { useMemo } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link, useParams } from 'react-router-dom';
import { Layout } from '@/components/canvasstr/Layout';
import { BoardRow } from '@/components/canvasstr/BoardRow';
import { PatronActions } from '@/components/canvasstr/PatronActions';
import { ContributeItemDialog } from '@/components/canvasstr/ContributeItemDialog';
import { TagProfileDialog } from '@/components/canvasstr/TagProfileDialog';
import { VoteButtons } from '@/components/canvasstr/VoteButtons';
import { tallyVotes } from '@/lib/votes';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { ArbiterPanel, ArbiterRowControls } from '@/components/canvasstr/ArbiterActions';
import { useArbiterActions } from '@/hooks/useArbiterActions';
import { PubkeyChip } from '@/components/canvasstr/PubkeyChip';
import { BoardControls } from '@/components/canvasstr/BoardControls';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { applyBoardView, DEFAULT_BOARD_VIEW, type BoardView } from '@/lib/boardView';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { useAppContext } from '@/hooks/useAppContext';
import { useCampaign } from '@/hooks/useCampaigns';
import { useCampaignBoard } from '@/hooks/useCampaignBoard';
import { useLens, useRanks } from '@/hooks/useLens';
import { formatSats } from '@/lib/catallax';
import { decodeCampaignNaddr } from '@/lib/naddr';
import { getActiveRelays } from '@/lib/relays';
import { passesLens } from '@/lib/pov';

const FALLBACK = { patronPubkey: '', d: '', id: '', amount: '0', rate: 1, targets: [], content: { title: '', description: '', requirements: '' }, status: 'proposed', pubkey: '', created_at: 0, categories: [], fundingType: 'single', payout: 'streaming' } as unknown as import('@/lib/canvasstr').Campaign;

export default function CampaignBoard() {
  const { naddr } = useParams();
  const addr = decodeCampaignNaddr(naddr);
  const { config, presetRelays } = useAppContext();
  const activeRelays = useMemo(() => getActiveRelays(config, presetRelays), [config, presetRelays]);
  const { campaign, deleted, eose: campaignEose } = useCampaign(addr?.pubkey, addr?.identifier);
  const { ledger, votes, eose, relays: boardRelays } = useCampaignBoard(campaign, activeRelays);
  const { user } = useCurrentUser();
  const voterPubkeys = useMemo(() => [...new Set(votes.map((v) => v.pubkey))], [votes]);
  const { lens, minRank, setMinRank } = useLens();
  const [view, setView] = useLocalStorage<BoardView>('canvasstr:board-view', DEFAULT_BOARD_VIEW);
  const purser = useArbiterActions(campaign ?? FALLBACK, ledger);
  const pubkeys = useMemo(() => [
    campaign?.patronPubkey ?? '', campaign?.arbiterPubkey ?? '',
    ...(ledger?.rows.flatMap((r) => [r.contribution.pubkey, r.contribution.taggedRef ?? '']) ?? []), // tagged profiles too: a low-rank target under a familiar name is how an impostor tagging shows
    ...(ledger?.prior.flatMap((c) => [c.pubkey, c.taggedRef ?? '']) ?? []),
    ...voterPubkeys,
  ].filter(Boolean), [campaign, ledger, voterPubkeys]);
  const ranks = useRanks(lens, pubkeys);
  const scores = useMemo(() => ranks.data ?? new Map<string, import('@/lib/pov').Score>(), [ranks.data]);
  const unranked = lens.source === 'author';
  const weighted = !unranked && (!!lens.provider || !!lens.observer);
  const tallies = useMemo(() => tallyVotes(ledger?.rows.map((r) => r.contribution) ?? [], votes, { scores: weighted ? scores : undefined, minRank, viewer: user?.pubkey }), [ledger, votes, scores, weighted, minRank, user?.pubkey]);

  if (!addr) return <Layout><p className="text-destructive">Not a campaign address.</p></Layout>;
  if (deleted) return <Layout><p className="text-muted-foreground">This campaign was deleted by its patron.</p></Layout>;
  if (!campaign) {
    return <Layout>{campaignEose ? <p className="text-muted-foreground">No campaign found at this address on the active relays.</p> : <Skeleton className="h-40" />}</Layout>;
  }

  const rows = ledger?.rows ?? [];
  const lensRows = lens.source === 'author' ? rows.filter((r) => r.contribution.pubkey === lens.author) : rows;
  const ranked = !unranked && !!ranks.data;
  const shownRows = applyBoardView(lensRows, view, { scores, minRank, tallies, weighted, ranked });
  const paidPct = ledger && ledger.slots > 0 ? Math.round((ledger.paid / ledger.slots) * 100) : 0;

  return (
    <Layout>
      <Helmet><title>{campaign.content.title} — Canvasstr</title></Helmet>
      <div className="mb-6 space-y-3">
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-2xl font-semibold">{campaign.content.title}</h2>
          <Badge>{campaign.status}</Badge>
        </div>
        <p className="text-muted-foreground">{campaign.content.description}</p>
        {campaign.content.requirements && <p className="text-sm"><span className="font-medium">Requirements:</span> {campaign.content.requirements}</p>}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
          <PubkeyChip pubkey={campaign.patronPubkey} score={scores.get(campaign.patronPubkey)} unranked={unranked} avatarClassName="h-6 w-6" /><span className="text-muted-foreground">patron</span>
          {campaign.arbiterPubkey && <><PubkeyChip pubkey={campaign.arbiterPubkey} score={scores.get(campaign.arbiterPubkey)} unranked={unranked} avatarClassName="h-6 w-6" /><span className="text-muted-foreground">purser</span></>}
        </div>
        <div className="flex flex-wrap gap-1">
          {campaign.targets.map((t) => <Badge key={t.z} variant="outline" className="font-mono text-xs">{t.z}</Badge>)}
        </div>
      </div>

      <div className="mb-6 space-y-3"><PatronActions campaign={campaign} /><ArbiterPanel a={purser} campaign={campaign} ledger={ledger} /></div>

      {ledger && (
        <div className="mb-6 rounded-lg border p-4">
          <div className="mb-2 flex flex-wrap gap-x-6 gap-y-1 text-sm">
            <span><strong>{formatSats(campaign.rate)}</strong> per accepted contribution</span>
            <span><strong>{ledger.paid}</strong> paid</span>
            <span><strong>{ledger.accepted - ledger.paid}</strong> accepted, awaiting receipt</span>
            <span><strong>{ledger.remaining}</strong> of {ledger.slots} slots left</span>
            {ledger.rejected > 0 && <span>{ledger.rejected} rejected</span>}
            {ledger.final && <Badge variant="outline">closed: {ledger.final.resolution}</Badge>}
          </div>
          <Progress value={paidPct} />
        </div>
      )}

      <div className="mb-2 flex items-baseline justify-between">
        <div className="flex items-center gap-3"><h3 className="font-medium">Contributions</h3><ContributeItemDialog campaign={campaign} relays={activeRelays} /><TagProfileDialog campaign={campaign} relays={activeRelays} /></div>
        <span className="text-sm text-muted-foreground">{eose ? `${lensRows.length} so far` : 'listening…'}</span>
      </div>
      <div className="mb-3"><BoardControls view={view} onChange={setView} minRank={minRank} setMinRank={setMinRank} ranked={ranked} hidden={lensRows.length - shownRows.length} /></div>
      {eose && lensRows.length === 0 && <p className="text-muted-foreground">Nothing yet. Contributions appear here the moment they hit the relays.</p>}
      {eose && lensRows.length > 0 && shownRows.length === 0 && <p className="text-muted-foreground">Every contribution is hidden by the current filters.</p>}
      <ul className="space-y-2">
        {shownRows.map((row) => {
          const dim = !unranked && (!!lens.provider || !!lens.observer) && !!ranks.data && !passesLens(scores, row.contribution.pubkey, minRank) && row.status === 'candidate';
          return (
            <BoardRow key={row.contribution.ref} row={row} scores={scores} unranked={unranked} dim={dim} relays={boardRelays} arbiterView={purser.isArbiter}
              votes={<VoteButtons contribution={row.contribution} tally={tallies.get(row.contribution.ref)} relays={boardRelays} weighted={weighted} />}>
              <ArbiterRowControls row={row} a={purser} campaign={campaign} />
            </BoardRow>
          );
        })}
      </ul>
      {ledger && ledger.prior.length > 0 && (
        <details className="mt-6 rounded-md border px-3 py-2 text-sm opacity-70">
          <summary className="cursor-pointer">Already on the list before this campaign ({ledger.prior.length}) — for reference, not eligible</summary>
          <ul className="mt-2 divide-y">
            {ledger.prior.map((c) => (
              <li key={c.ref} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-1.5">
                <PubkeyChip pubkey={c.pubkey} score={scores.get(c.pubkey)} unranked={unranked} relays={boardRelays} avatarClassName="h-5 w-5" />
                <span className="min-w-0 flex-1 truncate" title={c.ref}>{c.kindOfContribution === 'profile-tag' && c.taggedRef ? <>tagged <PubkeyChip pubkey={c.taggedRef} score={scores.get(c.taggedRef)} unranked={unranked} relays={boardRelays} avatarClassName="h-5 w-5" nameClassName="font-medium" /></> : c.label}</span>
                <time className="text-xs text-muted-foreground" dateTime={new Date(c.created_at * 1000).toISOString()}>{new Date(c.created_at * 1000).toLocaleDateString()}</time>
              </li>
            ))}
          </ul>
        </details>
      )}
      <p className="mt-6 text-xs text-muted-foreground"><Link to="/" className="underline">All campaigns</Link></p>
    </Layout>
  );
}
