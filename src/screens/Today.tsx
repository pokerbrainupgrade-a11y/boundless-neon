import { useState } from 'preact/hooks';
import { navigate } from '@/router';
import { program, getDay, planLength, isTaperDay } from '@/data/program';
import { block, dayN, todayYmd, ctx, startBlock, habitDone, toggleHabit, logs, blockLabel, dayLabel, dateOfDay, vitals, saveVital } from '@/lib/store';
import { settings } from '@/lib/settings';
import { fmtDate, daysBetween, likelyHotOutside } from '@/lib/time';
import { overrideData } from '@/lib/prenatal';
import { SessionRow } from '@/components/SessionRow';
import { SuppsTodayCard } from '@/components/SuppsTodayCard';
import { Squiggle, Zigzag, Triangle } from '@/components/Memphis';

function LoadChip({ load }: { load: string }) {
  const cls = load === 'High' ? 'chip-pink' : load === 'Moderate' ? 'chip-yellow' : 'chip-cyan';
  return <span class={`chip ${cls}`} data-testid="load-chip">{load}</span>;
}

export function PrenatalChip() {
  const c = ctx.value;
  if (!c.on) return null;
  return <span class="chip chip-purple" data-testid="trimester-chip">{c.trimester}{c.week !== null ? ` · ${c.week}w` : ''}</span>;
}

function StartDateCard({ title, next = false }: { title: string; next?: boolean }) {
  const [date, setDate] = useState(todayYmd.value);
  return (
    <div class="card stack" data-testid="start-date-card">
      <h3>{title}</h3>
      <p class="muted small">Pick the calendar day for Day 01. The app computes today's day in Phoenix time.</p>
      <input class="input" type="date" value={date} onInput={(e) => setDate((e.target as HTMLInputElement).value)} data-testid="start-date-input" />
      <button type="button" class="btn btn-primary btn-lg" data-testid="start-block" onClick={() => date && startBlock(date)}>{next ? `Start ${blockLabel((block.value?.n ?? 0) + 1)}` : 'Start Season 01'}</button>
    </div>
  );
}

export function Today() {
  const b = block.value;
  const n = dayN.value;
  const c = ctx.value;
  const s = settings.value;

  const exportWarn = (() => {
    if (!logs.value.length) return false;
    if (!s.lastExportAt) return true;
    return daysBetween(s.lastExportAt.slice(0, 10), todayYmd.value) > 7;
  })();

  if (!b) {
    return (
      <main class="screen grid-bg">
        <Header />
        <StartDateCard title="Set your start date" />
        <p class="muted small">{program.meta.orderWithinDay}</p>
      </main>
    );
  }
  if (n !== null && n < 1) {
    return (
      <main class="screen grid-bg">
        <Header />
        <div class="card"><h3>{blockLabel(b.n)} starts {fmtDate(b.startDate)}</h3><p class="muted small">{1 - n} day{1 - n === 1 ? '' : 's'} to go. Preview the plan in Schedule.</p><button type="button" class="btn" onClick={() => navigate('/schedule')}>Open Schedule</button></div>
      </main>
    );
  }
  if (n !== null && n > planLength.value) {
    return (
      <main class="screen grid-bg">
        <Header />
        <div class="card"><h3>{blockLabel(b.n)} complete</h3><p class="muted small">Past seasons stay in the Journal and Progress.</p></div>
        <StartDateCard title={`Start ${blockLabel(b.n + 1)}`} next />
      </main>
    );
  }

  const day = getDay(n!);
  const fnd = day.foundation === 'applied' ? 'Applied' : `Seq ${day.foundation}`;
  const heat = c.on && likelyHotOutside();
  const fueling = c.on ? (overrideData('fueling', c).text as string | undefined) : undefined;
  const today = todayYmd.value;
  const v = vitals.value.find((x) => x.date === today);

  return (
    <main class="screen grid-bg" data-testid="today" data-day={n}>
      <Header />
      <div class="row wrap" style="gap:8px">
        <span class="chip chip-outline">{blockLabel(b.n)}</span>
        <span class="chip chip-cyan" data-testid="day-chip">{dayLabel(n!)}</span>
        <span class="chip chip-outline">Week {day.week}</span>
        <LoadChip load={day.load} />
        <PrenatalChip />
        {isTaperDay(n!) && <span class="chip chip-cyan" data-testid="taper-chip">TAPER</span>}
      </div>
      <div class="muted small">{fmtDate(dateOfDay(n!)!)} · about {day.timeEstimate}</div>
      {c.on && s.providerLimits && <div class="banner caution" data-testid="provider-limits"><span><strong>My provider's limits:</strong> {s.providerLimits}</span></div>}
      {c.on && !s.clearanceDate && <div class="banner warn"><span>Prenatal Mode: set your provider-clearance date in Settings to unlock sessions.</span></div>}
      {heat && <div class="banner caution"><span>Likely above 85°F outside. Keep sessions indoors today.</span></div>}
      {exportWarn && <div class="banner warn" data-testid="export-warning"><span>It has been over 7 days since your last backup. Export your journal in Settings; iOS can evict on-device data.</span><button type="button" class="btn" style="min-height:40px" onClick={() => navigate('/settings')}>Export</button></div>}

      <section class="card active stack" data-testid="card-am">
        <Squiggle class="tr" />
        <div class="row between"><h3>WARM-UP</h3><span class="chip chip-muted">AM · fasted block</span></div>
        {day.am.map((r, i) => <SessionRow key={i} r={r} day={n!} slot="am" />)}
        {c.on && <div class="muted small">{fueling}</div>}
      </section>
      <section class="card stack" data-testid="card-main">
        <Zigzag class="tr" />
        <div class="row between"><h3>MAIN SET</h3><span class="chip chip-purple" data-testid="foundation-badge">Foundation {day.foundation === 'applied' ? 'applied day' : `${fnd} · ${day.foundationMode}`}</span></div>
        {day.main.map((r, i) => <SessionRow key={i} r={r} day={n!} slot="main" />)}
      </section>
      <section class="card stack" data-testid="card-pm">
        <Triangle class="tr" />
        <div class="row between"><h3>COOL-DOWN</h3><span class="chip chip-muted">PM · recovery</span></div>
        {day.pm.length ? day.pm.map((r, i) => <SessionRow key={i} r={r} day={n!} slot="pm" />) : <div class="muted small">Nothing scheduled. Post-meal walk and evening breaths.</div>}
      </section>

      <SuppsTodayCard />

      <section class="card stack" data-testid="habits">
        <h3>DAILY HABITS</h3>
        {program.habits.map((h) => {
          const on = habitDone(h.id);
          const hidden = c.on && h.id === 'coldShower' && !s.prenatalCoolShower;
          if (hidden) return null;
          return (
            <div key={h.id} class="row" style="gap:4px">
              <button type="button" class={`check grow ${on ? 'on' : ''}`} role="checkbox" aria-checked={on} onClick={() => toggleHabit(h.id)} data-testid={`habit-${h.id}`}>
                <span class="box" aria-hidden="true">{on ? '✓' : ''}</span>
                <span class="label">{c.on && h.id === 'coldShower' ? 'Cool shower cycle (optional)' : h.label}</span>
              </button>
              {h.sessionId && <button type="button" class="btn btn-icon" aria-label={`Run ${h.label}`} onClick={() => navigate(`/session/${h.sessionId}?day=${n}&slot=habit`)}>▶</button>}
            </div>
          );
        })}
      </section>

      <section class="card stack">
        <h3>MORNING CHECK</h3>
        <div class="row">
          <label class="field grow"><span class="small muted">Resting HR</span><input class="input" type="number" inputMode="numeric" value={v?.restingHr ?? ''} onChange={(e) => saveVital({ date: today, restingHr: Number((e.target as HTMLInputElement).value) || undefined, hrv: v?.hrv })} /></label>
          <label class="field grow"><span class="small muted">HRV</span><input class="input" type="number" inputMode="numeric" value={v?.hrv ?? ''} onChange={(e) => saveVital({ date: today, restingHr: v?.restingHr, hrv: Number((e.target as HTMLInputElement).value) || undefined })} /></label>
        </div>
        <div class="muted small">If resting HR is 7+ bpm above baseline or HRV is clearly down, swap today's intensity for the aerobic block and mobility.</div>
      </section>
    </main>
  );
}

function Header() {
  const s = settings.value;
  return (
    <div class="row between">
      <div class="wordmark">BOUNDLESS NEON</div>
      <button type="button" class="btn btn-icon btn-ghost" aria-label="Settings" onClick={() => navigate('/settings')}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></svg>
      </button>
      {s.displayName && <span class="sr-only">{s.displayName}</span>}
    </div>
  );
}
