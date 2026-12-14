export interface JournalPrompt {
  id: string; // p01..p75
  day: number; // 1..75
  chapter: 1 | 2 | 3 | 4 | 5;
  text: string;
}

// Chapter themes: 1 Roots (why, baselines, small wins), 2 Rhythm (routines, energy, sleep),
// 3 Strength (body, resilience, slumps), 4 Bloom (confidence, self-image, joy),
// 5 Steady (identity, who she is becoming, after day 75).
export const prompts: JournalPrompt[] = [
  // Chapter 1: Roots
  { id: 'p01', day: 1, chapter: 1, text: 'Finish this sentence: I picked these 75 days because...' },
  { id: 'p02', day: 2, chapter: 1, text: 'What does a good morning look like for you? Describe the first hour, as it would really happen.' },
  { id: 'p03', day: 3, chapter: 1, text: 'Three things your body did for you today without being asked.' },
  { id: 'p04', day: 4, chapter: 1, text: 'Where are you starting from? Write down your sleep, your water and your energy as they really are right now. No fixing.' },
  { id: 'p05', day: 5, chapter: 1, text: 'What is the smallest version of each habit that you would still be proud of on a bad day?' },
  { id: 'p06', day: 6, chapter: 1, text: 'Think of a habit you kept up once for longer than you expected. What made it easy?' },
  { id: 'p07', day: 7, chapter: 1, text: 'One week down. Name the easiest habit this week and the one that pushed back.' },
  { id: 'p08', day: 8, chapter: 1, text: 'Who is the first person you would tell about this, and what would you say?' },
  { id: 'p09', day: 9, chapter: 1, text: 'What time of day do you feel most like yourself? Write what usually happens around then.' },
  { id: 'p10', day: 10, chapter: 1, text: 'Finish this sentence: In three months I would love to notice that...' },
  { id: 'p11', day: 11, chapter: 1, text: 'List three tiny wins from the last few days. Counting your water bottle is allowed.' },
  { id: 'p12', day: 12, chapter: 1, text: 'What usually gets in the way of a plan like this one? Write it down so it has less room to surprise you.' },
  { id: 'p13', day: 13, chapter: 1, text: 'Pick one corner of your home that helps you do these habits. What is in it?' },
  { id: 'p14', day: 14, chapter: 1, text: 'Two weeks. Reread your why from day 1. Does it still sound like you, or does it want an edit?' },
  { id: 'p15', day: 15, chapter: 1, text: 'Finish this sentence: The thing I would tell day-1 me is...' },

  // Chapter 2: Rhythm
  { id: 'p16', day: 16, chapter: 2, text: 'Go through yesterday from alarm to lights out. Where did it run smoothly and where did it snag?' },
  { id: 'p17', day: 17, chapter: 2, text: 'What is the one thing that, when you do it first, makes the rest of the day easier?' },
  { id: 'p18', day: 18, chapter: 2, text: 'Rate your energy at 9 am, 2 pm and 8 pm. What do you think moved it?' },
  { id: 'p19', day: 19, chapter: 2, text: 'What does your phone do to the last half hour of your night? Be honest, nobody is checking.' },
  { id: 'p20', day: 20, chapter: 2, text: 'Finish this sentence: I sleep best when...' },
  { id: 'p21', day: 21, chapter: 2, text: 'Three things that go with your morning coffee or tea, and one you could add.' },
  { id: 'p22', day: 22, chapter: 2, text: 'Which habit feels automatic now? Which one still takes a conversation with yourself?' },
  { id: 'p23', day: 23, chapter: 2, text: 'Describe your ideal evening wind-down in five steps. Then pick one to do tonight.' },
  { id: 'p24', day: 24, chapter: 2, text: 'When do you hit the afternoon wall, and what usually helps? A walk, a snack, water, a window?' },
  { id: 'p25', day: 25, chapter: 2, text: 'What is a routine from your childhood or your family that you still like?' },
  { id: 'p26', day: 26, chapter: 2, text: 'Write down the day of the week that is hardest to stay on track. What is special about it?' },
  { id: 'p27', day: 27, chapter: 2, text: 'Finish this sentence: I feel most rested when I...' },
  { id: 'p28', day: 28, chapter: 2, text: 'List three things you could stop doing that would give you back ten minutes.' },
  { id: 'p29', day: 29, chapter: 2, text: 'Which habit do you do for other people, and which one for yourself? Is the balance right?' },
  { id: 'p30', day: 30, chapter: 2, text: 'A month. What does your rhythm look like now compared with day 1? Be specific about hours, not feelings.' },

  // Chapter 3: Strength
  { id: 'p31', day: 31, chapter: 3, text: 'What can your body do today that surprised you a month ago? Pick something small and physical.' },
  { id: 'p32', day: 32, chapter: 3, text: 'Finish this sentence: Strong, to me, means...' },
  { id: 'p33', day: 33, chapter: 3, text: 'Where in your body do you feel today? A heavy leg, a loose shoulder, a stiff neck. Describe it plainly.' },
  { id: 'p34', day: 34, chapter: 3, text: 'Write about a time you got through something harder than a workout. What did you lean on?' },
  { id: 'p35', day: 35, chapter: 3, text: 'Three foods that made you feel good after you ate them, not just while.' },
  { id: 'p36', day: 36, chapter: 3, text: 'What does your body ask for on a tired day? A nap, a stretch, a long shower? Write the honest answer.' },
  { id: 'p37', day: 37, chapter: 3, text: 'You are close to halfway. What would you like to be easier by day 75?' },
  { id: 'p38', day: 38, chapter: 3, text: 'Halfway. Look back at your day-1 why. What would you add to it now?' },
  { id: 'p39', day: 39, chapter: 3, text: 'If your motivation took a day off, what would carry you through it? A person, a song, a routine, a promise?' },
  { id: 'p40', day: 40, chapter: 3, text: 'Finish this sentence: On a slump day, the kindest thing I can do for myself is...' },
  { id: 'p41', day: 41, chapter: 3, text: 'Name one exercise you used to dodge and how it feels now.' },
  { id: 'p42', day: 42, chapter: 3, text: 'Six weeks. List three ways you have shown up when you did not feel like it.' },
  { id: 'p43', day: 43, chapter: 3, text: 'What is something your body does that you have never thanked it for?' },
  { id: 'p44', day: 44, chapter: 3, text: 'Describe the best workout you have done in this challenge. Where were you, what did it feel like at the end?' },
  { id: 'p45', day: 45, chapter: 3, text: 'Finish this sentence: I am stronger than I was because...' },

  // Chapter 4: Bloom
  { id: 'p46', day: 46, chapter: 4, text: 'Describe yourself in three sentences the way a good friend would. Underline the ones you actually believe.' },
  { id: 'p47', day: 47, chapter: 4, text: 'What is one thing you like about how you look today? Not the whole picture, just one detail.' },
  { id: 'p48', day: 48, chapter: 4, text: 'Finish this sentence: I feel most like myself when...' },
  { id: 'p49', day: 49, chapter: 4, text: 'List three compliments you have received lately that you brushed off. Write them down properly this time.' },
  { id: 'p50', day: 50, chapter: 4, text: 'What did you wear today and how did it feel? Write about one outfit you would happily wear again.' },
  { id: 'p51', day: 51, chapter: 4, text: 'What small thing gave you a flash of joy this week? A smell, a song, a joke, a cup.' },
  { id: 'p52', day: 52, chapter: 4, text: 'Is there something you want to try that you keep calling silly? Write what it is and what the first step would be.' },
  { id: 'p53', day: 53, chapter: 4, text: 'What would you say to a friend who spoke about herself the way you did last week?' },
  { id: 'p54', day: 54, chapter: 4, text: 'Three people who make you feel easy around them, and what they do.' },
  { id: 'p55', day: 55, chapter: 4, text: 'Finish this sentence: Something about me that I used to hide and now like is...' },
  { id: 'p56', day: 56, chapter: 4, text: 'Plan a joyful hour for this weekend. Where, with whom, what snack?' },
  { id: 'p57', day: 57, chapter: 4, text: 'Write down one decision you made recently that you are proud of. It does not need to be big.' },
  { id: 'p58', day: 58, chapter: 4, text: 'What has gua sha or your evening routine taught you about slowing down?' },
  { id: 'p59', day: 59, chapter: 4, text: 'Describe your face in the mirror this morning, kindly. What do you notice that is new?' },
  { id: 'p60', day: 60, chapter: 4, text: 'Sixty days. Finish this sentence: The part of me that has grown the most is...' },

  // Chapter 5: Steady
  { id: 'p61', day: 61, chapter: 5, text: 'Who is the woman doing these habits every day? Write about her like you are introducing her to a friend.' },
  { id: 'p62', day: 62, chapter: 5, text: 'Which habits would you keep even if nobody ever saw the app?' },
  { id: 'p63', day: 63, chapter: 5, text: 'Finish this sentence: I used to think consistency meant...' },
  { id: 'p64', day: 64, chapter: 5, text: 'What did a missed day teach you that a perfect day could not?' },
  { id: 'p65', day: 65, chapter: 5, text: 'Ten days left. List three things you want to do before day 75.' },
  { id: 'p66', day: 66, chapter: 5, text: 'What would you tell a friend who is about to start her own 75 days?' },
  { id: 'p67', day: 67, chapter: 5, text: 'Which of your habits has changed the most from how you first set it? Why did you change it?' },
  { id: 'p68', day: 68, chapter: 5, text: 'Finish this sentence: What I want my mornings to look like a year from now is...' },
  { id: 'p69', day: 69, chapter: 5, text: 'Name something you now do without thinking that took effort on day 1.' },
  { id: 'p70', day: 70, chapter: 5, text: 'Five days to go. What are you most looking forward to, and what are you quietly nervous about?' },
  { id: 'p71', day: 71, chapter: 5, text: 'Write a short note to the you who will wake up on day 76. What should she know?' },
  { id: 'p72', day: 72, chapter: 5, text: 'Which habit do you want to turn up a notch after this, and which do you want to keep exactly as it is?' },
  { id: 'p73', day: 73, chapter: 5, text: 'Three people who watched you do this, even from the side. What would you like to thank them for?' },
  { id: 'p74', day: 74, chapter: 5, text: 'Finish this sentence: The thing I am proudest of, apart from the day count, is...' },
  { id: 'p75', day: 75, chapter: 5, text: 'Day 75. Write down who you are today, and one promise to her for the next month.' },
];
