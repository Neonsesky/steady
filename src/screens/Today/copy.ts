/**
 * Strings the shared microcopy file does not have yet (see STATUS.md Requests to W1d).
 * Same rules: sentence case, no exclamation marks, never shaming.
 */
export const todayCopy = {
  habitsTitle: 'Today\'s habits',
  stripTitle: 'Last 7 days',
  stripLabel: 'Your last seven days',
  openHabit: 'Details for {habit}',
  noteFrom: 'A note from {name}',
  dismiss: 'Dismiss',
  letterFrom: 'A letter from {name}',
  letterClose: 'Close',
  gentleReasonLabel: 'What kind of day is it?',
  beforeTitle: 'Your book opens {date}',
  beforeBody: 'Nothing to log yet. Take a look around, and come back on the day.',
  notStarted: 'Not started',
  exactSteps: 'Exact steps',
  exactPages: 'Exact pages',
  of: '{a} of {b}',
  dayLabel: 'Day {n}',
  capNote: 'That is the most one day can hold: {max}.',
  recoveryNote: 'A recovery workout is on your list today.',
};

export const fill = (s: string, vars: Record<string, string | number>): string =>
  s.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
