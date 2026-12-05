import { useState, useEffect } from 'preact/hooks';
import { navigate } from '@/router';
import { program, getDay, planLength, planWeek, isTaperDay, CYCLE_DAYS } from '@/data/program';
import { block, dayN, dateOfDay, setStartDate, shiftRemaining, startBlock, blockLabel, logsFor, todayYmd } from '@/lib/store';
import { resolveSession, gestationalWeek, trimesterForWeek } from '@/lib/prenatal';
import { settings } from '@/lib/settings';
import { ctx } from '@/lib/store';
import { fmtShortDate } from '@/lib/time';
import { monthsOf, monthLabel, monthName, weeksInMonth, defaultMonth } from '@/lib/planCalendar';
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

/** "Dec 1–4", or "Dec 29–Jan 4" across a month line. */
function rangeLabel(a: string, b: string): string {
  const s = (d: string) => fmtShortDate(d).replace(/^\w+, /, '');
  if (a === b) return s(a);
  return a.slice(0, 7) === b.slice(0, 7) ? `${s(a)}–${Number(b.slice(8))}` : `${s(a)}–${s(b)}`;
}

export function Schedule() {
  const b = block.value;
  const cur = dayN.value;
  const [editStart, setEditStart] = useState(false);
  const [date, setDate] = useState(b?.startDate ?? todayYmd.value);
  const [nextDate, setNextDate] = useState(todayYmd.value);
  const len = planLength.value;
  const long = !!b && len > CYCLE_DAYS;
  const months = long ? monthsOf(len, dateOfDay) : [];
  const [month, setMonth] = useState<string | null>(null);
  const shownMonth = month ?? (long ? defaultMonth(months, todayYmd.value) : null);
  const due = settings.value.dueDate;
  // On open, bring this week to the top of the page.
  useEffect(() => {
    if (!long) return;
    document.querySelector('[data-current-week="true"]')?.scrollIntoView({ block: 'start' });
  }, [long]);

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

  const weekHeader = (w: number, days: number[]) => {
    const first = days[0]!;
    const last = days[days.length - 1]!;
    const d0 = dateOfDay(first);
    const d1 = dateOfDay(last);
    const gw = due && d0 ? gestationalWeek(due, d0) : null;
    const taper = days.some((n) => isTaperDay(n));
    return (
      <div class="row between week-h">
        <h2>Week {String(w).padStart(2, '0')}</h2>
        <span class="row" style="gap:6px">
          {d0 && d1 && <span class="muted small">{rangeLabel(d0, d1)}</span>}
          {gw !== null && gw > 0 && <span class="chip chip-purple">{trimesterForWeek(gw)} · {gw}w</span>}
          {taper && <span class="chip chip-cyan">TAPER</span>}
        </span>
      </div>
    );
  };

  return (
    <main class="screen">
      <div class="section-h"><h1>Schedule</h1></div>
      {b && <div class="muted small">{blockLabel(b.n)} · starts {b.startDate}{b.shift ? ` · shifted +${b.shift}` : ''}{long && due ? ` · runs to ${fmtShortDate(due)} (${Math.ceil(len / 7)} weeks)` : ''}</div>}
      {b && !due && <p class="muted small" style="margin:0">Set the due date in Settings to lay the plan out all the way to it.</p>}
      {long ? (
        <>
          <div class="month-tabs" role="tablist" aria-label="Month">
            {months.map((m) => (
              <button key={m} type="button" role="tab" aria-selected={m === shownMonth} class={`btn ${m === shownMonth ? 'btn-primary' : ''}`} data-testid={`month-${m}`} onClick={() => setMonth(m)}>{monthLabel(m, months)}</button>
            ))}
          </div>
          <div class="row between">
            <h2 style="margin:0" data-testid="month-title">{monthName(shownMonth!)}</h2>
            {cur !== null && cur >= 1 && cur <= len && shownMonth !== defaultMonth(months, todayYmd.value) && (
              <button type="button" class="btn btn-ghost" data-testid="this-week" onClick={() => { setMonth(null); setTimeout(() => document.querySelector('[data-current-week="true"]')?.scrollIntoView({ block: 'start' }), 0); }}>This week</button>
            )}
          </div>
          <p class="muted small" style="margin:0">Tap a day to see every session and its moves.</p>
          <div class="sched">
            {weeksInMonth(len, dateOfDay, shownMonth!).map(({ week, days }) => (
              <div class="col" key={week} data-testid={`week-${week}`} data-current-week={cur !== null && planWeek(cur) === week ? 'true' : undefined}>
                {weekHeader(week, days)}
                {days.map(cell)}
              </div>
            ))}
          </div>
        </>
      ) : (
        <>
          <p class="muted small" style="margin:0">Tap a day to see every session and its moves.</p>
          <div class="sched">
            <div class="col" data-testid="week-1"><h2>Week 1</h2>{[1, 2, 3, 4, 5, 6, 7].map(cell)}</div>
            <div class="col" data-testid="week-2"><h2>Week 2</h2>{[8, 9, 10, 11, 12, 13, 14].map(cell)}</div>
          </div>
        </>
      )}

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
