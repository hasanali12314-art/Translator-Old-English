export type ArchaicStyle = 'early' | 'middle' | 'ancient' | 'simple';

const PHRASE_TO_ARCHAIC: [RegExp, string][] = [
  [/i do not understand what you(?:'re| are) saying/gi, 'I comprehend not thy words, good fellow'],
  [/thank you(?: very much)?(?: for your help)?/gi, 'I thank thee most heartily for thy aid'],
  [/how are you(?: today)?/gi, 'how farest thou this day'],
  [/hello[,!]?\s*how are you/gi, 'Hail, how farest thou'],
  [/goodbye|farewell/gi, 'Fare thee well'],
  [/hello|hi\b/gi, 'Hail'],
  [/yes\b/gi, 'Aye'],
  [/\bno\b/gi, 'Nay'],
];

const PHRASE_TO_MODERN: [RegExp, string][] = [
  [/I comprehend not thy words, good fellow/gi, "I don't understand what you're saying"],
  [/I thank thee most heartily for thy aid/gi, 'Thank you for your help'],
  [/Hail, how farest thou this day/gi, 'Hello, how are you today?'],
  [/how farest thou(?: this day)?/gi, 'how are you'],
  [/Fare thee well/gi, 'Goodbye'],
  [/\bHail\b/gi, 'Hello'],
  [/\bAye\b/gi, 'Yes'],
  [/\bNay\b/gi, 'No'],
];

const PRONOUN_RULES: [RegExp, string][] = [
  [/\byou\b/gi, 'thou'],
  [/\byour\b/gi, 'thy'],
  [/\byours\b/gi, 'thine'],
  [/\bare\b/gi, 'art'],
  [/\bdo\b/gi, 'dost'],
  [/\bdoes\b/gi, 'doth'],
  [/\bhave\b/gi, 'hast'],
  [/\bhas\b/gi, 'hath'],
  [/\bwill\b/gi, 'shalt'],
  [/\bwas\b/gi, 'wast'],
  [/\bwere\b/gi, 'wert'],
  [/\bmy\b/gi, 'mine'],
];

const MODERNIZE_RULES: [RegExp, string][] = [
  [/\bthou\b/gi, 'you'],
  [/\bthee\b/gi, 'you'],
  [/\bthy\b/gi, 'your'],
  [/\bthine\b/gi, 'yours'],
  [/\bart\b/gi, 'are'],
  [/\bdost\b/gi, 'do'],
  [/\bdoth\b/gi, 'does'],
  [/\bhast\b/gi, 'have'],
  [/\bhath\b/gi, 'has'],
  [/\bshalt\b/gi, 'will'],
  [/\bwast\b/gi, 'was'],
  [/\bwert\b/gi, 'were'],
  [/\bmine\b/gi, 'my'],
  [/\bunto\b/gi, 'to'],
  [/\bwithal\b/gi, 'with'],
  [/\bfro\b/gi, 'from'],
  [/\bfarest\b/gi, 'are'],
];

const VOCAB: Record<string, string> = {
  friend: 'good fellow',
  think: 'trow',
  truly: 'verily',
  perhaps: 'perchance',
  king: 'liege',
  beautiful: 'fair',
  help: 'aid',
  night: 'eve',
};

function applyRules(text: string, rules: [RegExp, string][]): string {
  let out = text;
  for (const [re, rep] of rules) out = out.replace(re, rep);
  return out;
}

function replaceWordMap(text: string, map: Record<string, string>): string {
  let out = text;
  const keys = Object.keys(map).sort((a, b) => b.length - a.length);
  for (const key of keys) {
    const re = new RegExp(`\\b${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
    out = out.replace(re, map[key]);
  }
  return out;
}

export function toArchaic(
  text: string,
  style: ArchaicStyle = 'early',
  opts?: { pronouns?: boolean; verbs?: boolean; vocab?: boolean },
): string {
  const pronouns = opts?.pronouns !== false;
  const verbs = opts?.verbs !== false;
  const vocab = opts?.vocab !== false;

  let out = text.trim();
  out = applyRules(out, PHRASE_TO_ARCHAIC);
  if (vocab) out = replaceWordMap(out, VOCAB);
  if (pronouns || verbs) out = applyRules(out, PRONOUN_RULES);
  if (style === 'simple') out = applyRules(out, PRONOUN_RULES.slice(0, 6));
  return out;
}

export function toModern(
  text: string,
  _style: ArchaicStyle = 'early',
  opts?: { vocab?: boolean },
): string {
  let out = text.trim();
  out = applyRules(out, PHRASE_TO_MODERN);
  out = applyRules(out, MODERNIZE_RULES);
  if (opts?.vocab !== false) {
    const inverse: Record<string, string> = {};
    Object.entries(VOCAB).forEach(([k, v]) => {
      if (!inverse[v.toLowerCase()]) inverse[v.toLowerCase()] = k;
    });
    out = replaceWordMap(out, inverse);
  }
  return out;
}
