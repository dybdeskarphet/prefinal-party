import leoProfanity from 'leo-profanity';

// Load English dictionary from leo-profanity, while protecting harmless party words (e.g. "cocktail", "class", "bass")
leoProfanity.loadDictionary('en');
const EN_SAFE_WORDS = [
  'cocktail',
  'cocktails',
  'class',
  'classic',
  'glass',
  'glasses',
  'grass',
  'pass',
  'passing',
  'bass',
  'mass',
  'assistant',
  'assassin',
  'hello',
  'shell',
  'skill',
  'title',
  'butt',
  'button',
  'hello',
  'party',
];
leoProfanity.remove(EN_SAFE_WORDS);

// Safe Turkish words that could otherwise collide with short roots
const TR_SAFE_WORDS = new Set([
  'ama',
  'amac',
  'amaci',
  'amacim',
  'amca',
  'amcam',
  'amblem',
  'tamam',
  'tamamdir',
  'samimi',
  'dinamik',
  'seramik',
  'panoramik',
  'akademik',
  'ekonomik',
  'kamil',
  'hamile',
  'sampiyon',
  'kampus',
  'kamp',
  'gotur',
  'goturmek',
  'goturdu',
  'goturdum',
  'gotureyim',
  'goturur',
  'gotursun',
  'goturuyoruz',
  'sik',
  'siki',
  'sikis',
  'sikinti',
  'sikintili',
  'sikildim',
  'sikici',
  'siklet',
  'pisman',
  'pisir',
  'pisirmek',
  'cakmak',
  'malzeme',
  'normal',
  'maliyet',
]);

// Exact folded Turkish & English swear tokens (catches short slurs/abbreviations safely without false positives)
const EXACT_SWEARS = new Set([
  // Turkish abbreviations & exact forms
  'amk',
  'aq',
  'amq',
  'mq',
  'mk',
  'oc',
  'sg',
  'sktr',
  'skm',
  'skym',
  'got',
  'am',
  'sik',
  'pic',
  'pust',
  'ibne',
  'kahpe',
  'kaltak',
  'surtuk',
  'fahise',
  'orospu',
  'pezevenk',
  'yavsak',
  'yarrak',
  'yarak',
  'tasak',
  'tassak',
  'dasak',
  'dassak',
  'dalyarak',
  'serefsiz',
  'haysiyetsiz',
  'namussuz',
  'bok',
  'boktan',
  'amcik',
  'amina',
  'amini',
  'aminakoyim',
  'aminakoyayim',
  'amkdum',
  'gotveren',
  'gotlek',
  'siktir',
  'siktirgit',
  'hassiktir',
  'hasiktir',
  'sikeyim',
  'sikerim',
  'sikiyim',
  'sikim',
  'sikti',
  'siktigim',
  'sikik',
  'siker',
  'sikis',
  'anani',
  'bacini',
  'avradini',
  'kodum',
  'kodugum',
  'sokuk',
  'sokayim',
  'koyayim',
  'koyim',
  'gerizekali',
  'dangalak',
  // Common English & leetspeak tokens
  'fuck',
  'fucker',
  'fucking',
  'fucked',
  'fck',
  'fuk',
  'wtf',
  'stfu',
  'shit',
  'shitty',
  'bullshit',
  'bitch',
  'bitches',
  'asshole',
  'bastard',
  'cunt',
  'dick',
  'pussy',
  'whore',
  'slut',
  'motherfucker',
  'nigger',
  'nigga',
  'faggot',
  'retard',
  'retarded',
]);

// Longer Turkish/English roots (>=4 chars) that safely catch agglutinative suffixes (e.g. "orospuluk", "siktirin", "piçlik")
const ROOT_PREFIXES = [
  'siktir',
  'sikeyim',
  'sikerim',
  'sikiyim',
  'siktig',
  'sikik',
  'sikim',
  'hassiktir',
  'hasiktir',
  'orospu',
  'pezevenk',
  'yarrak',
  'yarak',
  'dalyarak',
  'amcik',
  'aminakoy',
  'amkoy',
  'gotveren',
  'gotlek',
  'yavsak',
  'serefsiz',
  'kahpe',
  'kaltak',
  'surtuk',
  'fahise',
  'piclik',
  'picler',
  'ibnelik',
  'ibneler',
  'pustluk',
  'tassak',
  'tasak',
  'boktan',
  'boklu',
  'gerizekali',
  'fuck',
  'motherfuck',
  'bullshit',
  'asshole',
  'bitch',
  'nigger',
  'nigga',
  'faggot',
];

const LEET_MAP: Record<string, string> = {
  ç: 'c',
  ğ: 'g',
  ı: 'i',
  İ: 'i',
  ö: 'o',
  ş: 's',
  ü: 'u',
  '0': 'o',
  '1': 'i',
  '3': 'e',
  '4': 'a',
  '5': 's',
  '7': 't',
  '@': 'a',
  $: 's',
  '!': 'i',
};

function foldTurkishLeet(raw: string): string {
  const lower = raw.toLocaleLowerCase('tr-TR');
  let out = '';
  for (let i = 0; i < lower.length; i++) {
    const ch = lower[i];
    const mapped = LEET_MAP[ch] ?? ch;
    if ((mapped >= 'a' && mapped <= 'z')) {
      out += mapped;
    }
  }
  return out;
}

function collapseRepeats(s: string, maxRun: number): string {
  if (s.length <= maxRun) return s;
  let out = '';
  let run = 0;
  let prev = '';
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === prev) {
      run++;
      if (run <= maxRun) out += ch;
    } else {
      prev = ch;
      run = 1;
      out += ch;
    }
  }
  return out;
}

function isSwearFolded(folded: string): boolean {
  if (!folded || folded.length < 2) return false;
  const c2 = collapseRepeats(folded, 2);
  const c1 = collapseRepeats(folded, 1);

  if (TR_SAFE_WORDS.has(folded) || TR_SAFE_WORDS.has(c2) || TR_SAFE_WORDS.has(c1)) {
    return false;
  }
  if (EXACT_SWEARS.has(folded) || EXACT_SWEARS.has(c2) || EXACT_SWEARS.has(c1)) {
    return true;
  }
  for (let i = 0; i < ROOT_PREFIXES.length; i++) {
    const root = ROOT_PREFIXES[i];
    if (folded.startsWith(root) || c2.startsWith(root) || c1.startsWith(root)) {
      return true;
    }
  }
  // Check English dictionary from leo-profanity on exact folded word
  if (folded.length >= 3 && (leoProfanity.check(folded) || leoProfanity.check(c2))) {
    return true;
  }
  return false;
}

function maskToken(word: string): string {
  const len = Math.max(3, Math.min(6, word.length));
  return '*'.repeat(len);
}

/**
 * Censors Turkish & English swear words (including diacritic/leetspeak/repeated-letter/spaced-out bypasses)
 * while preserving normal Turkish/English words and punctuation.
 */
export function censorText(input: string): string {
  if (!input) return '';
  const tokens = input.split(/(\s+)/);

  // Pass 1: Detect spaced-out single-character bypasses like "a m k", "o ç", "f u c k", "s i k t i r"
  const wordIndices: number[] = [];
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i].trim().length > 0) wordIndices.push(i);
  }

  const censoredWordIdx = new Set<number>();
  let wi = 0;
  while (wi < wordIndices.length) {
    const tIdx = wordIndices[wi];
    const folded = foldTurkishLeet(tokens[tIdx]);
    if (folded.length === 1) {
      let end = wi;
      let combined = folded;
      while (end + 1 < wordIndices.length) {
        const nextFolded = foldTurkishLeet(tokens[wordIndices[end + 1]]);
        if (nextFolded.length === 1) {
          combined += nextFolded;
          end++;
        } else {
          break;
        }
      }
      if (end > wi && isSwearFolded(combined)) {
        for (let k = wi; k <= end; k++) {
          censoredWordIdx.add(wordIndices[k]);
        }
      }
      wi = end + 1;
    } else {
      wi++;
    }
  }

  // Pass 2: Check each individual word token (preserving leading/trailing punctuation like "amk!" -> "***!")
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (!tok || /^\s+$/.test(tok)) continue;
    if (censoredWordIdx.has(i)) {
      tokens[i] = '*';
      continue;
    }

    // Separate outer punctuation while keeping internal punctuation (so "o.ç." or "s.i.k.t.i.r" gets folded!)
    // Allow leading @/$ for leetspeak ("@mk", "$iktir"), but strip trailing ! ? . , etc. cleanly!
    const match = tok.match(/^([^\p{L}\p{N}@$]*)(.*?)([^\p{L}\p{N}]*)$/u);
    const lead = match ? match[1] : '';
    const core = match ? match[2] : tok;
    const trail = match ? match[3] : '';
    const folded = foldTurkishLeet(core);

    if (isSwearFolded(folded)) {
      tokens[i] = `${lead}${maskToken(core)}${trail}`;
    }
  }

  return tokens.join('');
}
