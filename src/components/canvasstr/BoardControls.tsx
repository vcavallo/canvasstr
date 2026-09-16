import { ArrowUpDown } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SORT_LABEL, type BoardSort, type BoardView } from '@/lib/boardView';

function Toggle({ id, label, checked, onChange, disabled, title }: { id: string; label: React.ReactNode; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean; title?: string }) {
  return (
    <label htmlFor={id} className={`flex items-center gap-1.5 ${disabled ? 'opacity-50' : 'cursor-pointer'}`} title={title}>
      <Checkbox id={id} checked={checked} onCheckedChange={(v) => onChange(v === true)} disabled={disabled} />
      {label}
    </label>
  );
}

/**
 * Sort and filter the board without touching what it counts: hidden rows keep their
 * numbers and their slots. The rank threshold is the lens's own (shared with vote weighting).
 */
export function BoardControls({ view, onChange, minRank, setMinRank, ranked, hidden }: {
  view: BoardView; onChange: (v: BoardView) => void; minRank: number; setMinRank: (n: number) => void;
  /** False in author view or when no lens scores exist: rank controls are inert. */
  ranked: boolean;
  /** How many rows the current filters hide. */
  hidden: number;
}) {
  const set = <K extends keyof BoardView>(k: K, v: BoardView[K]) => onChange({ ...view, [k]: v });
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
      <span className="flex items-center gap-2">
        <ArrowUpDown className="h-4 w-4" />
        <Select value={view.sort} onValueChange={(v) => set('sort', v as BoardSort)}>
          <SelectTrigger className="h-8 w-36" aria-label="Sort contributions"><SelectValue /></SelectTrigger>
          <SelectContent>
            {(Object.keys(SORT_LABEL) as BoardSort[]).map((k) => <SelectItem key={k} value={k} disabled={k === 'rank' && !ranked}>{SORT_LABEL[k]}</SelectItem>)}
          </SelectContent>
        </Select>
      </span>
      <Toggle id="hide-prior" label="hide already on the list" checked={view.hidePrior} onChange={(v) => set('hidePrior', v)} title="Entries that were on the target list before this campaign started" />
      <Toggle id="hide-paid" label="hide paid" checked={view.hidePaid} onChange={(v) => set('hidePaid', v)} />
      <span className="flex items-center gap-1.5">
        <Toggle id="hide-below-rank" label="hide rank below" checked={view.hideBelowRank} onChange={(v) => set('hideBelowRank', v)} disabled={!ranked} title={ranked ? 'Contributors below this rank under your point of view (unscored counts as below)' : 'No ranks under the current view'} />
        <Input type="number" min={0} max={100} className="h-7 w-16 px-2 tabular-nums" value={minRank} disabled={!ranked || !view.hideBelowRank} aria-label="Rank threshold"
          onChange={(e) => { const n = Number(e.target.value); if (Number.isFinite(n)) setMinRank(Math.max(0, Math.min(100, Math.round(n)))); }} />
      </span>
      {hidden > 0 && <span className="text-xs">{hidden} hidden</span>}
    </div>
  );
}
