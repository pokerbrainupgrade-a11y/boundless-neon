import { todayYmd } from '@/lib/store';
import { suppItems, suppLogIndex, suppMeta } from '@/lib/suppStore';
import { blockProgress, fmtHm } from '@/lib/supps';
import { BLOCK_ORDER } from '@/data/suppSchema';

/** One-line supplement status on Today; tap through to the full list. Hidden until a list is imported. */
export function SuppsTodayCard() {
  const items = suppItems.value;
  const meta = suppMeta.value;
  if (items.length === 0 || !meta) return null;
  const date = todayYmd.value;
  const progress = BLOCK_ORDER.map((b) => blockProgress(items, suppLogIndex.value, date, b));
  const done = progress.reduce((a, p) => a + p.done, 0);
  const total = progress.reduce((a, p) => a + p.total, 0);
  const next = progress.find((p) => p.total > 0 && !p.complete);
  const rule = next ? meta.blocks.find((r) => r.block === next.block) : undefined;
  return (
    <a class="card today-supps" href="#/supps" data-testid="today-supps">
      <span class="stack" style="gap:2px">
        <h3 style="margin:0">SUPPLEMENTS</h3>
        <span class="muted small">{rule ? `Next: ${rule.label} · ${fmtHm(rule.time)}` : 'All taken today'}</span>
      </span>
      <span class="row" style="gap:6px">
        {progress.map((p) => <span key={p.block} class={`supp-dot ${p.complete ? 'done' : ''}`} aria-hidden="true" />)}
        <span class="small">{done}/{total}</span>
      </span>
    </a>
  );
}
