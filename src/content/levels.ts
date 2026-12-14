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
    sheet: { title: 'You are a Seed', body: 'The first stage. Nothing to see yet, and a lot happening below the surface.', button: 'Begin' },
  },
  {
    index: 1, name: 'Root', xp: 150,
    description: 'Out of sight, holding on, getting started.',
    sheet: { title: 'You have grown to Root', body: 'You have sent something down. Roots are why the rest can happen, so go easy on yourself while they set.', button: 'Keep going' },
  },
  {
    index: 2, name: 'Sprout', xp: 400,
    description: 'The first green, pushing up through the soil.',
    sheet: { title: 'You have grown to Sprout', body: 'Something green is showing. It is small and it is real, and it looks like a good habit from here.', button: 'Keep going' },
  },
  {
    index: 3, name: 'Leaf', xp: 800,
    description: 'Open to the light, catching what you need.',
    sheet: { title: 'You have grown to Leaf', body: 'You are taking in more than you spend now. Mornings are starting to feel a little different.', button: 'Keep going' },
  },
  {
    index: 4, name: 'Stem', xp: 1300,
    description: 'Upright and flexible, bending without breaking.',
    sheet: { title: 'You have grown to Stem', body: 'Taller, and steadier in the wind. The slump days are less frightening than they used to be.', button: 'Keep going' },
  },
  {
    index: 5, name: 'Bud', xp: 1900,
    description: 'Closed tight, almost ready to open.',
    sheet: { title: 'You have grown to Bud', body: 'Something is about to open. You are not rushing it, and it is coming anyway.', button: 'Keep going' },
  },
  {
    index: 6, name: 'Bloom', xp: 2600,
    description: 'Open, colourful, and happy to be seen.',
    sheet: { title: 'You have grown to Bloom', body: 'It opened. Look at what you have grown over all these days, and let yourself enjoy it.', button: 'Keep going' },
  },
  {
    index: 7, name: 'Grove', xp: 3400,
    description: 'Not one plant but a whole place now.',
    sheet: { title: 'You have grown to Grove', body: 'Your habits support each other, the way trees in a grove do. One bad day will not knock this over.', button: 'Keep going' },
  },
  {
    index: 8, name: 'Evergreen', xp: 4300,
    description: 'Green in every season, including this one.',
    sheet: { title: 'You have grown to Evergreen', body: 'Winter, summer, tired, busy. You keep going in all of them, and that is the whole trick.', button: 'Keep going' },
  },
  {
    index: 9, name: 'Steady', xp: 5300,
    description: 'The thing you were growing toward all along.',
    sheet: { title: 'You have grown to Steady', body: 'The top of the book. You did not get here with a perfect run. You got here by turning up, again and again.', button: 'Close the book' },
  },
];

export const levelCard = {
  title: 'Level',
  /** Tokens {xp} and {next} are replaced by the caller. */
  xpLine: '{xp} of {next} XP',
  maxLine: '{xp} XP, top of the book',
};
