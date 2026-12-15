/**
 * 75 Steady backend: Google Apps Script web app bound to the "75 Steady" Sheet.
 * Contract: PROTOCOL.md (SPEC §5). Paste this file into Extensions → Apps Script (see SETUP.md).
 * Run setup() once, then deploy as a Web app (Execute as: Me, Access: Anyone).
 */

// ───────────── reminder messages ─────────────
// Nirsh: edit these lines freely. The calendar notification title is one line from the list, picked at random
// (never one of the last 4 used for that slot). Keep lines under ~70 characters so they fit a lock screen.
var REMINDERS = {
  morning: [
    'Good morning, Shady. Day {day} of 75. One small thing first',
    'Morning, my love. Day {day}. Water, then the rest can follow',
    "Day {day} is waiting by the window. Open it when you're ready",
    'Nirsh says: start small today, Shady. Day {day} of 75',
    'Morning check-in. Day {day}. Showing up is the whole job',
    "A new leaf for day {day}. Let's press it, my darling",
    'Day {day}. Be gentle, be steady. I am proud of you',
    "Sleepy is allowed. Day {day} still counts when it's small"
  ],
  evening: [
    'Evening, Shady. Tick off what you did. The rest can wait',
    'Close the day, my love. A minimum counts, a gentle day counts',
    "How did day {day} go? Log it, then rest. You've earned it",
    'Nirsh checking in: leaf for day {day} pressed yet?',
    'Small evening ritual: log, journal, lights low',
    'Whatever happened today, the leaf is still there. Log it',
    'Quick look at day {day} before bed, my sweetheart',
    "Almost bedtime. Three good things, then you're done"
  ]
};

var VERSION = '1.0.0';

// Optional: choose your own passphrase instead of a generated one. Put 24+ characters between the quotes,
// run setup(), then clear it again so the passphrase only lives in Script properties.
var PRESET_KEY = '';

var MIN_KEY_LEN = 24;        // refuse to serve with a shorter APP_KEY
var MAX_FAILS = 10;          // wrong keys allowed per window
var FAIL_WINDOW_MS = 3600000;
var LOCK_MS = 3600000;       // lockout length once MAX_FAILS is reached
var MAX_BODY = 1048576;      // 1 MB
var MAX_OPS = 100;           // push batch size
var CAL_NAME = '75 Steady';
var TAG_KEY = 'steady75';
var TAG_KIND = 'steady75_kind';
var APP_URL = 'https://neonsesky.github.io/steady/#/today';
var EVENT_MINUTES = 15;
var HORIZON_DAYS = 7;        // how many days ahead events are created (the 8am refresh tops this up)
var CHALLENGE_DAYS = 75;
var MEMORY = 4;
var DAY_MS = 86400000;

// Column types: s text, n nullable number, N number (empty = 0), b boolean, j JSON text, d date text.
// A tab's FIRST column in `key` order is its identity. Columns the app doesn't know about are never touched.
var SCHEMA = {
  Habits: { key: 'id', stamped: true, cols: [['id', 's'], ['name', 's'], ['icon', 's'], ['kind', 's'], ['unit', 's'], ['fullTarget', 'N'], ['minTarget', 'N'], ['fullLabel', 's'], ['minLabel', 's'], ['order', 'N'], ['archived', 'b'], ['gentleKeep', 'b'], ['updated_at', 's'], ['deleted', 'b'], ['server_updated_at', 's']] },
  Logs: { key: 'id', stamped: true, cols: [['id', 's'], ['date', 'd'], ['habitId', 's'], ['value', 'N'], ['level', 's'], ['note', 's'], ['updated_at', 's'], ['deleted', 'b'], ['server_updated_at', 's']] },
  Days: { key: 'date', stamped: true, cols: [['date', 'd'], ['gentle', 'b'], ['gentleReason', 's'], ['focusDone', 'b'], ['mood', 'n'], ['energy', 'n'], ['updated_at', 's'], ['deleted', 'b'], ['server_updated_at', 's']] },
  Workouts: { key: 'id', stamped: true, cols: [['id', 's'], ['date', 'd'], ['type', 's'], ['routineId', 's'], ['minutes', 'N'], ['effort', 'n'], ['note', 's'], ['updated_at', 's'], ['deleted', 'b'], ['server_updated_at', 's']] },
  Body: { key: 'id', stamped: true, cols: [['id', 's'], ['date', 'd'], ['weightKg', 'n'], ['waistCm', 'n'], ['hipsCm', 'n'], ['chestCm', 'n'], ['armCm', 'n'], ['thighCm', 'n'], ['note', 's'], ['updated_at', 's'], ['deleted', 'b'], ['server_updated_at', 's']] },
  Journal: { key: 'date', stamped: true, cols: [['date', 'd'], ['promptId', 's'], ['answer', 's'], ['gratitude', 'j'], ['updated_at', 's'], ['deleted', 'b'], ['server_updated_at', 's']] },
  Notes: { key: 'id', stamped: true, cols: [['id', 's'], ['text', 's'], ['from', 's'], ['created_at', 's'], ['dismissed', 'b'], ['updated_at', 's'], ['deleted', 'b'], ['server_updated_at', 's']] },
  Letters: { key: 'id', stamped: false, cols: [['id', 's'], ['unlock_day', 'N'], ['kind', 's'], ['title', 's'], ['body', 's']] },
  Specimens: { key: 'id', stamped: false, cols: [['id', 's'], ['day', 'N'], ['name', 's'], ['latin', 's'], ['description', 's']] },
  Settings: { key: 'key', stamped: false, cols: [['key', 's'], ['value', 's'], ['updated_at', 's'], ['server_updated_at', 's']] },
  Log: { key: '', stamped: false, cols: [['timestamp', 's'], ['action', 's'], ['detail', 's']] }
};
var TAB_ORDER = ['Habits', 'Logs', 'Days', 'Workouts', 'Body', 'Journal', 'Notes', 'Letters', 'Specimens', 'Settings', 'Log'];
// push op kind → tab
var KIND_TAB = { habit: 'Habits', log: 'Logs', day: 'Days', workout: 'Workouts', body: 'Body', journal: 'Journal', note: 'Notes' };
// pull response field → tab
var PULL_FIELDS = [['habits', 'Habits'], ['logs', 'Logs'], ['days', 'Days'], ['workouts', 'Workouts'], ['body', 'Body'], ['journal', 'Journal'], ['notes', 'Notes']];
var HAND_ID_TABS = { Habits: 1, Workouts: 1, Body: 1, Notes: 1 };

// LETTERS_SEED_BEGIN (generated from letters.seed.json by `node apps-script/inline-letters.mjs`; do not edit by hand)
var LETTERS_SEED = [
  {
    "id": "letter-day-01",
    "unlock_day": 1,
    "kind": "milestone",
    "title": "Before you start",
    "body": "Shady,\n\nI made you a small garden. Seventy-five leaves, all empty, all yours.\n\nI'm not asking for perfect days. I'm asking for days where you show up a little, even if it's ten minutes and a glass of water. That counts here. I built it that way on purpose.\n\nToday you already did the hard part, which was deciding. The rest is just Tuesday, then Wednesday, then Thursday.\n\nGo press your first leaf. I'll be around.\n\nN"
  },
  {
    "id": "letter-day-15",
    "unlock_day": 15,
    "kind": "milestone",
    "title": "Fifteen leaves",
    "body": "Shady,\n\nTwo weeks gone and the first row of the book is full. Go look at it. I'll wait.\n\nYou know what I noticed? Nobody gets to day 15 by feeling motivated every morning. You get here by doing the boring version on the mornings you didn't want to. That's the real skill, and you have it now.\n\nChapter two is about rhythm. Less hero stuff, more \"same time, same cup\". It's less exciting and much better for you.\n\nProud of you. Drink some water.\n\nN"
  },
  {
    "id": "letter-day-30",
    "unlock_day": 30,
    "kind": "milestone",
    "title": "One month",
    "body": "Shady,\n\nThirty days. Whatever else is true, you did a month of something on purpose.\n\nThe slump usually shows up around now. The newness has worn off and the finish line isn't visible yet. If you feel it, that's the plan working, not you failing. Use the minimum version. Take a gentle day if you need one. Both count.\n\nChapter three is about strength. Yours is already showing, in places you can't see on a scale.\n\nSee you on day 38.\n\nN"
  },
  {
    "id": "letter-day-38",
    "unlock_day": 38,
    "kind": "milestone",
    "title": "Halfway",
    "body": "Shady,\n\nHalfway. I'm a little bit in awe, honestly.\n\nGo back to your why on day 1 and read it out loud. Not the app version, your voice. Does it still fit? If it doesn't, change it. A reason that grows is better than one you keep defending.\n\nThirty-seven days behind you, thirty-seven ahead. You've already done the harder half, because the first half is where you had to believe it.\n\nTake a slow walk today. No steps target. Just look around.\n\nN"
  },
  {
    "id": "letter-day-45",
    "unlock_day": 45,
    "kind": "milestone",
    "title": "Three rows pressed",
    "body": "Shady,\n\nThree rows. Forty-five leaves. Roots, rhythm and strength, all in the book.\n\nSomething easy to miss: you have been doing this long enough that it has stopped being \"the challenge\" and started being \"my morning\". I think that was the point all along.\n\nNext up is Bloom. It's the chapter about liking yourself a bit more, which sounds soft and is actually the hardest one. I think you're ready.\n\nN"
  },
  {
    "id": "letter-day-60",
    "unlock_day": 60,
    "kind": "milestone",
    "title": "Fifteen to go",
    "body": "Shady,\n\nSixty. That's a lot of leaves.\n\nFifteen days left, and this is the part where people either coast or quietly stop. Do neither. Do the easy, familiar version of everything, and let the last chapter be a victory lap that happens to include a workout.\n\nYou've changed more than the app counts. Look at your day-1 answers and your day-60 answers side by side when you get a minute. I think you'll laugh, and then you might tear up a little.\n\nAlmost there.\n\nN"
  },
  {
    "id": "letter-day-75",
    "unlock_day": 75,
    "kind": "milestone",
    "title": "Day seventy-five",
    "body": "Shady,\n\nYou did it. Seventy-five days, five rows, one full book.\n\nThe book says it better than a speech would. Flip back through it. Every leaf is a day you chose yourself on purpose, including the soft ones and the ones you saved with a minimum.\n\nThank you for letting me build this for you. Seeing you use it has been the best part.\n\nThis isn't the end. The book stays, and so do I. Take a day off from tracking if you want one. You have earned it.\n\nN"
  },
  {
    "id": "letter-comeback-1",
    "unlock_day": 0,
    "kind": "comeback",
    "title": "Good to see you",
    "body": "Shady,\n\nYesterday's leaf is still there. Nothing got erased and nothing got reset.\n\nI put a rule in this app on purpose: a missed day is just a day. Your 75 keeps counting, your seals stay, your XP stays. The only thing that matters is the next one, and you're already here for it.\n\nDo the small version today. Water, a walk, one line in the journal. Then call it a win, because it is.\n\nGlad you're back.\n\nN"
  },
  {
    "id": "letter-comeback-2",
    "unlock_day": 0,
    "kind": "comeback",
    "title": "Again, and that is fine",
    "body": "Shady,\n\nSecond time back. I want you to know I think this one counts for more than the first.\n\nAnyone can start fresh when they feel great. Coming back on a flat morning, with the whole day looking a little heavy, is harder, and it takes a lot of stubborn, quiet effort.\n\nTake today lighter than usual. Pick the easiest version of each habit and tick them off. Tomorrow can be bigger.\n\nN"
  },
  {
    "id": "letter-comeback-3",
    "unlock_day": 0,
    "kind": "comeback",
    "title": "Third time",
    "body": "Shady,\n\nThree comebacks. Some people would call those three stumbles.\n\nI count them as three times you chose to keep going when stopping was easier. Habits don't form from perfect streaks. They form from people who return, again and again, a little less surprised each time.\n\nThat makes you very good at this.\n\nPress today's leaf, and don't apologise to anyone. Not me, not the app.\n\nN"
  },
  {
    "id": "letter-finished",
    "unlock_day": 76,
    "kind": "finished",
    "title": "After seventy-five",
    "body": "Shady,\n\nYou're on the other side of it. I hope today feels a bit strange, in a good way, like the morning after a long trip.\n\nHere's my suggestion. Keep the habits that feel like yours and loosen the ones that don't. Your book and all your seals stay right here, and you can begin another 75 whenever you like, with the same gentle rules.\n\nNo rush. Rest first. Water, a walk, a good meal.\n\nAnd thank you again for letting me be part of it.\n\nN"
  }
];
// LETTERS_SEED_END

// SPECIMENS_SEED_BEGIN (generated from src/content/specimens.ts by `node apps-script/inline-specimens.mjs`; do not edit by hand)
var SPECIMENS_SEED = [
  {
    "id": "bay",
    "day": 0,
    "name": "Bay leaf",
    "latin": "Folium patiens",
    "description": "Goes into the pot at the start and gets no credit. The stew would taste of nothing without it."
  },
  {
    "id": "mint",
    "day": 0,
    "name": "Mint",
    "latin": "Mentha reviviscens",
    "description": "Impossible to kill, which is why it lives in its own pot. You have that quality too."
  },
  {
    "id": "sage",
    "day": 0,
    "name": "Sage",
    "latin": "Salvia sedens",
    "description": "The leaf this whole app is coloured after. Grey-green, a bit furry, quietly useful."
  },
  {
    "id": "willow",
    "day": 0,
    "name": "Willow",
    "latin": "Salix flectens",
    "description": "Bends in every wind and is still standing in the morning. Good policy for a Tuesday."
  },
  {
    "id": "lemon",
    "day": 0,
    "name": "Lemon leaf",
    "latin": "Folium citri lenis",
    "description": "Crush it between your fingers and the whole room wakes up. Same effect as your first coffee, less spilling."
  },
  {
    "id": "clover",
    "day": 0,
    "name": "Clover",
    "latin": "Trifolium humile",
    "description": "Three leaves, no fuss. The four-leaf one gets the fame but this is the one that grows everywhere."
  },
  {
    "id": "fern",
    "day": 0,
    "name": "Fern frond",
    "latin": "Pteris ordinata",
    "description": "Every little leaflet follows the same pattern as the one before. That is all a rhythm is."
  },
  {
    "id": "ginkgo",
    "day": 0,
    "name": "Ginkgo",
    "latin": "Ginkgo antiqua",
    "description": "Older than the dinosaurs and still sprouting fans in city car parks. Unbothered."
  },
  {
    "id": "olive",
    "day": 0,
    "name": "Olive sprig",
    "latin": "Olea pacifica",
    "description": "Silver on one side, green on the other. It takes decades to give fruit and nobody has ever rushed it."
  },
  {
    "id": "eucalyptus",
    "day": 0,
    "name": "Eucalyptus coin",
    "latin": "Eucalyptus nummularia",
    "description": "Round little coins in a row. Koalas eat it and then sleep for twenty hours, so rest counts."
  },
  {
    "id": "rosemary",
    "day": 0,
    "name": "Rosemary",
    "latin": "Rosmarinus constans",
    "description": "Smells like a roast chicken from three streets away. Also supposedly good for memory, so remember this one."
  },
  {
    "id": "lavender",
    "day": 0,
    "name": "Lavender",
    "latin": "Lavandula quieta",
    "description": "Purple in real life. Pressed, it goes grey and keeps smelling like a drawer in your grandmother's house."
  },
  {
    "id": "oak",
    "day": 0,
    "name": "Oak",
    "latin": "Quercus robusta",
    "description": "Slow, wide, deeply rooted. Took about a hundred years to get this good at it."
  },
  {
    "id": "maple",
    "day": 0,
    "name": "Maple",
    "latin": "Acer rubescens",
    "description": "Five points and a very good autumn. Always looks like it has somewhere nice to be."
  },
  {
    "id": "monstera",
    "day": 0,
    "name": "Monstera",
    "latin": "Monstera perforata",
    "description": "Cuts holes in itself so the wind passes through without tearing it. Smart. Very houseplant."
  },
  {
    "id": "fig",
    "day": 0,
    "name": "Fig leaf",
    "latin": "Ficus modesta",
    "description": "Famously used for covering up. Also, one big leaf can shade a whole sandwich."
  },
  {
    "id": "ivy",
    "day": 0,
    "name": "Ivy",
    "latin": "Hedera tenax",
    "description": "Climbs one small hold at a time and is on the roof by Thursday."
  },
  {
    "id": "birch",
    "day": 0,
    "name": "Birch",
    "latin": "Betula luminosa",
    "description": "First tree back after a fire. Small toothed leaf, white bark, no drama."
  },
  {
    "id": "cherry",
    "day": 0,
    "name": "Cherry blossom",
    "latin": "Prunus fugax",
    "description": "Lasts about a week, and people travel across the world to stand under it. You are worth the trip too."
  },
  {
    "id": "pansy",
    "day": 0,
    "name": "Pansy",
    "latin": "Viola cogitans",
    "description": "Has a small face and clear opinions. I think this one would have thoughts about my driving."
  },
  {
    "id": "cornflower",
    "day": 0,
    "name": "Cornflower",
    "latin": "Centaurea caelestis",
    "description": "The blue that is hardest to find in a garden. It turns up in wheat fields and nobody planted it."
  },
  {
    "id": "jasmine",
    "day": 0,
    "name": "Jasmine",
    "latin": "Jasminum vespertinum",
    "description": "Smells strongest at dusk, so go and stand near it around seven. I will come with you."
  },
  {
    "id": "chamomile",
    "day": 0,
    "name": "Chamomile",
    "latin": "Matricaria placida",
    "description": "A tiny daisy that has been putting people to sleep for thousands of years. A tea with a very good record."
  },
  {
    "id": "rose",
    "day": 0,
    "name": "Rose petal",
    "latin": "Rosa lenta",
    "description": "One petal is enough. You do not need the whole bouquet to know someone was thinking of you."
  },
  {
    "id": "goldmaple",
    "day": 0,
    "name": "Gold maple",
    "latin": "Acer aureum",
    "description": "An ordinary maple leaf that was in the right light at the right moment. Nobody argues with it."
  },
  {
    "id": "silverfern",
    "day": 0,
    "name": "Silver fern",
    "latin": "Cyathea argentea",
    "description": "Silver underneath, so it glows when it is turned over. The side nobody sees is the good one."
  },
  {
    "id": "desertrose",
    "day": 0,
    "name": "Desert rose",
    "latin": "Adenium resiliens",
    "description": "Blooms in dry ground with almost no water, which is more than I can say for me before ten a.m."
  },
  {
    "id": "lotus",
    "day": 0,
    "name": "Lotus",
    "latin": "Nelumbo serena",
    "description": "Grows out of mud and comes up clean. The leaves shed water like it is nothing."
  },
  {
    "id": "edelweiss",
    "day": 0,
    "name": "Edelweiss",
    "latin": "Leontopodium altum",
    "description": "Grows on mountain ledges where almost nothing else does. People used to climb for it. You climbed."
  },
  {
    "id": "goldginkgo",
    "day": 0,
    "name": "Golden ginkgo",
    "latin": "Ginkgo aurata",
    "description": "Every ginkgo drops all its leaves in a single day, all at once, in gold. A tidy ending."
  },
  {
    "id": "sp-sprout",
    "day": 1,
    "name": "Day-one sprout",
    "latin": "Germen initium",
    "description": "Two leaves and a lot of nerve. You started, and that was the hard part. I love you, and I was already proud on day one."
  },
  {
    "id": "sp-clover4",
    "day": 7,
    "name": "Four-leaf clover",
    "latin": "Trifolium fortunatum",
    "description": "One week in. People look for these for years and you grew yours on purpose. Luck is the least of what I love about you."
  },
  {
    "id": "sp-roots",
    "day": 15,
    "name": "Roots",
    "latin": "Radix constans",
    "description": "End of chapter one. Most of what you have built so far is underground where nobody can see it, which is where it should be. I am down there with you, holding the torch."
  },
  {
    "id": "sp-moonflower",
    "day": 21,
    "name": "Moonflower",
    "latin": "Ipomoea lunaris",
    "description": "Opens at night. Day 21 is also the one where, I am told, a habit starts being a habit. I love you in the daylight too, for the record."
  },
  {
    "id": "sp-acorn",
    "day": 30,
    "name": "Acorn",
    "latin": "Glans promissa",
    "description": "Hard to crack, small enough to lose, and there is a whole oak inside. Thirty days in. I love you, and I would have picked you out of the whole oak."
  },
  {
    "id": "sp-halfway",
    "day": 38,
    "name": "Halfway leaf",
    "latin": "Folium medium",
    "description": "Day 38 is the middle. One half still green, the other half already gold. I love you at both ends of it."
  },
  {
    "id": "sp-fiddlehead",
    "day": 50,
    "name": "Fiddlehead",
    "latin": "Pteridium crescens",
    "description": "A fern that has not unrolled yet. Day 50 and still in the middle of opening. Take as long as you like, I love the slow bits."
  },
  {
    "id": "sp-rosehip",
    "day": 60,
    "name": "Rosehip",
    "latin": "Rosa persistens",
    "description": "What the rose makes after the petals are gone. It stays on the branch all winter. So do I. I love you."
  },
  {
    "id": "sp-honesty",
    "day": 66,
    "name": "Honesty",
    "latin": "Lunaria sincera",
    "description": "Papery silver pods you can see straight through. A flower named for telling the truth, so tell me how you actually are. I love you either way."
  },
  {
    "id": "sp-crown",
    "day": 75,
    "name": "Laurel crown",
    "latin": "Laurus perfecta",
    "description": "Day 75. Wear it to dinner. I am booking the table and you are not allowed to bring your phone. I love you. Save me the seat next to yours."
  },
  {
    "id": "lily",
    "day": 18,
    "name": "Lily leaf",
    "latin": "Lilium dilecta",
    "description": "A long green leaf holding up the only flower in the house. The leaf is the part that does the work, same as you. I love you."
  },
  {
    "id": "mallathon",
    "day": 26,
    "name": "Mallathon leaf",
    "latin": "Folium ambulatorium",
    "description": "Six malls, six early alarms, some very silly step counts and one patch each. Easily the most fun I have had being tired. Sew this one on. Love you."
  },
  {
    "id": "spacers",
    "day": 34,
    "name": "Spacers leaf",
    "latin": "Spatium aperta",
    "description": "Mostly holes, on purpose, and the holes are the whole point. You built a business out of that. I am so proud I tell strangers."
  },
  {
    "id": "middlesex",
    "day": 41,
    "name": "Middlesex leaf",
    "latin": "Folium lectionis",
    "description": "Pressed between lecture notes, the only place a leaf cannot escape a three-hour slide deck. Go and get your MSc, then come home and tell me about it slowly."
  },
  {
    "id": "bmw",
    "day": 48,
    "name": "The BMW leaf",
    "latin": "Rota quadrata",
    "description": "Four quarters, two blue, two white, and strong opinions about which badge is better. We are not settling it here. I love you either way."
  },
  {
    "id": "finsandfurs",
    "day": 52,
    "name": "Fins and Furs leaf",
    "latin": "Folium piscis felis",
    "description": "A leaf that wants to be a fish, with a paw print by the stem, because Mirdif needed both. Every time we pass the shop I want to take one home. Love you."
  },
  {
    "id": "mercedes",
    "day": 57,
    "name": "The Mercedes leaf",
    "latin": "Folium stellatum",
    "description": "Three points, one ring, a lot of silver. I will keep joking about the car. Still the best thing I will ever drive next to is you."
  },
  {
    "id": "jewel",
    "day": 64,
    "name": "Black and gold jewel leaf",
    "latin": "Ludisia aurea nocturna",
    "description": "Black velvet, gold veins, a tiny gem at the stem. No idea how a leaf got this fancy. No idea how I got you either. Grateful, every day."
  },
  {
    "id": "goldleaf",
    "day": 72,
    "name": "Gold leaf",
    "latin": "Aurum foliatum",
    "description": "Beaten thinner than a hair and still holding its shine. Seventy-two days in and so are you. I love you, and I put it on a leaf so you cannot scroll past it."
  }
];
// SPECIMENS_SEED_END

function tabHeaders_(name) { return SCHEMA[name].cols.map(function (c) { return c[0]; }); }
function colType_(name, col) {
  var cols = SCHEMA[name].cols;
  for (var i = 0; i < cols.length; i++) if (cols[i][0] === col) return cols[i][1];
  return 's';
}

// ───────────── setup ─────────────

function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  TAB_ORDER.forEach(function (name) {
    var sh = ss.getSheetByName(name) || ss.insertSheet(name);
    ensureHeaders_(sh, tabHeaders_(name));
  });
  var props = PropertiesService.getScriptProperties();
  var existing = props.getProperty('APP_KEY');
  if (!existing || existing.length < MIN_KEY_LEN) {
    var key = PRESET_KEY && PRESET_KEY.length >= MIN_KEY_LEN ? PRESET_KEY : randomKey_();
    props.setProperty('APP_KEY', key);
    Logger.log('Your 75 Steady passphrase (copy it into the app, Settings → Connect): ' + key);
    log_('setup', existing ? 'APP_KEY replaced (old one was too short)' : 'APP_KEY created');
  } else {
    Logger.log('Passphrase already exists. Find it in Project Settings → Script Properties → APP_KEY.');
  }
  var seeded = seedLetters_();
  if (seeded) Logger.log('Seeded ' + seeded + ' letters.');
  var seededSpecimens = seedSpecimens_();
  if (seededSpecimens) Logger.log('Seeded ' + seededSpecimens + ' specimens.');
  installDailyTrigger();
  return 'ok';
}

/** Fills the Letters tab from LETTERS_SEED, only when the tab has no rows yet (so edits in the Sheet are never overwritten). */
function seedLetters_() {
  var t = table_('Letters');
  var has = t.rows.some(function (r) { return str_(r[t.col.id]) !== ''; });
  if (has || !LETTERS_SEED.length) return 0;
  var rows = LETTERS_SEED.map(function (l) {
    return t.headers.map(function (h) {
      var v = l[h];
      return v === undefined || v === null ? '' : String(v);
    });
  });
  t.sh.getRange(2, 1, rows.length, t.headers.length).setValues(rows);
  log_('setup', 'letters seeded=' + rows.length);
  return rows.length;
}

/** Fills the Specimens tab from SPECIMENS_SEED once, so Nirsh can edit names and descriptions (or add a Just-ours row) from his phone. */
function seedSpecimens_() {
  var t = table_('Specimens');
  var has = t.rows.some(function (r) { return str_(r[t.col.id]) !== ''; });
  if (has || !SPECIMENS_SEED.length) return 0;
  var rows = SPECIMENS_SEED.map(function (l) {
    return t.headers.map(function (h) {
      var v = l[h];
      return v === undefined || v === null ? '' : String(v);
    });
  });
  t.sh.getRange(2, 1, rows.length, t.headers.length).setValues(rows);
  log_('setup', 'specimens seeded=' + rows.length);
  return rows.length;
}

/** 40 hex characters (160 bits) from two UUIDs, shown in groups of 8. */
function randomKey_() {
  var hex = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').toLowerCase().slice(0, 40);
  return hex.replace(/(.{8})(?=.)/g, '$1-');
}

function ensureHeaders_(sh, wanted) {
  var existing = [];
  if (sh.getLastRow() >= 1 && sh.getLastColumn() >= 1) {
    existing = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function (h) { return String(h).trim(); });
  }
  var headers = existing.filter(function (h) { return h !== ''; });
  wanted.forEach(function (h) {
    if (headers.map(function (x) { return x.toLowerCase(); }).indexOf(h.toLowerCase()) < 0) headers.push(h);
  });
  sh.getRange(1, 1, 1, headers.length).setValues([headers]);
  sh.getRange(1, 1, sh.getMaxRows(), headers.length).setNumberFormat('@');
  sh.setFrozenRows(1);
  return headers;
}

/** Run this from the editor after setup(): checks the passphrase, tabs, a write/read/delete round trip and the calendar. */
function selfTest() {
  var results = [];
  function check(name, fn) {
    try { var detail = fn(); results.push('PASS  ' + name + (detail ? ' (' + detail + ')' : '')); }
    catch (e) { results.push('FAIL  ' + name + ': ' + (e && e.message ? e.message : e)); }
  }
  check('passphrase set', function () {
    var k = PropertiesService.getScriptProperties().getProperty('APP_KEY');
    if (!k || k.length < MIN_KEY_LEN) throw new Error('run setup() first');
    return k.length + ' characters';
  });
  check('all tabs exist', function () {
    TAB_ORDER.forEach(function (n) { table_(n); });
    return TAB_ORDER.length + ' tabs';
  });
  check('write, read, delete a test row', function () {
    var t = table_('Habits');
    var now = nowIso_();
    var res = upsert_('Habits', t, [objToCells_('Habits', { id: '__selftest__', name: 'selftest', fullTarget: 1, updated_at: now, deleted: false })], now);
    var back = pull_({ since: null }).habits.filter(function (h) { return h.id === '__selftest__'; });
    deleteRowByKey_('Habits', '__selftest__');
    if (res.applied !== 1 || back.length !== 1 || back[0].name !== 'selftest') throw new Error('round trip failed');
    return 'ok';
  });
  check('letters', function () {
    var t = table_('Letters');
    var n = t.rows.filter(function (r) { return str_(r[t.col.id]) !== ''; }).length;
    return n + ' letters in the Sheet';
  });
  check('specimens', function () {
    var t = table_('Specimens');
    var n = t.rows.filter(function (r) { return str_(r[t.col.id]) !== ''; }).length;
    return n + ' specimens in the Sheet';
  });
  check('calendar "' + CAL_NAME + '"', function () { getCalendar_(); return 'ready'; });
  check('daily trigger', function () {
    var n = ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'dailyCalendarRefresh'; }).length;
    if (n !== 1) throw new Error('not installed, run setup()');
    return 'installed';
  });
  Logger.log(results.join('\n'));
  return results.join('\n');
}

function deleteRowByKey_(tab, key) {
  var t = table_(tab);
  var kc = t.col[SCHEMA[tab].key.toLowerCase()];
  for (var i = t.rows.length - 1; i >= 0; i--) {
    if (str_(t.rows[i][kc]) === key) t.sh.deleteRow(i + 2);
  }
}

// ───────────── hand edits in the Sheet ─────────────

/** Simple trigger: typing a row in the Sheet stamps updated_at / server_updated_at (and id, from, flags) so it syncs. */
function onEdit(e) {
  try {
    if (!e || !e.range) return;
    var sh = e.range.getSheet();
    var name = sh.getName();
    var spec = SCHEMA[name];
    if (!spec || !spec.stamped) return;
    var width = sh.getLastColumn();
    var headers = sh.getRange(1, 1, 1, width).getValues()[0].map(function (h) { return String(h).trim().toLowerCase(); });
    var c = function (h) { var i = headers.indexOf(h.toLowerCase()); return i < 0 ? 0 : i + 1; };
    var first = Math.max(2, e.range.getRow());
    var last = e.range.getRow() + e.range.getNumRows() - 1;
    var now = nowIso_();
    for (var r = first; r <= last; r++) {
      var vals = sh.getRange(r, 1, 1, width).getValues()[0];
      var blank = function (h) { var i = c(h); return i > 0 && str_(vals[i - 1]) === ''; };
      var set = function (h, v) { var i = c(h); if (i > 0) sh.getRange(r, i).setValue(v); };
      var anyData = vals.some(function (v, i) { var h = headers[i]; return h !== 'updated_at' && h !== 'server_updated_at' && str_(v) !== ''; });
      if (!anyData) continue;
      if (HAND_ID_TABS[name] && blank('id')) set('id', Utilities.getUuid());
      if (name === 'Notes') {
        if (blank('created_at')) set('created_at', now);
        if (blank('from')) set('from', 'Nirsh');
        if (blank('dismissed')) set('dismissed', 'false');
      }
      if (blank('deleted')) set('deleted', 'false');
      set('updated_at', now);
      set('server_updated_at', now);
    }
  } catch (err) { /* a stamping hiccup must never block typing */ }
}

/** Same stamping for Notes rows that were pasted in (no edit event). Runs inside pull, under the lock, and only writes when needed. */
function healNotes_() {
  var t = table_('Notes');
  var now = nowIso_();
  var changed = 0;
  t.rows.forEach(function (r, i) {
    if (str_(r[t.col.text]) === '' && str_(r[t.col.id]) === '') return;
    var dirty = false;
    var fill = function (h, v) { if (t.col[h] !== undefined && str_(r[t.col[h]]) === '') { r[t.col[h]] = v; dirty = true; } };
    fill('id', Utilities.getUuid());
    fill('created_at', now);
    fill('from', 'Nirsh');
    fill('dismissed', 'false');
    fill('deleted', 'false');
    fill('updated_at', now);
    fill('server_updated_at', now);
    if (dirty) { t.sh.getRange(i + 2, 1, 1, t.headers.length).setValues([r]); changed++; }
  });
  return changed;
}

// ───────────── HTTP entry points ─────────────

function doGet() {
  return json_({ ok: true });
}

function doPost(e) {
  if (isLocked_()) return json_(lockedReply_());
  var raw = e && e.postData && e.postData.contents;
  if (typeof raw !== 'string' || raw.length > MAX_BODY) {
    return json_({ ok: false, error: 'bad_request', message: 'Request is empty or too large.' });
  }
  var req;
  try {
    req = JSON.parse(raw);
    if (!req || typeof req !== 'object') throw new Error('not an object');
  } catch (err) {
    return json_({ ok: false, error: 'bad_request', message: 'Body must be JSON.' });
  }
  var expected = PropertiesService.getScriptProperties().getProperty('APP_KEY');
  if (!expected || expected.length < MIN_KEY_LEN) {
    return json_({ ok: false, error: 'server', message: 'Run setup() — passphrase not set or too short' });
  }
  if (!authOk_(req.key, expected)) {
    recordFail_();
    return json_({ ok: false, error: 'unauthorized', message: 'Wrong or missing key.' });
  }
  clearFails_();
  try {
    switch (req.action) {
      case 'auth.check': return json_({ ok: true });
      case 'ping': return json_({ ok: true, server_time: nowIso_(), version: VERSION });
      case 'pull': return json_(withLock_(function () { return pull_(req); }));
      case 'push': return json_(withLock_(function () { return push_(req); }));
      case 'calendar.sync': return json_(withLock_(function () { return calendarSync_(req, true); }));
      default: return json_({ ok: false, error: 'bad_request', message: 'Unknown action.' });
    }
  } catch (err) {
    if (err && err.badRequest) return json_({ ok: false, error: 'bad_request', message: err.message });
    return json_({ ok: false, error: 'server', message: 'Something went wrong in the script. See Executions in Apps Script.' });
  }
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/** Constant-time compare over the longer of the two strings. */
function authOk_(key, expected) {
  if (typeof key !== 'string') return false;
  var n = Math.max(key.length, expected.length);
  var diff = key.length ^ expected.length;
  for (var i = 0; i < n; i++) diff |= (key.charCodeAt(i) || 0) ^ (expected.charCodeAt(i) || 0);
  return diff === 0;
}

// ───────────── brute-force lockout (script cache; counts only, never the attempted key) ─────────────

function nowMs_() { return Date.now(); }

function lockedReply_() {
  return { ok: false, error: 'locked', message: 'Too many wrong tries. Locked for an hour.' };
}

function authState_() {
  try {
    var raw = CacheService.getScriptCache().get('auth_state');
    var s = raw ? JSON.parse(raw) : null;
    if (s && typeof s.n === 'number') return s;
  } catch (e) { /* fall through */ }
  return { n: 0, t0: 0, lockUntil: 0 };
}

function saveAuthState_(s) {
  try { CacheService.getScriptCache().put('auth_state', JSON.stringify(s), 21600); } catch (e) { /* best effort */ }
}

function isLocked_() { return authState_().lockUntil > nowMs_(); }

function recordFail_() {
  var lock = LockService.getScriptLock();
  var held = false;
  try { lock.waitLock(5000); held = true; } catch (e) { /* count anyway */ }
  try {
    var t = nowMs_();
    var s = authState_();
    if (!s.t0 || t - s.t0 > FAIL_WINDOW_MS || (s.lockUntil && s.lockUntil <= t)) s = { n: 0, t0: t, lockUntil: 0 };
    s.n++;
    var locking = s.n >= MAX_FAILS;
    if (locking) s.lockUntil = t + LOCK_MS;
    saveAuthState_(s);
    log_('auth_fail', 'count=' + s.n);
    if (locking) log_('locked', 'after ' + s.n + ' wrong keys, for 60 min');
  } finally {
    if (held) lock.releaseLock();
  }
}

function clearFails_() {
  var s = authState_();
  if (s.n || s.lockUntil) saveAuthState_({ n: 0, t0: 0, lockUntil: 0 });
}

function withLock_(fn) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { return fn(); } finally { lock.releaseLock(); }
}

function nowIso_() { return new Date(nowMs_()).toISOString(); }

function badRequest_(msg) { var e = new Error(msg); e.badRequest = true; return e; }

// ───────────── sheet helpers ─────────────

function table_(name) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!sh) throw new Error('Tab "' + name + '" is missing. Run setup().');
  var headers = ensureHeaders_(sh, tabHeaders_(name));
  var last = sh.getLastRow();
  var rows = last > 1 ? sh.getRange(2, 1, last - 1, headers.length).getValues() : [];
  var col = {};
  headers.forEach(function (h, i) { col[h.toLowerCase()] = i; });
  return { name: name, sh: sh, headers: headers, rows: rows, col: col }; // col keys are lowercase header names
}

function str_(v) {
  if (v === null || v === undefined) return '';
  if (Object.prototype.toString.call(v) === '[object Date]') return v.toISOString();
  return String(v).trim();
}

function dateStr_(v) {
  if (Object.prototype.toString.call(v) === '[object Date]') {
    return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  }
  return str_(v);
}

function bool_(v) {
  if (v === true || v === 1) return true;
  var s = String(v).trim().toLowerCase();
  return s === 'true' || s === 'yes' || s === '1';
}

/** App value → sheet cell. */
function toCell_(type, v) {
  if (v === null || v === undefined) return type === 'b' ? 'false' : (type === 'N' ? '0' : '');
  switch (type) {
    case 'b': return bool_(v) ? 'true' : 'false';
    case 'n': case 'N': { var n = Number(v); return isFinite(n) && String(v).trim() !== '' ? String(n) : (type === 'N' ? '0' : ''); }
    case 'j': return typeof v === 'string' ? v : JSON.stringify(v);
    case 'd': return dateStr_(v);
    default: return typeof v === 'string' ? v : (typeof v === 'object' ? JSON.stringify(v) : String(v));
  }
}

/** Sheet cell → app value. */
function fromCell_(type, v) {
  switch (type) {
    case 'b': return bool_(v);
    case 'n': { var s = str_(v); if (s === '') return null; var n = Number(s); return isFinite(n) ? n : null; }
    case 'N': { var s2 = str_(v); var n2 = Number(s2); return s2 !== '' && isFinite(n2) ? n2 : 0; }
    case 'j': {
      var raw = str_(v);
      if (raw === '') return null;
      try { return JSON.parse(raw); } catch (e) { return null; }
    }
    case 'd': return dateStr_(v);
    default: return v === undefined || v === null ? '' : (Object.prototype.toString.call(v) === '[object Date]' ? v.toISOString() : String(v));
  }
}

function rowToObj_(t, r) {
  var obj = {};
  SCHEMA[t.name].cols.forEach(function (c) {
    var i = t.col[c[0].toLowerCase()];
    obj[c[0]] = fromCell_(c[1], i === undefined ? '' : r[i]);
  });
  return obj;
}

/** Plain app row → sheet-ready object (only known columns that the app actually sent). */
function objToCells_(tab, row) {
  var out = {};
  SCHEMA[tab].cols.forEach(function (c) {
    if (c[0] === 'server_updated_at') return;
    if (Object.prototype.hasOwnProperty.call(row, c[0])) out[c[0]] = toCell_(c[1], row[c[0]]);
  });
  return out;
}

/** Generic upsert. incoming = array of objects of sheet-ready cells. Last write wins by updated_at, equal → incoming wins. */
function upsert_(tab, t, incoming, now) {
  var keyCol = SCHEMA[tab].key;
  var index = {};
  t.rows.forEach(function (r, i) { var k = str_(r[t.col[keyCol.toLowerCase()]]); if (k) index[k] = i; });
  var applied = 0, rejected = 0, appended = [], touched = {};
  var uaCol = t.col.updated_at;
  incoming.forEach(function (obj) {
    var k = str_(obj[keyCol]);
    var ua = str_(obj.updated_at);
    var i = index[k];
    var rowArr;
    if (i !== undefined) {
      var cur = uaCol === undefined ? '' : str_(t.rows[i][uaCol]);
      if (cur && ua && ua < cur) { rejected++; return; }
      rowArr = t.rows[i];
      touched[i] = true;
    } else {
      rowArr = t.headers.map(function () { return ''; });
      t.rows.push(rowArr);
      i = t.rows.length - 1;
      index[k] = i;
      appended.push(i);
    }
    Object.keys(obj).forEach(function (f) {
      var c = t.col[f.toLowerCase()];
      if (c === undefined) return;
      rowArr[c] = obj[f];
    });
    var sc = t.col.server_updated_at;
    if (sc !== undefined) rowArr[sc] = now;
    applied++;
  });
  var firstNew = t.rows.length - appended.length;
  Object.keys(touched).forEach(function (i) {
    i = Number(i);
    if (i >= firstNew) return;
    t.sh.getRange(i + 2, 1, 1, t.headers.length).setValues([t.rows[i]]);
  });
  if (appended.length) {
    t.sh.getRange(firstNew + 2, 1, appended.length, t.headers.length).setValues(t.rows.slice(firstNew));
  }
  return { applied: applied, rejected: rejected };
}

// ───────────── push ─────────────

function push_(req) {
  if (!Array.isArray(req.ops)) throw badRequest_('ops must be an array.');
  if (req.ops.length > MAX_OPS) throw badRequest_('At most ' + MAX_OPS + ' ops per push.');
  var now = nowIso_();
  var buckets = {}, settings = [];
  req.ops.forEach(function (op) {
    if (!op || typeof op !== 'object') throw badRequest_('Bad op.');
    if (op.kind === 'setting') {
      if (typeof op.key !== 'string' || !op.key) throw badRequest_('Unknown or incomplete op.');
      settings.push({ key: op.key, value: op.value === null || op.value === undefined ? '' : (typeof op.value === 'object' ? JSON.stringify(op.value) : String(op.value)), updated_at: now });
      return;
    }
    var tab = KIND_TAB[op.kind];
    if (!tab || !op.row || typeof op.row !== 'object') throw badRequest_('Unknown or incomplete op.');
    var keyCol = SCHEMA[tab].key;
    if (!str_(op.row[keyCol])) throw badRequest_('Unknown or incomplete op.');
    (buckets[tab] = buckets[tab] || []).push(objToCells_(tab, op.row));
  });
  var applied = 0, rejected = 0, parts = [];
  Object.keys(buckets).forEach(function (tab) {
    var r = upsert_(tab, table_(tab), dedupe_(buckets[tab], SCHEMA[tab].key), now);
    applied += r.applied; rejected += r.rejected;
    parts.push(tab.toLowerCase() + '=' + buckets[tab].length);
  });
  if (settings.length) {
    var last = {};
    settings.forEach(function (s) { last[s.key] = s; });
    var rs = upsert_('Settings', table_('Settings'), Object.keys(last).map(function (k) { return last[k]; }), now);
    applied += rs.applied; rejected += rs.rejected;
    parts.push('settings=' + settings.length);
  }
  log_('push', parts.join(' ') + ' applied=' + applied + ' rejected=' + rejected);
  return { ok: true, server_time: now, applied: applied, rejected: rejected };
}

// If one batch carries the same id twice, keep the newest (later wins on ties).
function dedupe_(list, keyCol) {
  var best = {}, order = [];
  list.forEach(function (o) {
    var k = o[keyCol];
    if (!(k in best)) { best[k] = o; order.push(k); }
    else if (str_(o.updated_at) >= str_(best[k].updated_at)) best[k] = o;
  });
  return order.map(function (k) { return best[k]; });
}

// ───────────── pull ─────────────

function pull_(req) {
  var since = req.since === undefined || req.since === null || req.since === '' ? null : String(req.since);
  healNotes_();
  var now = nowIso_();
  function newer(t, r) {
    if (since === null) return true;
    return str_(r[t.col.server_updated_at]) > since;
  }
  var out = { ok: true, server_time: now };
  PULL_FIELDS.forEach(function (f) {
    var tab = f[1];
    var t = table_(tab);
    var keyIdx = t.col[SCHEMA[tab].key.toLowerCase()];
    var list = [];
    t.rows.forEach(function (r) {
      if (str_(r[keyIdx]) === '' || !newer(t, r)) return;
      var o = rowToObj_(t, r);
      o.server_updated_at = str_(r[t.col.server_updated_at]);
      list.push(o);
    });
    out[f[0]] = list;
  });
  var lt = table_('Letters');
  var letters = [];
  lt.rows.forEach(function (r) {
    if (str_(r[lt.col.id]) === '') return;
    letters.push(rowToObj_(lt, r));
  });
  letters.sort(function (a, b) { return a.unlock_day - b.unlock_day; });
  out.letters = letters;
  var sp = table_('Specimens');
  var specimens = [];
  sp.rows.forEach(function (r) {
    if (str_(r[sp.col.id]) === '') return;
    specimens.push(rowToObj_(sp, r));
  });
  out.specimens = specimens;
  var st = table_('Settings');
  var settings = {};
  st.rows.forEach(function (r) {
    var k = str_(r[st.col.key]);
    if (!k || !newer(st, r)) return;
    settings[k] = String(r[st.col.value] === undefined ? '' : r[st.col.value]);
  });
  out.settings = settings;
  return out;
}

// ───────────── log (counts only, never personal data) ─────────────

function log_(action, detail) {
  try {
    var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Log');
    if (sh) sh.appendRow([nowIso_(), action, detail]);
  } catch (e) { /* logging must never break a request */ }
}

// ───────────── calendar ─────────────

function pad2_(n) { return (n < 10 ? '0' : '') + n; }

function validIso_(s) { return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s); }

function isoAdd_(iso, n) {
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  var d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + n));
  return d.getUTCFullYear() + '-' + pad2_(d.getUTCMonth() + 1) + '-' + pad2_(d.getUTCDate());
}

/** Whole days from a to b (b - a). */
function isoDiff_(a, b) {
  var pa = /^(\d{4})-(\d{2})-(\d{2})$/.exec(a), pb = /^(\d{4})-(\d{2})-(\d{2})$/.exec(b);
  return Math.round((Date.UTC(Number(pb[1]), Number(pb[2]) - 1, Number(pb[3])) - Date.UTC(Number(pa[1]), Number(pa[2]) - 1, Number(pa[3]))) / DAY_MS);
}

function parseDay_(s) {
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function clockDate_() { return new Date(nowMs_()); }
function todayIso_() { return Utilities.formatDate(clockDate_(), Session.getScriptTimeZone(), 'yyyy-MM-dd'); }
function isoOf_(date) { return Utilities.formatDate(date, Session.getScriptTimeZone(), 'yyyy-MM-dd'); }
function rand_() { return Math.random(); }

function getCalendar_() {
  var found = CalendarApp.getCalendarsByName(CAL_NAME);
  if (found && found.length) return found[0];
  return CalendarApp.createCalendar(CAL_NAME);
}

/** Only events carrying our tag. Anything else in the calendar is never read or touched. */
function ownEvents_(cal) {
  var now = nowMs_();
  var from = new Date(now - 400 * DAY_MS), to = new Date(now + 800 * DAY_MS);
  return cal.getEvents(from, to).filter(function (ev) { return ev.getTag(TAG_KEY); });
}

/** 'HH:mm' → { h, m } or null. */
function parseHm_(s) {
  var m = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(String(s || '').trim());
  return m ? { h: Number(m[1]), m: Number(m[2]) } : null;
}

/** Pure: the reminders that should exist. [{ date, kind, hour, minute, day, passed }]. today..today+6, only inside days 1..75. */
function planReminders_(raw, todayISO, minutesNow) {
  raw = raw || {};
  var out = [];
  var on = raw.remindersOn !== false && raw.remindersOn !== 'false';
  if (!on || !validIso_(raw.startDate)) return out;
  var slots = [['morning', parseHm_(raw.reminderMorning)], ['evening', parseHm_(raw.reminderEvening)]];
  for (var i = 0; i < HORIZON_DAYS; i++) {
    var d = isoAdd_(todayISO, i);
    var day = isoDiff_(raw.startDate, d) + 1;
    if (day < 1 || day > CHALLENGE_DAYS) continue;
    slots.forEach(function (s) {
      if (!s[1]) return;
      out.push({ date: d, kind: s[0], hour: s[1].h, minute: s[1].m, day: day, passed: i === 0 && s[1].h * 60 + s[1].m <= minutesNow });
    });
  }
  return out;
}

/** A random line for `kind`, never one of the last MEMORY used (remembered in Script Properties). */
function pickLine_(kind) {
  var pool = REMINDERS[kind] || [];
  if (!pool.length) return '';
  var props = PropertiesService.getScriptProperties();
  var recent = [];
  try { recent = JSON.parse(props.getProperty('ROT_' + kind) || '[]'); } catch (e) { recent = []; }
  if (!Array.isArray(recent)) recent = [];
  var keep = Math.min(MEMORY, pool.length - 1);
  recent = recent.slice(Math.max(0, recent.length - keep));
  var fresh = pool.filter(function (t) { return recent.indexOf(t) < 0; });
  if (!fresh.length) fresh = pool;
  var pick = fresh[Math.min(fresh.length - 1, Math.floor(rand_() * fresh.length))];
  recent.push(pick);
  props.setProperty('ROT_' + kind, JSON.stringify(recent.slice(-MEMORY)));
  return pick;
}

function createReminder_(cal, kind, start, title) {
  var ev = cal.createEvent(title, start, new Date(start.getTime() + EVENT_MINUTES * 60000));
  ev.setDescription('Open 75 Steady: ' + APP_URL);
  ev.setTag(TAG_KEY, '1');
  ev.setTag(TAG_KIND, kind);
  ev.removeAllReminders();
  ev.addPopupReminder(0);
  return ev;
}

function startOf_(iso, hour, minute) {
  var d = parseDay_(iso);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), hour, minute || 0, 0);
}

function hhmm_(date) { return pad2_(date.getHours()) + pad2_(date.getMinutes()); }

/** Brings the calendar in line with the app's state. Idempotent: keeps matching events (same day, kind and time). */
function calendarSync_(p, doLog) {
  p = p || {};
  var created = 0, removed = 0;
  var cal = getCalendar_();
  var now = clockDate_();
  var payload = {};
  Object.keys(p).forEach(function (key) { if (key !== 'key' && key !== 'action') payload[key] = p[key]; });
  var plan = planReminders_(payload, todayIso_(), now.getHours() * 60 + now.getMinutes());
  var want = {};
  plan.forEach(function (e) { want[e.date + '|' + e.kind + '|' + pad2_(e.hour) + pad2_(e.minute)] = e; });
  var kept = {};

  ownEvents_(cal).forEach(function (ev) {
    var kind = ev.getTag(TAG_KIND);
    if (kind && !ev.isAllDayEvent()) {
      var start = ev.getStartTime();
      var key = isoOf_(start) + '|' + kind + '|' + hhmm_(start);
      if (want[key] && !kept[key]) { kept[key] = true; return; }
    }
    ev.deleteEvent(); // stale, moved, duplicate
    removed++;
  });

  plan.forEach(function (e) {
    if (kept[e.date + '|' + e.kind + '|' + pad2_(e.hour) + pad2_(e.minute)] || e.passed) return;
    var title = pickLine_(e.kind).replace('{day}', String(e.day));
    createReminder_(cal, e.kind, startOf_(e.date, e.hour, e.minute), title);
    created++;
  });

  var props = PropertiesService.getScriptProperties();
  var on = payload.remindersOn !== false && payload.remindersOn !== 'false';
  if (on && validIso_(payload.startDate)) props.setProperty('LAST_PAYLOAD', JSON.stringify(payload));
  else props.deleteProperty('LAST_PAYLOAD');
  if (doLog) log_('calendar.sync', 'created=' + created + ' removed=' + removed);
  return { ok: true, created: created, removed: removed };
}

function installDailyTrigger() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'dailyCalendarRefresh') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('dailyCalendarRefresh').timeBased().everyDays(1).atHour(1).create();
  return 'ok';
}

/** Runs from the daily trigger: schedules from the last state the app sent, so reminders keep coming (and stop after day 75) without opening the app. */
function dailyCalendarRefresh() {
  var raw = PropertiesService.getScriptProperties().getProperty('LAST_PAYLOAD');
  if (!raw) return 'nothing stored';
  var p = JSON.parse(raw);
  var res = withLock_(function () { return calendarSync_(p, false); });
  log_('daily', 'created=' + res.created + ' removed=' + res.removed);
  return res;
}
