import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useLightningZap } from '@/hooks/useLightningZap';
import { formatSats } from '@/lib/catallax';
import { parseSatAmount, validateZapAmount } from '@/lib/zap';

/**
 * First step of a payment where the payer picks the amount. Shows the range the
 * recipient's Lightning service accepts; no invoice is requested until submit.
 */
export function AmountStep({ recipientPubkey, initialSats, remainingSats, onChoose }: { recipientPubkey: string; initialSats: number; remainingSats?: number; onChoose: (sats: number) => void }) {
  const { fetchPayParams } = useLightningZap();
  const [text, setText] = useState(String(initialSats));
  const limits = useQuery({
    queryKey: ['lnurl-pay-params', recipientPubkey],
    queryFn: () => fetchPayParams(recipientPubkey),
    staleTime: 60_000,
    retry: false,
  });

  const sats = parseSatAmount(text);
  // Until the limits load (or if they can't), only the format is checked here;
  // prepareInvoice checks the range again before it asks for an invoice.
  const check = sats !== null && limits.data ? validateZapAmount(sats, limits.data) : null;
  const problem = sats === null ? (text.trim() ? 'Enter a whole number of sats, 1 or more.' : '') : check && !check.ok ? check.reason : '';

  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (sats !== null && !problem) onChoose(sats); }}>
      <div className="space-y-1">
        <Label htmlFor="pay-amount">Amount (sats)</Label>
        <Input id="pay-amount" inputMode="numeric" autoComplete="off" value={text} onChange={(e) => setText(e.target.value)} aria-invalid={!!problem} aria-describedby="pay-amount-note" />
        <p id="pay-amount-note" className={`text-xs ${problem || limits.error ? 'text-destructive' : 'text-muted-foreground'}`}>
          {problem
            || (limits.error instanceof Error ? limits.error.message : '')
            || (limits.data ? `The purser's Lightning service accepts ${Math.ceil(limits.data.minSendable / 1000).toLocaleString()} to ${Math.floor(limits.data.maxSendable / 1000).toLocaleString()} sats.` : 'Checking what the purser can receive…')}
        </p>
      </div>
      {!!remainingSats && (
        <Button type="button" size="sm" variant="outline" onClick={() => setText(String(remainingSats))}>Rest of the goal ({formatSats(remainingSats)})</Button>
      )}
      <Button type="submit" className="w-full" disabled={sats === null || !!problem}>Get invoice</Button>
    </form>
  );
}
