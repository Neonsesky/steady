export interface SealCopy {
  id: string;
  /** 2–3 words. */
  name: string;
  /** One line, shown once earned. */
  story: string;
  /** One line, shown while locked. */
  hint: string;
}

export const seals: SealCopy[] = [
  { id: 'first-steady', name: 'First pressing', story: 'Your first steady day, pressed flat and kept.', hint: 'Finish a steady day. Six of eight habits, or the minimums, will do.' },
  { id: 'seven-row', name: 'Seven leaves', story: 'A whole week of leaves, side by side.', hint: 'Seven steady days in a row.' },
  { id: 'fortnight', name: 'Fortnight fern', story: 'Fourteen days running. The fern unrolled one frond at a time.', hint: 'Fourteen steady days in a row.' },
  { id: 'thirty-strong', name: 'Thirty strong', story: 'A month of showing up, held together by small days.', hint: 'Thirty steady days in a row.' },
  { id: 'hydrated-week', name: 'Water lily', story: 'Seven full days of water. You have been floating on it.', hint: 'Hit your full water target seven days in a row.' },
  { id: 'early-riser', name: 'Early riser', story: 'Seven nights of proper sleep, and the mornings thanked you.', hint: 'Log full sleep seven nights in a row.' },
  { id: 'steps-100k', name: 'Hundred thousand', story: 'A hundred thousand steps, one pavement at a time.', hint: 'Walk 100,000 steps in total.' },
  { id: 'steps-500k', name: 'Long way round', story: 'Half a million steps. That is a trail, not a stroll.', hint: 'Walk 500,000 steps in total.' },
  { id: 'first-gentle', name: 'Soft day', story: 'You took a gentle day and still pressed the leaf. That is how this works.', hint: 'Turn on a gentle day and log at least two habits.' },
  { id: 'comeback', name: 'Welcome back', story: 'You came back after a missed day. The leaf was waiting.', hint: 'Return with a steady day right after a missed one.' },
  { id: 'second-wind', name: 'Second wind', story: 'Three times back, and not once did you start over.', hint: 'Come back after a miss three times.' },
  { id: 'bookworm', name: 'Pressed pages', story: 'Three hundred pages read, tucked between your other days.', hint: 'Read 300 pages in total.' },
  { id: 'glow-ritual', name: 'Glow ritual', story: 'Twenty evenings with the stone. Your face knows the route now.', hint: 'Finish 20 gua sha sessions.' },
  { id: 'ten-entries', name: 'Ten pages', story: 'Ten journal days, in your own handwriting, so to speak.', hint: 'Write 10 journal entries.' },
  { id: 'thirty-reflections', name: 'Thirty reflections', story: 'Thirty days you stopped and looked back. That takes a certain nerve.', hint: 'Write 30 journal entries.' },
  { id: 'perfect-day', name: 'Full bloom', story: 'Every habit, full version, one day. Frame it if you like.', hint: 'Do every habit at full level on one day.' },
  { id: 'perfect-week', name: 'Whole garden', story: 'Seven full days. The whole bed in flower.', hint: 'Seven full days in a row.' },
  { id: 'chapter-1', name: 'Roots taken', story: 'Chapter one done. You are planted.', hint: 'Complete days 1 to 15.' },
  { id: 'chapter-2', name: 'Rhythm found', story: 'Chapter two done. Same time, same cup, same you.', hint: 'Complete days 16 to 30.' },
  { id: 'chapter-3', name: 'Strength held', story: 'Chapter three done. The slump came and you kept walking.', hint: 'Complete days 31 to 45.' },
  { id: 'chapter-4', name: 'Bloom opened', story: 'Chapter four done. You are starting to like what you see.', hint: 'Complete days 46 to 60.' },
  { id: 'chapter-5', name: 'Steady kept', story: 'Chapter five done. Seventy-five days, all pressed.', hint: 'Complete days 61 to 75.' },
  { id: 'halfway', name: 'Halfway ground', story: 'Day 38, the middle of the book. You are standing on it.', hint: 'Reach day 38.' },
  { id: 'steady-level', name: 'Steady grove', story: 'You grew all the way to Steady. The grove is yours.', hint: 'Reach the Steady level at 5,300 XP.' },
];
