import { useEffect, useState } from 'preact/hooks';
import { todayYmd } from '@/lib/store';
import { suppItems, suppLogIndex, suppMeta, importSuppSeed, toggleSupp, setEveryOtherDay } from '@/lib/suppStore';
import { blockProgress, blockDue, dayComplete, fmtHm, fmtClock, onToday, taken, type SpacingWarning } from '@/lib/supps';
import { BLOCK_ORDER, parseSuppSeed, type SuppItem } from '@/data/suppSchema';
import { IRON_FOOD_NOTE } from '@/data/absorption';

const REQ_LABEL: Record<SuppItem['requirement'], string | null> = {
  'with-food': 'with food',
  'with-fat': 'with food + fat',
  'empty-stomach': 'empty stomach',
  any: null,
};

function ImportCard({ replace }: { replace?: boolean }) {
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const onFile = async (f: File | undefined) => {
    if (!f) return;
    setErr(null);
    const r = parseSuppSeed(await f.text());
    if (!r.ok) return setErr(r.error);
    if (replace && !confirm('Replace the supplement list? Past check-offs are kept.')) return;
    await importSuppSeed(r.data);
    setOk(true);
  };
  return (
    <div class="stack">
      <label class={`btn ${replace ? '' : 'btn-primary btn-lg'} btn-block`} data-testid="supp-import">
        {replace ? 'Replace list from a file' : 'Import supplement list'}
        <input type="file" accept="application/json,.json" style="display:none" onChange={(e) => void onFile((e.target as HTMLInputElement).files?.[0])} data-testid="supp-import-input" />
      </label>
      {err && <div class="banner caution" role="alert"><span>{err}</span></div>}
      {ok && replace && <div class="banner info"><span>List replaced.</span></div>}
    </div>
  );
}

function ItemRow({ item, date, onWarn }: { item: SuppItem; date: string; onWarn: (w: SpacingWarning[], id: string) => void }) {
  const on = taken(suppLogIndex.value, date, item.id);
  const log = suppLogIndex.value.get(`${date}|${item.id}`);
  const req = REQ_LABEL[item.requirement];
  const resting = !onToday(item, date);
  return (
    <div class="supp-row" data-testid={`supp-${item.id}`} data-state={resting ? 'off' : on ? 'taken' : 'open'}>
      <div class="row" style="gap:4px">
        <button type="button" class={`check grow ${on ? 'on' : ''}`} role="checkbox" aria-checked={on} disabled={resting} onClick={async () => onWarn(await toggleSupp(item, date), item.id)}>
          <span class="box" aria-hidden="true">{on ? '✓' : ''}</span>
          <span class="label">
            <span class="supp-name">{item.name}</span>
            <span class="supp-dose"> · {item.doseText}</span>
          </span>
        </button>
      </div>
      <div class="supp-meta">
        {item.brand && <span>{item.brand}</span>}
        {req && <span class="chip chip-outline">{req}</span>}
        {item.prescribed && <span class="chip chip-purple">Rx</span>}
        {item.everyOtherDayFrom && <span class="chip chip-outline">{resting ? 'rest day' : 'every other day'}</span>}
        {on && log?.takenAt && <span class="muted">took {fmtClock(Date.parse(log.takenAt))}</span>}
      </div>
      <details class="supp-more">
        <summary class="muted small">Details</summary>
        <div class="stack" style="margin-top:6px">
          {item.notes && <p class="small" style="margin:0">{item.notes}</p>}
          {item.contains.includes('iron') && <p class="small muted" style="margin:0">{IRON_FOOD_NOTE}</p>}
          <label class="switch small">
            <span>Every other day{item.prescribed ? ' (only if the prescriber agrees)' : ''}</span>
            <input type="checkbox" checked={!!item.everyOtherDayFrom} onChange={(e) => void setEveryOtherDay(item, (e.target as HTMLInputElement).checked, date)} data-testid={`eod-${item.id}`} />
          </label>
        </div>
      </details>
    </div>
  );
}

export function Supps() {
  const items = suppItems.value;
  const meta = suppMeta.value;
  const date = todayYmd.value;
  const [now, setNow] = useState(Date.now());
  const [warn, setWarn] = useState<{ id: string; list: SpacingWarning[] } | null>(null);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);

  if (items.length === 0 || !meta) {
    return (
      <main class="screen" data-testid="supps">
        <div class="section-h"><h1>Supplements</h1></div>
        <div class="card stack">
          <p style="margin:0">No supplement list yet.</p>
          <p class="muted small" style="margin:0">Import the list file once. It stays on this phone and goes into your backup; nothing is sent anywhere.</p>
          <ImportCard />
        </div>
      </main>
    );
  }

  const progress = BLOCK_ORDER.map((b) => blockProgress(items, suppLogIndex.value, date, b));
  const allDone = dayComplete(items, suppLogIndex.value, date);
  const onWarn = (list: SpacingWarning[], id: string) => setWarn(list.length ? { id, list } : null);

  return (
    <main class="screen" data-testid="supps">
      <div class="section-h"><h1>Supplements</h1></div>
      <div class="row wrap" style="gap:8px">
        {progress.map((p) => <span key={p.block} class={`supp-dot ${p.complete ? 'done' : ''}`} title={p.block} aria-label={`${p.block} ${p.done} of ${p.total}`} />)}
        <span class="muted small">{allDone ? 'All taken today' : `${progress.reduce((a, p) => a + p.done, 0)} of ${progress.reduce((a, p) => a + p.total, 0)} taken`}</span>
      </div>
      {BLOCK_ORDER.map((b, i) => {
        const rule = meta.blocks.find((r) => r.block === b)!;
        const p = progress[i]!;
        const due = blockDue(rule, p, now);
        const rows = [...p.required, ...p.optional, ...p.offToday];
        if (rows.length === 0) return null;
        return (
          <section key={b} class={`card stack ${due ? 'active' : ''}`} data-testid={`supp-block-${b}`}>
            <div class="row between">
              <h3>{rule.label}</h3>
              <span class="row" style="gap:6px">
                {due && <span class="chip chip-pink" data-testid={`due-${b}`}>DUE</span>}
                {p.complete ? <span class="chip chip-lime">DONE</span> : <span class="chip chip-outline">{fmtHm(rule.time)}</span>}
              </span>
            </div>
            <div class="muted small">{rule.rule}</div>
            {rows.map((it) => <ItemRow key={it.id} item={it} date={date} onWarn={onWarn} />)}
            {warn && rows.some((r) => r.id === warn.id) && (
              <div class="banner warn" role="status" data-testid="spacing-warning">
                <span>{warn.list.map((w) => <span key={w.key} style="display:block">{w.text}</span>)}<span class="muted small" style="display:block">Logged anyway. Uncheck it if you'd rather wait.</span></span>
              </div>
            )}
          </section>
        );
      })}
      {meta.notes.length > 0 && (
        <section class="card stack">
          <h3>NOTES</h3>
          {meta.notes.map((n) => <div key={n.title}><strong>{n.title}.</strong> <span class="small">{n.text}</span></div>)}
          <p class="muted small" style="margin:0">Spacing warnings are general guidance, not medical advice. Doses come from the list; her OB has the final say.</p>
        </section>
      )}
      <details class="card">
        <summary class="muted small">Update the list</summary>
        <div style="margin-top:8px"><ImportCard replace /></div>
      </details>
    </main>
  );
}
