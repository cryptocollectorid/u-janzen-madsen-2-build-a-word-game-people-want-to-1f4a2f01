// Blendsmith's word list: real portmanteaus, each with its two parent words
// and a one-line clue for the blend. The answer is always a genuine blend of
// the parents (its letters come from one parent, the other, or both).
// Sources: common English portmanteaus (brunch, smog, motel, ...).

export const WORDS = [
  { a: 'BREAKFAST', b: 'LUNCH', answer: 'BRUNCH', clue: 'A late-morning meal that is both' },
  { a: 'SMOKE', b: 'FOG', answer: 'SMOG', clue: 'Hazy air pollution hanging over a city' },
  { a: 'MOTOR', b: 'HOTEL', answer: 'MOTEL', clue: 'A roadside hotel built for drivers' },
  { a: 'SPOON', b: 'FORK', answer: 'SPORK', clue: 'A spoon with fork tines at the tip' },
  { a: 'CHILL', b: 'RELAX', answer: 'CHILLAX', clue: 'To relax completely, no worries at all' },
  { a: 'BROTHER', b: 'ROMANCE', answer: 'BROMANCE', clue: 'A close, non-romantic bond between men' },
  { a: 'FRIEND', b: 'ENEMY', answer: 'FRENEMY', clue: 'A friend who is also a rival' },
  { a: 'GIANT', b: 'ENORMOUS', answer: 'GINORMOUS', clue: 'Extremely, ridiculously huge' },
  { a: 'INFORMATION', b: 'COMMERCIAL', answer: 'INFOMERCIAL', clue: 'A long TV ad that pretends to be a show' },
  { a: 'WEB', b: 'SEMINAR', answer: 'WEBINAR', clue: 'A seminar held online' },
  { a: 'WEB', b: 'LOG', answer: 'BLOG', clue: 'An online journal, updated often' },
  { a: 'EMOTION', b: 'ICON', answer: 'EMOTICON', clue: 'A smiley face made of typed characters :-)' },
  { a: 'GLAMOROUS', b: 'CAMPING', answer: 'GLAMPING', clue: 'Camping with luxury comforts' },
  { a: 'STAY', b: 'VACATION', answer: 'STAYCATION', clue: 'A holiday spent at home' },
  { a: 'EDUCATION', b: 'ENTERTAINMENT', answer: 'EDUTAINMENT', clue: 'Learning disguised as fun' },
  { a: 'MOCK', b: 'DOCUMENTARY', answer: 'MOCKUMENTARY', clue: 'A fake documentary played for laughs' },
  { a: 'TELEVISION', b: 'MARATHON', answer: 'TELETHON', clue: 'A very long TV fundraiser' },
  { a: 'SITUATION', b: 'COMEDY', answer: 'SITCOM', clue: 'A funny TV series about everyday life' },
  { a: 'ROMANTIC', b: 'COMEDY', answer: 'ROMCOM', clue: 'A funny love story on screen' },
  { a: 'DRAMA', b: 'COMEDY', answer: 'DRAMEDY', clue: 'A show that is funny and sad at once' },
  { a: 'COSTUME', b: 'PLAY', answer: 'COSPLAY', clue: 'Dressing up as a fictional character' },
  { a: 'PICTURE', b: 'ELEMENT', answer: 'PIXEL', clue: 'The tiniest dot of a screen' },
  { a: 'MODULATOR', b: 'DEMODULATOR', answer: 'MODEM', clue: 'The box that connects you to the internet' },
  { a: 'CYBERNETIC', b: 'ORGANISM', answer: 'CYBORG', clue: 'A human with machine parts' },
  { a: 'VIDEO', b: 'BLOG', answer: 'VLOG', clue: 'A video diary' },
  { a: 'PHONE', b: 'TABLET', answer: 'PHABLET', clue: 'A phone almost as big as a tablet' },
  { a: 'NETWORK', b: 'ETIQUETTE', answer: 'NETIQUETTE', clue: 'Good manners online' },
  { a: 'MALICIOUS', b: 'SOFTWARE', answer: 'MALWARE', clue: 'Software that harms your computer' },
  { a: 'CROISSANT', b: 'DONUT', answer: 'CRONUT', clue: 'A croissant fried like a donut' },
  { a: 'BROWNIE', b: 'COOKIE', answer: 'BROOKIE', clue: 'Half brownie, half cookie' },
  { a: 'HUNGRY', b: 'ANGRY', answer: 'HANGRY', clue: 'Angry because you are hungry' },
  { a: 'BREAKFAST', b: 'DINNER', answer: 'BRINNER', clue: 'Breakfast food served at dinner' },
  { a: 'MOCK', b: 'COCKTAIL', answer: 'MOCKTAIL', clue: 'A cocktail with no alcohol' },
  { a: 'JEANS', b: 'LEGGINGS', answer: 'JEGGINGS', clue: 'Leggings that look like jeans' },
  { a: 'SHIRT', b: 'JACKET', answer: 'SHACKET', clue: 'A shirt thick enough to be a jacket' },
  { a: 'WORK', b: 'VACATION', answer: 'WORKATION', clue: 'A holiday where you still work' },
  { a: 'BUSINESS', b: 'LEISURE', answer: 'BLEISURE', clue: 'A business trip with holiday days added' },
  { a: 'BRIDE', b: 'GODZILLA', answer: 'BRIDEZILLA', clue: 'A bride who turns monstrous over wedding plans' },
  { a: 'KID', b: 'ADULT', answer: 'KIDULT', clue: 'An adult who still loves toys and cartoons' },
  { a: 'CHOCOLATE', b: 'ALCOHOLIC', answer: 'CHOCOHOLIC', clue: 'Someone who cannot resist chocolate' },
];

/** Pick `count` distinct words, shuffled, for one game. */
export function pickWords(count) {
  const pool = [...WORDS];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}

/** Shuffle an array's items (Fisher-Yates), returning a new array. */
export function shuffled(items) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
