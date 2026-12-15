/**
 * Specimen copy: the plate labels for every pressed species. Nirsh's voice, short, a little funny.
 * The Sheet's Specimens tab (id, day, name, latin, description) overrides any of this when connected.
 * Latin names are invented on purpose.
 */
import type { Rarity, SpecimenText } from 'src/core/specimens';

export const specimens: SpecimenText[] = [
  // Chapter 1, Roots: common
  { id: 'bay', name: 'Bay leaf', latin: 'Folium patiens', description: 'Goes into the pot at the start and gets no credit. The stew would taste of nothing without it.' },
  { id: 'mint', name: 'Mint', latin: 'Mentha reviviscens', description: 'Impossible to kill, which is why it lives in its own pot. You have that quality too.' },
  { id: 'sage', name: 'Sage', latin: 'Salvia sedens', description: 'The leaf this whole app is coloured after. Grey-green, a bit furry, quietly useful.' },
  { id: 'willow', name: 'Willow', latin: 'Salix flectens', description: 'Bends in every wind and is still standing in the morning. Good policy for a Tuesday.' },
  { id: 'lemon', name: 'Lemon leaf', latin: 'Folium citri lenis', description: 'Crush it between your fingers and the whole room wakes up. Same effect as your first coffee, less spilling.' },
  { id: 'clover', name: 'Clover', latin: 'Trifolium humile', description: 'Three leaves, no fuss. The four-leaf one gets the fame but this is the one that grows everywhere.' },
  // Chapter 2, Rhythm: uncommon
  { id: 'fern', name: 'Fern frond', latin: 'Pteris ordinata', description: 'Every little leaflet follows the same pattern as the one before. That is all a rhythm is.' },
  { id: 'ginkgo', name: 'Ginkgo', latin: 'Ginkgo antiqua', description: 'Older than the dinosaurs and still sprouting fans in city car parks. Unbothered.' },
  { id: 'olive', name: 'Olive sprig', latin: 'Olea pacifica', description: 'Silver on one side, green on the other. It takes decades to give fruit and nobody has ever rushed it.' },
  { id: 'eucalyptus', name: 'Eucalyptus coin', latin: 'Eucalyptus nummularia', description: 'Round little coins in a row. Koalas eat it and then sleep for twenty hours, so rest counts.' },
  { id: 'rosemary', name: 'Rosemary', latin: 'Rosmarinus constans', description: 'Smells like a roast chicken from three streets away. Also supposedly good for memory, so remember this one.' },
  { id: 'lavender', name: 'Lavender', latin: 'Lavandula quieta', description: 'Purple in real life. Pressed, it goes grey and keeps smelling like a drawer in your grandmother\'s house.' },
  // Chapter 3, Strength: uncommon+
  { id: 'oak', name: 'Oak', latin: 'Quercus robusta', description: 'Slow, wide, deeply rooted. Took about a hundred years to get this good at it.' },
  { id: 'maple', name: 'Maple', latin: 'Acer rubescens', description: 'Five points and a very good autumn. Always looks like it has somewhere nice to be.' },
  { id: 'monstera', name: 'Monstera', latin: 'Monstera perforata', description: 'Cuts holes in itself so the wind passes through without tearing it. Smart. Very houseplant.' },
  { id: 'fig', name: 'Fig leaf', latin: 'Ficus modesta', description: 'Famously used for covering up. Also, one big leaf can shade a whole sandwich.' },
  { id: 'ivy', name: 'Ivy', latin: 'Hedera tenax', description: 'Climbs one small hold at a time and is on the roof by Thursday.' },
  { id: 'birch', name: 'Birch', latin: 'Betula luminosa', description: 'First tree back after a fire. Small toothed leaf, white bark, no drama.' },
  // Chapter 4, Bloom: rare
  { id: 'cherry', name: 'Cherry blossom', latin: 'Prunus fugax', description: 'Lasts about a week, and people travel across the world to stand under it. You are worth the trip too.' },
  { id: 'pansy', name: 'Pansy', latin: 'Viola cogitans', description: 'Has a small face and clear opinions. I think this one would have thoughts about my driving.' },
  { id: 'cornflower', name: 'Cornflower', latin: 'Centaurea caelestis', description: 'The blue that is hardest to find in a garden. It turns up in wheat fields and nobody planted it.' },
  { id: 'jasmine', name: 'Jasmine', latin: 'Jasminum vespertinum', description: 'Smells strongest at dusk, so go and stand near it around seven. I will come with you.' },
  { id: 'chamomile', name: 'Chamomile', latin: 'Matricaria placida', description: 'A tiny daisy that has been putting people to sleep for thousands of years. A tea with a very good record.' },
  { id: 'rose', name: 'Rose petal', latin: 'Rosa lenta', description: 'One petal is enough. You do not need the whole bouquet to know someone was thinking of you.' },
  // Chapter 5, Steady: rare, foil edge
  { id: 'goldmaple', name: 'Gold maple', latin: 'Acer aureum', description: 'An ordinary maple leaf that was in the right light at the right moment. Nobody argues with it.' },
  { id: 'silverfern', name: 'Silver fern', latin: 'Cyathea argentea', description: 'Silver underneath, so it glows when it is turned over. The side nobody sees is the good one.' },
  { id: 'desertrose', name: 'Desert rose', latin: 'Adenium resiliens', description: 'Blooms in dry ground with almost no water, which is more than I can say for me before ten a.m.' },
  { id: 'lotus', name: 'Lotus', latin: 'Nelumbo serena', description: 'Grows out of mud and comes up clean. The leaves shed water like it is nothing.' },
  { id: 'edelweiss', name: 'Edelweiss', latin: 'Leontopodium altum', description: 'Grows on mountain ledges where almost nothing else does. People used to climb for it. You climbed.' },
  { id: 'goldginkgo', name: 'Golden ginkgo', latin: 'Ginkgo aurata', description: 'Every ginkgo drops all its leaves in a single day, all at once, in gold. A tidy ending.' },
  // Specials: very rare, fixed days
  { id: 'sp-sprout', name: 'Day-one sprout', latin: 'Germen initium', description: 'Two leaves and a lot of nerve. You started, and that was the hard part.' },
  { id: 'sp-clover4', name: 'Four-leaf clover', latin: 'Trifolium fortunatum', description: 'One week in. People look for these for years and you grew yours on purpose.' },
  { id: 'sp-roots', name: 'Roots', latin: 'Radix constans', description: 'End of chapter one. Most of what you have built so far is underground where nobody can see it, which is where it should be.' },
  { id: 'sp-moonflower', name: 'Moonflower', latin: 'Ipomoea lunaris', description: 'Opens at night. Day 21 is also the one where, I am told, a habit starts being a habit.' },
  { id: 'sp-acorn', name: 'Acorn', latin: 'Glans promissa', description: 'Hard to crack, small enough to lose, and there is a whole oak inside. Thirty days in.' },
  { id: 'sp-halfway', name: 'Halfway leaf', latin: 'Folium medium', description: 'Day 38 is the middle. One half still green, the other half already gold.' },
  { id: 'sp-fiddlehead', name: 'Fiddlehead', latin: 'Pteridium crescens', description: 'A fern that has not unrolled yet. Day 50 and still in the middle of opening.' },
  { id: 'sp-rosehip', name: 'Rosehip', latin: 'Rosa persistens', description: 'What the rose makes after the petals are gone. It stays on the branch all winter.' },
  { id: 'sp-honesty', name: 'Honesty', latin: 'Lunaria sincera', description: 'Papery silver pods you can see straight through. A flower named for telling the truth, so tell me how you actually are.' },
  { id: 'sp-crown', name: 'Laurel crown', latin: 'Laurus perfecta', description: 'Day 75. Wear it to dinner. I am booking the table and you are not allowed to bring your phone.' },
];

/**
 * Just-ours leaves (the couple's references) go here, or on the Sheet's Specimens tab. Each needs a
 * `day` that is not a special day. Empty until Nirsh fills them in.
 */
export const ours: SpecimenText[] = [];

export const rarityWord: Record<Rarity, string> = {
  common: 'Common',
  uncommon: 'Uncommon',
  rare: 'Rare',
  'very-rare': 'Very rare',
};

export const specimenCopy = {
  fieldGuide: 'Field guide',
  fieldGuideLink: 'Field guide · {n} of {total}',
  fieldGuideHelp: 'Every leaf this book can hold. You find one by pressing a day.',
  fieldGuideTitle: 'Field guide',
  foundCount: '{n} of {total} found',
  filterAll: 'All',
  filterSpecial: 'Very rare',
  unfoundName: '?',
  unfoundHint: 'Found in chapter {n}, {name}',
  unfoundSpecial: 'Waits for a special day',
  unfoundOurs: 'A private one',
  unfoundOursHint: 'Only the two of you know where this one grows',
  rareOne: 'A rare one',
  rareOneLine: 'A rare one. Look at the gold.',
  waited: 'It waited for you',
  waitedLine: 'From day {n}. It waited for you.',
  pressedOn: 'Pressed on day {n} · {date}',
  alsoPressed: 'Also pressed today',
  sheetTitle: 'Specimen',
  dayDetails: 'Day details',
  specialHint: 'A special day',
  chapterWord: 'Chapter {n}',
  cellFound: 'pressed: {name}',
  cellWaiting: 'a rare leaf is waiting',
  todayPressed: 'Pressed: {name}',
  todayRare: 'A rare one: {name}',
  keepLooking: 'Not found yet',
} as const;
