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
  { id: 'first-steady', name: 'First pressing', story: 'Your first steady day, pressed flat and kept.', hint: 'Five of eight habits in one day.' },
  { id: 'seven-row', name: 'Seven leaves', story: 'A week of leaves, side by side.', hint: 'Keep your rhythm to 7.' },
  { id: 'fortnight', name: 'Fortnight fern', story: 'A rhythm of fourteen. The fern unrolled one frond at a time.', hint: 'Keep your rhythm to 14.' },
  { id: 'thirty-strong', name: 'Thirty strong', story: 'A rhythm of thirty, held together by small days.', hint: 'Keep your rhythm to 30.' },
  { id: 'hydrated-week', name: 'Water lily', story: 'Full water on seven days out of ten.', hint: 'Hit your full water target on 7 of any 10 days in a row.' },
  { id: 'early-riser', name: 'Early riser', story: 'Seven good nights within ten, and the mornings noticed.', hint: 'Log full sleep on 7 of any 10 nights in a row.' },
  { id: 'steps-100k', name: 'Hundred thousand', story: 'A hundred thousand steps, one pavement at a time.', hint: 'Walk 100,000 steps in total.' },
  { id: 'steps-500k', name: 'Long way round', story: 'Half a million steps. That is a trail.', hint: 'Walk 500,000 steps in total.' },
  { id: 'first-gentle', name: 'Soft day', story: 'You took a gentle day and still pressed the leaf.', hint: 'Turn on a gentle day and log at least two habits.' },
  { id: 'comeback', name: 'Welcome back', story: 'You came back after a missed day, and the leaf was waiting.', hint: 'Return after a day with nothing logged and no spare leaf.' },
  { id: 'second-wind', name: 'Second wind', story: 'Three times back. Each one counted.', hint: 'Come back after a missed day three times.' },
  { id: 'bookworm', name: 'Pressed pages', story: 'Three hundred pages read, tucked between your other days.', hint: 'Read 300 pages in total.' },
  { id: 'glow-ritual', name: 'Glow ritual', story: 'Twenty evenings with the stone. Your face knows the route now.', hint: 'Finish 20 gua sha sessions.' },
  { id: 'ten-entries', name: 'Ten pages', story: 'Ten journal days, in your own words.', hint: 'Write 10 journal entries.' },
  { id: 'thirty-reflections', name: 'Thirty reflections', story: 'Thirty journal days. Read the first one next to the last.', hint: 'Write 30 journal entries.' },
  { id: 'perfect-day', name: 'Full bloom', story: 'Every habit at the full version in one day.', hint: 'Do every habit at full level on one day.' },
  { id: 'perfect-week', name: 'Whole garden', story: 'Seven full days within ten. The bed is in flower.', hint: 'Do every habit fully on 7 of any 10 days in a row.' },
  { id: 'chapter-1', name: 'Roots taken', story: 'Chapter one done. You are planted.', hint: 'Press 9 of the 15 days in this chapter.' },
  { id: 'chapter-2', name: 'Rhythm found', story: 'Chapter two done. Same time, same cup, same you.', hint: 'Press 9 of the 15 days in this chapter.' },
  { id: 'chapter-3', name: 'Strength held', story: 'Chapter three done. The flat stretch came and you kept walking.', hint: 'Press 9 of the 15 days in this chapter.' },
  { id: 'chapter-4', name: 'Bloom opened', story: 'Chapter four done. You are starting to like what you see.', hint: 'Press 9 of the 15 days in this chapter.' },
  { id: 'chapter-5', name: 'Steady kept', story: 'Chapter five done. The book is full.', hint: 'Press 9 of the 15 days in this chapter.' },
  { id: 'halfway', name: 'Halfway ground', story: 'Day 38, the middle of the book. You are standing on it.', hint: 'Reach day 38.' },
  { id: 'steady-level', name: 'Steady grove', story: 'You grew all the way to Steady. The grove is yours.', hint: 'Reach the Steady level at 5,300 XP.' },
];
