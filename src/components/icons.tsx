/**
 * Equipment and session-type icons (same set as boundless-ops): one file, one line style (24px grid, 2px stroke, round caps and
 * joins, no fill), coloured with currentColor so they follow both themes. Nothing loads from the network.
 *
 * Source: Tabler Icons v3.54.0 outline set, MIT licence (c) 2020-2026 Paweł Kuna, paths copied in.
 * Tabler has no kettlebell, rower or elliptical, so those three are drawn here in the same style.
 */
const PATHS = {
  /* Tabler `barbell` */
  barbell: ['M2 12h1', 'M6 8h-2a1 1 0 0 0 -1 1v6a1 1 0 0 0 1 1h2', 'M6 7v10a1 1 0 0 0 1 1h1a1 1 0 0 0 1 -1v-10a1 1 0 0 0 -1 -1h-1a1 1 0 0 0 -1 1', 'M9 12h6', 'M15 7v10a1 1 0 0 0 1 1h1a1 1 0 0 0 1 -1v-10a1 1 0 0 0 -1 -1h-1a1 1 0 0 0 -1 1', 'M18 8h2a1 1 0 0 1 1 1v6a1 1 0 0 1 -1 1h-2', 'M22 12h-1'],
  /* Tabler `dumbbell` */
  dumbbell: ['M7.026 9.61l-.95 -4.18a2 2 0 0 1 1.95 -2.43h8a2 2 0 0 1 2 2.43l-1 4.2', 'M9.026 17.001h6', 'M18.906 20.06a7.92 7.92 0 0 0 1 -5.33a8 8 0 1 0 -14.77 5.33a2 2 0 0 0 1.71 .94h10.36a2 2 0 0 0 1.7 -.94'],
  /* drawn for this app, same 24px grid and 2px round stroke */
  kettlebell: ['M9 9.8v-2.8a3 3 0 0 1 6 0v2.8', 'M6 15a6 6 0 1 0 12 0a6 6 0 1 0 -12 0'],
  /* Tabler `bike` */
  bike: ['M2 18a3 3 0 1 0 6 0a3 3 0 0 0 -6 0', 'M16 18a3 3 0 1 0 6 0a3 3 0 0 0 -6 0', 'M12 19v-4l-3 -3l5 -4l2 3h3', 'M13.007 5a2 2 0 1 0 4 0a2 2 0 1 0 -4 0'],
  /* drawn for this app, same 24px grid and 2px round stroke */
  rower: ['M16 6a1 1 0 1 0 2 0a1 1 0 1 0 -2 0', 'M3 15.5a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0', 'M15 17l2 -7l-5 2.5l-4 2', 'M15 17l-3.5 -1l-2 3', 'M4 20h17'],
  /* drawn for this app, same 24px grid and 2px round stroke */
  elliptical: ['M3 17a3 3 0 1 0 6 0a3 3 0 1 0 -6 0', 'M6 17h6', 'M19 21v-12l-2 -3', 'M14 21l-1 -16h-2.5', 'M9 21h12'],
  /* Tabler `treadmill` */
  treadmill: ['M10 3a1 1 0 1 0 2 0a1 1 0 0 0 -2 0', 'M3 14l4 1l.5 -.5', 'M12 18v-3l-3 -2.923l.75 -5.077', 'M6 10v-2l4 -1l2.5 2.5l2.5 .5', 'M21 22a1 1 0 0 0 -1 -1h-16a1 1 0 0 0 -1 1', 'M18 21l1 -11l2 -1'],
  /* Tabler `run` */
  run: ['M11.007 5a2 2 0 1 0 4 0a2 2 0 1 0 -4 0', 'M4 17l5 1l.75 -1.5', 'M15 21v-4l-4 -3l1 -6', 'M7 12v-3l5 -1l3 3l3 1'],
  /* Tabler `walk` */
  walk: ['M12 4a1 1 0 1 0 2 0a1 1 0 1 0 -2 0', 'M7 21l3 -4', 'M16 21l-2 -4l-3 -3l1 -6', 'M6 12l2 -3l4 -1l3 3l3 1'],
  /* Tabler `swimming` */
  swim: ['M15 9a1 1 0 1 0 2 0a1 1 0 1 0 -2 0', 'M6 11l4 -2l3.5 3l-1.5 2', 'M3 16.75a2.4 2.4 0 0 0 1 .25a2.4 2.4 0 0 0 2 -1a2.4 2.4 0 0 1 2 -1a2.4 2.4 0 0 1 2 1a2.4 2.4 0 0 0 2 1a2.4 2.4 0 0 0 2 -1a2.4 2.4 0 0 1 2 -1a2.4 2.4 0 0 1 2 1a2.4 2.4 0 0 0 2 1a2.4 2.4 0 0 0 1 -.25'],
  /* Tabler `stretching-2` */
  bodyweight: ['M6.5 21l3.5 -5', 'M5 11l7 -2', 'M16 21l-4 -7v-5l7 -4', 'M9.007 6a2 2 0 1 0 4 0a2 2 0 1 0 -4 0'],
  /* Tabler `stretching` */
  mobility: ['M15 5a1 1 0 1 0 2 0a1 1 0 1 0 -2 0', 'M5 20l5 -.5l1 -2', 'M18 20v-5h-5.5l2.5 -6.5l-5.5 1l1.5 2'],
  /* Tabler `yoga` */
  yoga: ['M4 20h4l1.5 -3', 'M17 20l-1 -5h-5l1 -7', 'M4 10l4 -1l4 -1l4 1.5l4 1.5', 'M10.007 5a2 2 0 1 0 4 0a2 2 0 1 0 -4 0'],
  /* Tabler `flame` */
  heat: ['M12 10.941c2.333 -3.308 .167 -7.823 -1 -8.941c0 3.395 -2.235 5.299 -3.667 6.706c-1.43 1.408 -2.333 3.294 -2.333 5.588c0 3.704 3.134 6.706 7 6.706c3.866 0 7 -3.002 7 -6.706c0 -1.712 -1.232 -4.403 -2.333 -5.588c-2.084 3.353 -3.257 3.353 -4.667 2.235'],
  /* drawn for this app, same 24px grid and 2px round stroke: two sweat drops, set beside the flame */
  sweat: ['M8 3.5c-2.2 3.2 -3.3 5 -3.3 6.5a3.3 3.3 0 0 0 6.6 0c0 -1.5 -1.1 -3.3 -3.3 -6.5z', 'M16.5 11c-1.8 2.6 -2.7 4 -2.7 5.3a2.7 2.7 0 0 0 5.4 0c0 -1.3 -.9 -2.7 -2.7 -5.3z'],
  /* drawn for this app, same 24px grid and 2px round stroke: three ice shards, set beside the snowflake */
  shards: ['M4 20l2.5 -8l3 8z', 'M10 20l3 -16l3.5 16z', 'M17.5 20l1.5 -6l2.5 6z'],
  /* Tabler `snowflake` */
  cold: ['M10 4l2 1l2 -1', 'M12 2v6.5l3 1.72', 'M17.928 6.268l.134 2.232l1.866 1.232', 'M20.66 7l-5.629 3.25l.01 3.458', 'M19.928 14.268l-1.866 1.232l-.134 2.232', 'M20.66 17l-5.629 -3.25l-2.99 1.738', 'M14 20l-2 -1l-2 1', 'M12 22v-6.5l-3 -1.72', 'M6.072 17.732l-.134 -2.232l-1.866 -1.232', 'M3.34 17l5.629 -3.25l-.01 -3.458', 'M4.072 9.732l1.866 -1.232l.134 -2.232', 'M3.34 7l5.629 3.25l2.99 -1.738'],
  /* Tabler `temperature-snow` */
  contrast: ['M4 13.5a4 4 0 1 0 4 0v-8.5a2 2 0 1 0 -4 0v8.5', 'M4 9h4', 'M14.75 4l1 2h2.25', 'M17 4l-3 5l2 3', 'M20.25 10l-1.25 2l1.25 2', 'M22 12h-6l-2 3', 'M18 18h-2.25l-1 2', 'M17 20l-3 -5h-1', 'M12 9l2.088 .008'],
  /* Tabler `wind` */
  breath: ['M5 8h8.5a2.5 2.5 0 1 0 -2.34 -3.24', 'M3 12h15.5a2.5 2.5 0 1 1 -2.34 3.24', 'M4 16h5.5a2.5 2.5 0 1 1 -2.34 3.24'],
  /* Tabler `moon` */
  recovery: ['M12 3c.132 0 .263 0 .393 0a7.5 7.5 0 0 0 7.92 12.446a9 9 0 1 1 -8.313 -12.454l0 .008'],
  /* Tabler `circle-dot` */
  default: ['M11 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0', 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0'],
} as const;

export type IconName = keyof typeof PATHS;
export const ICON_NAMES = Object.keys(PATHS) as IconName[];

/**
 * The one lookup table. Keys, most specific first: "session:variant", a Tabata movement id,
 * a session id, or a plain equipment name. Anything unmatched gets the default icon.
 */
export const ICON_FOR: Record<string, IconName> = {
  // Tabata movements (session A)
  bike: 'bike', rower: 'rower', treadmill: 'treadmill', kbSwings: 'kettlebell',
  burpees: 'bodyweight', mtnClimbers: 'bodyweight', jumpingJacks: 'bodyweight', squats: 'bodyweight', marching: 'bodyweight', stepBacks: 'bodyweight',
  // Sessions
  A: 'bodyweight', B: 'mobility', C: 'bodyweight', D: 'swim', E: 'mobility', F: 'barbell',
  'G:G1': 'elliptical', G: 'run', H: 'bike', I: 'heat', J: 'contrast', K: 'yoga', L: 'run',
  // Prenatal replacements
  easyAerobic: 'bike', coolStretch: 'yoga', lukewarmShower: 'breath',
  // Protocols
  coldShower: 'cold', coldImmersion: 'cold', sauna: 'heat', plunge: 'cold', fastedCardio: 'walk', lightMovement: 'walk', postMealWalk: 'walk', decompression: 'breath',
  // Equipment names
  barbell: 'barbell', dumbbell: 'dumbbell', kettlebell: 'kettlebell', elliptical: 'elliptical', run: 'run',
  walk: 'walk', swim: 'swim', bodyweight: 'bodyweight', mobility: 'mobility', yoga: 'yoga', recovery: 'recovery',
};

/** Icon for a session (and its variant, e.g. the Tabata movement or sprint preset), or a plain equipment name. */
export function iconFor(id: string, variant?: string | null): IconName {
  return (variant ? ICON_FOR[`${id}:${variant}`] ?? ICON_FOR[variant] : undefined) ?? ICON_FOR[id] ?? 'default';
}

/** Decorative: always sits next to the text it illustrates, never replaces it. */
export function Icon({ name, size = 22 }: { name: IconName; size?: number }) {
  return (
    <svg class="icon" data-icon={name} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      {PATHS[name].map((d) => <path key={d} d={d} />)}
    </svg>
  );
}
