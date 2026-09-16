import { AuthorAvatar } from '@/components/AuthorAvatar';
import type { Score } from '@/lib/pov';
import { cn } from '@/lib/utils';

/**
 * An avatar wearing its rank under the current lens as a small numeric badge, so the
 * number reads as a property of the person rather than a chip in the sentence. A dash
 * means the lens has no score for this key; nothing is shown in author view.
 */
export function RankedAvatar({ pubkey, score, unranked, relays, className }: { pubkey: string; score?: Score; unranked?: boolean; relays?: string[]; className?: string }) {
  if (unranked) return <AuthorAvatar pubkey={pubkey} className={className} relays={relays} />;
  const rank = score?.rank;
  const tone = rank === undefined ? 'border-border bg-muted text-muted-foreground'
    : rank >= 50 ? 'border-primary bg-primary text-primary-foreground'
      : rank >= 10 ? 'border-secondary bg-secondary text-secondary-foreground'
        : 'border-border bg-background text-muted-foreground';
  const title = rank === undefined ? 'unscored under this point of view' : `rank ${rank}${score?.hops !== undefined ? ` · ${score.hops} hops` : ''}`;
  return (
    <span className="relative inline-flex shrink-0">
      <AuthorAvatar pubkey={pubkey} className={className} relays={relays} />
      <span className={cn('absolute -bottom-1 -right-1.5 min-w-[1.1rem] rounded-full border px-1 text-center text-[9px] font-semibold leading-[13px] tabular-nums', tone)} title={title} aria-label={title}>
        {rank ?? '–'}
      </span>
    </span>
  );
}
