export interface ChapterCopy {
  n: 1 | 2 | 3 | 4 | 5;
  name: string;
  /** Inclusive day range, e.g. [1, 15]. */
  days: [number, number];
  /** Two lines shown when the chapter opens. */
  intro: [string, string];
  /** Shown at the chapter review. */
  review: [string, string, string];
}

export const chapters: ChapterCopy[] = [
  {
    n: 1,
    name: 'Roots',
    days: [1, 15],
    intro: [
      'Fifteen days to plant your habits and find your baseline.',
      'Aim small. A tiny version every day adds up faster than a big one twice a week.',
    ],
    review: [
      'Which habit felt easiest, and why do you think that is?',
      'Which one did you need the minimum version for most?',
      'What is one small thing you want to do differently in chapter two?',
    ],
  },
  {
    n: 2,
    name: 'Rhythm',
    days: [16, 30],
    intro: [
      'Same habits, steadier hours. This chapter is about when, not how much.',
      'Notice what time of day each one fits, then protect that slot.',
    ],
    review: [
      'When in the day did you feel most like yourself?',
      'What changed about your sleep, and what helped?',
      'Which part of your routine would you keep even on a rough week?',
    ],
  },
  {
    n: 3,
    name: 'Strength',
    days: [31, 45],
    intro: [
      'Halfway, the novelty is gone and some days will feel flat.',
      'The minimum versions and gentle days are there for that.',
    ],
    review: [
      'What can your body do now that it could not on day 1?',
      'When the slump hit, what got you through the day?',
      'What do you want to say thank you to your body for?',
    ],
  },
  {
    n: 4,
    name: 'Bloom',
    days: [46, 60],
    intro: [
      'Fifteen days to enjoy what you have built and look at yourself kindly.',
      'Make room for what feels good, even when it is off the list.',
    ],
    review: [
      'What do you like about yourself now that you did not mention on day 1?',
      'What gave you real joy this chapter?',
      'Which habit has started to feel like part of you?',
    ],
  },
  {
    n: 5,
    name: 'Steady',
    days: [61, 75],
    intro: [
      'The last stretch. Nothing new, just the familiar things done with care.',
      'Think about what you want to carry into day 76 and beyond.',
    ],
    review: [
      'Who are you now compared with the woman who started?',
      'Which habits do you want to keep, and which do you want to change?',
      'What do you want the next month to look like?',
    ],
  },
];
