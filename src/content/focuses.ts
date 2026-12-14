export type FocusHabit = 'sleep' | 'water' | 'steps' | 'move' | 'nourish' | 'guasha' | 'read' | 'journal';

export interface Focus {
  id: string;
  habit: FocusHabit;
  title: string;
  /** One line on why it is worth a week. */
  why: string;
}

export const focuses: Focus[] = [
  { id: 'sleep-in-bed-by-23', habit: 'sleep', title: 'In bed by 23:00', why: 'A steady bedtime does more for your sleep than a long lie-in.' },
  { id: 'sleep-screens-off', habit: 'sleep', title: 'Phone down 30 minutes before bed', why: 'Your eyes and brain get a head start on winding down.' },
  { id: 'sleep-same-wake', habit: 'sleep', title: 'Same wake-up time all week', why: 'A fixed wake time anchors the rest of your day.' },

  { id: 'water-before-coffee', habit: 'water', title: 'Water before coffee', why: 'A glass first means the day starts ahead on its target.' },
  { id: 'water-bottle-desk', habit: 'water', title: 'Bottle in sight all day', why: 'You drink what you can see, so put it on your desk.' },
  { id: 'water-with-meals', habit: 'water', title: 'A glass with every meal', why: 'Three anchors in the day, and half your target is done.' },

  { id: 'steps-after-lunch', habit: 'steps', title: 'Ten-minute walk after lunch', why: 'Short and easy, and it steadies the afternoon slump.' },
  { id: 'steps-extra-walk', habit: 'steps', title: 'One extra walk a day', why: 'Another walk is the quickest way to finish 10,000 steps.' },
  { id: 'steps-phone-calls', habit: 'steps', title: 'Take calls on your feet', why: 'Free steps, hidden inside things you already do.' },

  { id: 'move-same-time', habit: 'move', title: 'Move at the same time every day', why: 'A fixed slot beats willpower, because you stop deciding.' },
  { id: 'move-stretch-ten', habit: 'move', title: 'Ten minutes of stretching on rest days', why: 'Rest days stay active, and tomorrow feels lighter.' },
  { id: 'move-warm-up', habit: 'move', title: 'Warm up properly, every time', why: 'Five minutes of warm-up keeps you training longer.' },

  { id: 'nourish-protein-breakfast', habit: 'nourish', title: 'Protein at breakfast', why: 'It keeps you full and takes the edge off mid-morning snacking.' },
  { id: 'nourish-cook-once', habit: 'nourish', title: 'Cook one proper meal a day', why: 'Even one meal that you made yourself changes how the day feels.' },
  { id: 'nourish-slow-down', habit: 'nourish', title: 'Eat one meal without a screen', why: 'You notice when you are full, and the food tastes better.' },

  { id: 'guasha-same-hour', habit: 'guasha', title: 'Gua sha at the same hour', why: 'Tie it to brushing your teeth and you will not forget it.' },
  { id: 'guasha-full-routine', habit: 'guasha', title: 'The full five minutes, five nights', why: 'Five slow evenings is a ritual, not just a task.' },
  { id: 'guasha-with-music', habit: 'guasha', title: 'Gua sha with one favourite song', why: 'A song gives the routine a start and an end.' },

  { id: 'read-ten-pages', habit: 'read', title: 'Ten pages before bed', why: 'A page-count is easier to hit than a time limit.' },
  { id: 'read-book-by-bed', habit: 'read', title: 'Book on the pillow', why: 'If it is within reach, you will pick it up.' },
  { id: 'read-commute', habit: 'read', title: 'Read in the waiting gaps', why: 'The queue, the lift, the kettle. They add up to a chapter.' },

  { id: 'journal-morning-line', habit: 'journal', title: 'One line first thing', why: 'Writing before your phone catches the thought before it fades.' },
  { id: 'journal-gratitude-three', habit: 'journal', title: 'Three specific good things', why: 'Specific beats general: a smell, a joke, a seat in the sun.' },
  { id: 'journal-evening-close', habit: 'journal', title: 'Close the day on paper', why: 'Writing it down helps your head let go of it.' },
];
