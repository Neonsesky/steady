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

I'm not asking for perfect days. Showing up a little is enough, even if that's ten minutes and a glass of water. I built it that way on purpose.

You already did the hard part today, which was deciding. After this it's Tuesday, then Wednesday, then Thursday.

One thing before you go. This app is going to get a bit of your attention every day now, and I'd like some too. If it ever starts eating into our time, close it and come find me. I want you showing up for yourself, and I hope you keep showing up for us too.

Go press your first leaf. I'll be around.

Nirsh`,
    draft: true,
  },
  {
    id: 'letter-day-15',
    unlock_day: 15,
    kind: 'milestone',
    comebackNumber: null,
    title: 'Fifteen leaves',
    body: `Shady,

Two weeks gone and the first row of the book is full. Go and look at it. I'll wait.

Nobody gets to day 15 on motivation. You get here by doing the plain version on mornings you didn't feel like it, and you've been doing that.

Chapter two is rhythm: same time, same cup. It's less exciting than chapter one and it suits you better.

Proud of you. Drink some water, then text me. I miss you a little when you're busy being disciplined.

Nirsh`,
    draft: true,
  },
  {
    id: 'letter-day-30',
    unlock_day: 30,
    kind: 'milestone',
    comebackNumber: null,
    title: 'One month',
    body: `Shady,

Thirty days. You spent a month on something on purpose.

Around now the newness wears off and the finish line is still a long way off. If it feels flat, use the minimum version or take a gentle day. Both count as pressed.

Chapter three is strength. Yours is already showing, mostly in places a scale can't reach.

A month of mornings for you. Can I have an evening? Put the phone down tonight and do something with me, just us. As far as I'm concerned, that counts as a gentle day.

See you on day 38.

Nirsh`,
    draft: true,
  },
  {
    id: 'letter-day-38',
    unlock_day: 38,
    kind: 'milestone',
    comebackNumber: null,
    title: 'Halfway',
    body: `Shady,

Halfway. I'm a little in awe, honestly.

Go back to the why you wrote on day 1 and read it out loud, in your own voice. Does it still fit? If it doesn't, change it. A reason that grows with you is worth more than one you keep defending.

Thirty-seven days behind you and thirty-seven ahead. The first half was the one where you had to believe it was possible.

Take a slow walk today with no steps target and look around.

Nirsh`,
    draft: true,
  },
  {
    id: 'letter-day-45',
    unlock_day: 45,
    kind: 'milestone',
    comebackNumber: null,
    title: 'Three rows pressed',
    body: `Shady,

Three rows, forty-five leaves. Roots, rhythm and strength are all in the book.

Somewhere along the way this stopped being "the challenge" and became "my morning". I think that was the point from the start.

Next is Bloom, the chapter about liking yourself a bit more. It sounds soft, and it's the hardest one. I think you're ready for it.

I'd like to be in that chapter. Leave a little room for me in it.

Nirsh`,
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

Fifteen days left. Keep it familiar: the easy version of everything is plenty. Let the last chapter be a victory lap that happens to include a workout.

You've changed more than the app can count. When you get a minute, read your day-1 answers next to your day-60 ones. I think you'll laugh, and then you might tear up a little.

Also, I've been very patient. Dinner this week, my treat, no step count.

Almost there.

Nirsh`,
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

Flip back through it. Each leaf is a day you chose yourself, the soft ones and the ones you saved with a minimum included. The book says it better than a speech would.

Thank you for letting me build this for you. Watching you use it has been the best part.

You kept showing up for yourself for 75 days. I hope you keep showing up for us like that too, on the plain days as well as the good ones. That's the only streak I care about.

The book stays, and so do I. Take a day off from tracking if you want one. Spend it with me.

Nirsh`,
    draft: true,
  },
  {
    id: 'letter-comeback-1',
    unlock_day: 0,
    kind: 'comeback',
    comebackNumber: 1,
    title: 'Good to see you',
    body: `Shady,

Yesterday's leaf is still there. Your days, seals and XP are all still here, and the rhythm only dipped a little. It never goes back to zero.

I wrote that rule into the app on purpose. A missed day is one day. Your 75 keeps counting, and the next leaf is the one that matters.

Do the small version today: a glass of water, a walk, one line in the journal. That's a good day.

Glad you're back.

Nirsh`,
    draft: true,
  },
  {
    id: 'letter-comeback-2',
    unlock_day: 0,
    kind: 'comeback',
    comebackNumber: 2,
    title: 'Back again',
    body: `Shady,

Second time back. I think this one counts for more than the first.

Anyone can start fresh on a morning when they feel great. Coming back on a flat morning, with the day looking a bit heavy, takes stubborn, quiet effort.

Keep today light. Pick the easiest version of each habit and tick it off. Tomorrow can be bigger.

And if you were away because you were with me, I'm not sorry about that at all.

Nirsh`,
    draft: true,
  },
  {
    id: 'letter-comeback-3',
    unlock_day: 0,
    kind: 'comeback',
    comebackNumber: 3,
    title: 'Third time back',
    body: `Shady,

Third time back. You left, you returned, and you're still on the same 75 days.

Habits grow out of people who return, a little less surprised each time. I'd rather have a book with three returns in it than one with a perfect run and nobody home.

Press today's leaf. Nobody needs an apology, me included.

Nirsh`,
    draft: true,
  },
  {
    id: 'letter-finished',
    unlock_day: 76,
    kind: 'finished',
    comebackNumber: null,
    title: 'After seventy-five',
    body: `Shady,

You're on the other side of it. Today may feel a bit strange, the way the morning after a long trip does.

My suggestion: keep the habits that feel like yours and loosen the ones that don't. Your book and all your seals stay here, and you can begin another 75 whenever you like, with the same gentle rules.

Rest first. Water, a walk, a good meal. Have the meal with me.

Thank you again for letting me be part of it.

Nirsh`,
    draft: true,
  },
];
