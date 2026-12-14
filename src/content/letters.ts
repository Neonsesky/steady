export type LetterKind = 'milestone' | 'comeback' | 'finished';

export interface Letter {
  id: string;
  /** Day she opens it. 0 = comeback letters (unlocked by the Nth comeback, see `comebackNumber`), 76 = after the challenge is finished. */
  unlock_day: number;
  kind: LetterKind;
  /** 1, 2 or 3 for comeback letters, otherwise null. */
  comebackNumber: 1 | 2 | 3 | null;
  title: string;
  body: string;
  /** Written by the build, to be replaced by Nirsh's own words in the Sheet. */
  draft: true;
}

export const letters: Letter[] = [
  {
    id: 'letter-day-01',
    unlock_day: 1,
    kind: 'milestone',
    comebackNumber: null,
    title: 'Before you start',
    body: `Shady,

I made you a small garden. Seventy-five leaves, all empty, all yours.

I'm not asking for perfect days. I'm asking for days where you show up a little, even if it's ten minutes and a glass of water. That counts here. I built it that way on purpose.

Today you already did the hard part, which was deciding. The rest is just Tuesday, then Wednesday, then Thursday.

Go press your first leaf. I'll be around.

N`,
    draft: true,
  },
  {
    id: 'letter-day-15',
    unlock_day: 15,
    kind: 'milestone',
    comebackNumber: null,
    title: 'Fifteen leaves',
    body: `Shady,

Two weeks gone and the first row of the book is full. Go look at it. I'll wait.

You know what I noticed? Nobody gets to day 15 by feeling motivated every morning. You get here by doing the boring version on the mornings you didn't want to. That's the real skill, and you have it now.

Chapter two is about rhythm. Less hero stuff, more "same time, same cup". It's less exciting and much better for you.

Proud of you. Drink some water.

N`,
    draft: true,
  },
  {
    id: 'letter-day-30',
    unlock_day: 30,
    kind: 'milestone',
    comebackNumber: null,
    title: 'One month',
    body: `Shady,

Thirty days. Whatever else is true, you did a month of something on purpose.

The slump usually shows up around now. The newness has worn off and the finish line isn't visible yet. If you feel it, that's the plan working, not you failing. Use the minimum version. Take a gentle day if you need one. Both count.

Chapter three is about strength. Yours is already showing, in places you can't see on a scale.

See you on day 38.

N`,
    draft: true,
  },
  {
    id: 'letter-day-38',
    unlock_day: 38,
    kind: 'milestone',
    comebackNumber: null,
    title: 'Halfway',
    body: `Shady,

Halfway. I'm a little bit in awe, honestly.

Go back to your why on day 1 and read it out loud. Not the app version, your voice. Does it still fit? If it doesn't, change it. A reason that grows is better than one you keep defending.

Thirty-seven days behind you, thirty-seven ahead. You've already done the harder half, because the first half is where you had to believe it.

Take a slow walk today. No steps target. Just look around.

N`,
    draft: true,
  },
  {
    id: 'letter-day-45',
    unlock_day: 45,
    kind: 'milestone',
    comebackNumber: null,
    title: 'Three rows pressed',
    body: `Shady,

Three rows. Forty-five leaves. Roots, rhythm and strength, all in the book.

Something easy to miss: you have been doing this long enough that it has stopped being "the challenge" and started being "my morning". I think that was the point all along.

Next up is Bloom. It's the chapter about liking yourself a bit more, which sounds soft and is actually the hardest one. I think you're ready.

N`,
    draft: true,
  },
  {
    id: 'letter-day-60',
    unlock_day: 60,
    kind: 'milestone',
    comebackNumber: null,
    title: 'Fifteen to go',
    body: `Shady,

Sixty. That's a lot of leaves.

Fifteen days left, and this is the part where people either coast or quietly stop. Do neither. Do the easy, familiar version of everything, and let the last chapter be a victory lap that happens to include a workout.

You've changed more than the app counts. Look at your day-1 answers and your day-60 answers side by side when you get a minute. I think you'll laugh, and then you might tear up a little.

Almost there.

N`,
    draft: true,
  },
  {
    id: 'letter-day-75',
    unlock_day: 75,
    kind: 'milestone',
    comebackNumber: null,
    title: 'Day seventy-five',
    body: `Shady,

You did it. Seventy-five days, five rows, one full book.

The book says it better than a speech would. Flip back through it. Every leaf is a day you chose yourself on purpose, including the soft ones and the ones you saved with a minimum.

Thank you for letting me build this for you. Seeing you use it has been the best part.

This isn't the end. The book stays, and so do I. Take a day off from tracking if you want one. You have earned it.

N`,
    draft: true,
  },
  {
    id: 'letter-comeback-1',
    unlock_day: 0,
    kind: 'comeback',
    comebackNumber: 1,
    title: 'Good to see you',
    body: `Shady,

Yesterday's leaf is still there. Nothing got erased and nothing got reset.

I put a rule in this app on purpose: a missed day is just a day. Your 75 keeps counting, your seals stay, your XP stays. The only thing that matters is the next one, and you're already here for it.

Do the small version today. Water, a walk, one line in the journal. Then call it a win, because it is.

Glad you're back.

N`,
    draft: true,
  },
  {
    id: 'letter-comeback-2',
    unlock_day: 0,
    kind: 'comeback',
    comebackNumber: 2,
    title: 'Again, and that is fine',
    body: `Shady,

Second time back. I want you to know I think this one counts for more than the first.

Anyone can start fresh when they feel great. Coming back on a flat morning, with the whole day looking a little heavy, is harder, and it takes a lot of stubborn, quiet effort.

Take today lighter than usual. Pick the easiest version of each habit and tick them off. Tomorrow can be bigger.

N`,
    draft: true,
  },
  {
    id: 'letter-comeback-3',
    unlock_day: 0,
    kind: 'comeback',
    comebackNumber: 3,
    title: 'Third time',
    body: `Shady,

Three comebacks. Some people would call those three stumbles.

I count them as three times you chose to keep going when stopping was easier. Habits don't form from perfect streaks. They form from people who return, again and again, a little less surprised each time.

That makes you very good at this.

Press today's leaf, and don't apologise to anyone. Not me, not the app.

N`,
    draft: true,
  },
  {
    id: 'letter-finished',
    unlock_day: 76,
    kind: 'finished',
    comebackNumber: null,
    title: 'After seventy-five',
    body: `Shady,

You're on the other side of it. I hope today feels a bit strange, in a good way, like the morning after a long trip.

Here's my suggestion. Keep the habits that feel like yours and loosen the ones that don't. Your book and all your seals stay right here, and you can begin another 75 whenever you like, with the same gentle rules.

No rush. Rest first. Water, a walk, a good meal.

And thank you again for letting me be part of it.

N`,
    draft: true,
  },
];
