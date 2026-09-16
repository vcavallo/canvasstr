import { AuthorName } from '@/components/AuthorName';
import { CopyNpubButton } from '@/components/CopyNpubButton';
import type { Score } from '@/lib/pov';
import { cn } from '@/lib/utils';
import { RankedAvatar } from './RankedAvatar';

/** Avatar (with rank badge), name, and a copy-npub control: how a person appears on the board. */
export function PubkeyChip({ pubkey, score, unranked, relays, avatarClassName, nameClassName, className }: {
  pubkey: string; score?: Score; unranked?: boolean; relays?: string[]; avatarClassName?: string; nameClassName?: string; className?: string;
}) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 align-middle', className)}>
      <RankedAvatar pubkey={pubkey} score={score} unranked={unranked} relays={relays} className={avatarClassName ?? 'h-6 w-6'} />
      <AuthorName pubkey={pubkey} relays={relays} className={nameClassName} />
      <CopyNpubButton pubkey={pubkey} className="h-5 w-5 text-muted-foreground opacity-60 hover:opacity-100" iconClassName="h-3 w-3" />
    </span>
  );
}
