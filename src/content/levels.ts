export interface LevelCopy {
  /** 0..9, matches Progress.level. */
  index: number;
  name: string;
  /** XP needed to reach it. Mirrors SPEC §4 thresholds, for display only. */
  xp: number;
  /** One line shown on the level card. */
  description: string;
  /** Level-up sheet. */
  sheet: { title: string; body: string; button: string };
}

export const levels: LevelCopy[] = [
  {
    index: 0, name: 'Seed', xp: 0,
    description: 'Everything starts small and underground.',
    sheet: { title: 'You are a Seed', body: 'The first stage. Not much to see yet. Most of it is happening below the surface.', button: 'Begin' },
  },
  {
    index: 1, name: 'Root', xp: 150,
    description: 'Out of sight, holding on, getting started.',
    sheet: { title: 'You’ve grown to Root', body: 'You have sent something down. Roots are why the rest can happen, and they take time to set.', button: 'Keep going' },
  },
  {
    index: 2, name: 'Sprout', xp: 400,
    description: 'The first green, pushing up through the soil.',
    sheet: { title: 'You’ve grown to Sprout', body: 'Something green is showing. It is small, and it is real.', button: 'Keep going' },
  },
  {
    index: 3, name: 'Leaf', xp: 800,
    description: 'Open to the light, catching what you need.',
    sheet: { title: 'You’ve grown to Leaf', body: 'You are taking in more than you spend now. Mornings are starting to feel a little different.', button: 'Keep going' },
  },
  {
    index: 4, name: 'Stem', xp: 1300,
    description: 'Upright and flexible, bending without breaking.',
    sheet: { title: 'You’ve grown to Stem', body: 'Taller, and steadier in the wind. A slump day is easier to get through now.', button: 'Keep going' },
  },
  {
    index: 5, name: 'Bud', xp: 1900,
    description: 'Closed tight, almost ready to open.',
    sheet: { title: 'You’ve grown to Bud', body: 'Something is about to open. You have been patient with it, and it is nearly ready.', button: 'Keep going' },
  },
  {
    index: 6, name: 'Bloom', xp: 2600,
    description: 'Open, colourful, and happy to be seen.',
    sheet: { title: 'You’ve grown to Bloom', body: 'It opened. Look at what these days have grown.', button: 'Keep going' },
  },
  {
    index: 7, name: 'Grove', xp: 3400,
    description: 'A whole place now, more than one plant.',
    sheet: { title: 'You’ve grown to Grove', body: 'Your habits hold each other up, so a quiet day leaves the grove standing.', button: 'Keep going' },
  },
  {
    index: 8, name: 'Evergreen', xp: 4300,
    description: 'Green in every season, including this one.',
    sheet: { title: 'You’ve grown to Evergreen', body: 'Tired weeks, busy weeks, travel weeks. You have logged through all of them.', button: 'Keep going' },
  },
  {
    index: 9, name: 'Steady', xp: 5300,
    description: 'The thing you were growing toward all along.',
    sheet: { title: 'You’ve grown to Steady', body: 'Some of these days were perfect and some were a minimum. All of them are in the book.', button: 'Close the book' },
  },
];

export const levelCard = {
  title: 'Level',
  /** Tokens {xp} and {next} are replaced by the caller. */
  xpLine: '{xp} of {next} XP',
  maxLine: '{xp} XP, top of the book',
};
