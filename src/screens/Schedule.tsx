import { useState } from 'preact/hooks';
import { navigate } from '@/router';
import { program, getDay } from '@/data/program';
import { block, dayN, dateOfDay, setStartDate, shiftRemaining, startBlock, blockLabel, logsFor, todayYmd } from '@/lib/store';
import { resolveSession } from '@/lib/prenatal';
import { ctx } from '@/lib/store';
import { fmtShortDate } from '@/lib/time';
import { mainEffort, mainEffortParts, isRecoveryDay } from '@/lib/mainEffort';
import { Icon, iconFor } from '@/components/icons';

function letters(n: number): string {
  const d = getDay(n);
  const c = ctx.value;
  return [...d.am, ...d.main, ...d.pm]
    .map((r) => {
      const res = resolveSession(r, c);
      if (!res) return null;
      const s = res.session;
      return s.letter ?? (s.short ?? s.name).split(' ')[0];
    })
    .filter(Boolean)
    .join(' · ');
}

export function Schedule() {
  const b = block.value;
  const cur = dayN.value;
  const [editStart, setEditStart] = useState(false);
  const [date, setDate] = useState(b?.startDate ?? todayYmd.value);
  const [nextDate, setNextDate] = useState(todayYmd.value);

  const cell = (n: number) => {
    const d = getDay(n);
    const cls = d.load === 'High' ? 'chip-pink' : d.load === 'Moderate' ? 'chip-yellow' : 'chip-cyan';
    const done = logsFor(n).filter((l) => l.completed).length;
    const isToday = cur === n;
    const past = cur !== null && n < cur;
    const c = ctx.value;
    const parts = mainEffortParts(n, c);
    return (
      <button type="button" key={n} class={`daycell ${isToday ? 'today' : ''} ${past ? 'past' : ''}`} onClick={() => navigate(`/schedule/${n}`)} data-testid={`day-${n}`} data-state={isToday ? 'current' : past ? 'done' : 'upcoming'} aria-label={`Day ${n}`}>
        <div class="row between">
          <span class="d">Day {String(n).padStart(2, '0')}</span>
          <span class="row" style="gap:8px"><span class="s">{b ? fmtShortDate(dateOfDay(n)!) : `W${d.week} D${d.day}`}</span><span class={`chip ${cls}`}>{d.load.split(' ')[0]}</span></span>
        </div>
        <div class="me" data-testid="main-effort">
          <span class="me-label">Main Effort: </span>
          {parts.length === 0
            ? <span class="glue"><Icon name="recovery" /> {mainEffort(n, c)}</span>
            : parts.map((p, i) => {
                // The icon is glued to the word after it so a line break can never strand it.
                const lead = i === 0 && isRecoveryDay(n) ? 'Recovery' : p.text.split(' ')[0]!;
                const rest = i === 0 && isRecoveryDay(n) ? ` · ${p.text}` : p.text.slice(lead.length);
                return <span key={i}>{i > 0 ? ' + ' : ''}<span class="glue"><Icon name={iconFor(p.id, p.variant)} /> {lead}</span>{rest}</span>;
              })}
        </div>
        <span class="s">{letters(n)} · {d.timeEstimate}{done > 0 && <span class="logged"> · {done} logged</span>}</span>
      </button>
    );
  };

  return (
    <main class="screen">
      <div class="section-h"><h1>Schedule</h1></div>
      {b && <div class="muted small">{blockLabel(b.n)} · starts {b.startDate}{b.shift ? ` · shifted +${b.shift}` : ''}</div>}
      <p class="muted small" style="margin:0">Tap a day to see every session and its moves.</p>
      <div class="sched">
        <div class="col" data-testid="week-1"><h2>Week 1</h2>{[1, 2, 3, 4, 5, 6, 7].map(cell)}</div>
        <div class="col" data-testid="week-2"><h2>Week 2</h2>{[8, 9, 10, 11, 12, 13, 14].map(cell)}</div>
      </div>

      <div class="card stack">
        <h3>ADJUST</h3>
        <button type="button" class="btn" data-testid="shift-btn" disabled={!b} onClick={() => confirm('Push the remaining days by one day?') && shiftRemaining(1)}>Shift remaining days +1 (missed a day)</button>
        {!editStart ? (
          <button type="button" class="btn" onClick={() => setEditStart(true)}>{b ? 'Edit start date' : 'Set start date'}</button>
        ) : (
          <div class="row">
            <input class="input grow" type="date" value={date} onInput={(e) => setDate((e.target as HTMLInputElement).value)} data-testid="edit-start-input" />
            <button type="button" class="btn btn-primary" data-testid="edit-start-save" onClick={() => { void setStartDate(date); setEditStart(false); }}>Save</button>
          </div>
        )}
        <details>
          <summary class="muted small">Start next season</summary>
          <div class="row" style="margin-top:8px">
            <input class="input grow" type="date" value={nextDate} onInput={(e) => setNextDate((e.target as HTMLInputElement).value)} data-testid="next-block-input" />
            <button type="button" class="btn btn-cyan" data-testid="next-block-btn" onClick={() => confirm(`Start ${blockLabel((b?.n ?? 0) + 1)}? Past seasons stay in history.`) && startBlock(nextDate)}>Start {blockLabel((b?.n ?? 0) + 1)}</button>
          </div>
        </details>
      </div>

      <div class="card stack">
        <h3>ORDER WITHIN A DAY</h3>
        <p class="small muted">{program.meta.orderWithinDay}</p>
      </div>

    </main>
  );
}
