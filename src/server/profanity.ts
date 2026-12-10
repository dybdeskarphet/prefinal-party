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
  'party',
];
leoProfanity.remove(EN_SAFE_WORDS);

// Safe Turkish words checked BEFORE ı->i / ö->o / ü->u folding (protects "sık", "sıkı", "sıkış", "amin" without whitelisting "sik", "siki", "amın")
const TR_SAFE_RAW = new Set([
  'sık',
  'sıkı',
  'sıkıca',
  'sıkış',
  'sıkışık',
  'sıkışma',
  'sıkışmak',
  'sıkıntı',
  'sıkıntılı',
  'sıkıldım',
  'sıkıldık',
  'sıkıcı',
  'sıklet',
  'sıklık',
  'sıkma',
  'sıkmak',
  'amin',
]);

// Safe folded Turkish words (no collision with actual swears even when typed in ASCII)
const TR_SAFE_FOLDED = new Set([
  'ama',
  'amac',
  'amaci',
  'amacim',
  'amca',
  'amcam',
  'amblem',
  'amfi',
  'ambulans',
  'ampul',
  'ambalaj',
  'amerika',
  'amiral',
  'amip',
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
  'sikinti',
  'sikintili',
  'sikildim',
  'sikildik',
  'sikici',
  'siklet',
  'pisman',
  'pisir',
  'pisirmek',
  'cakmak',
  'malzeme',
  'normal',
  'maliyet',
  'ebedi',
  'ebediyen',
  'goster',
  'gosteri',
]);

// Raw Turkish-lowercase swears where dotless ı distinguishes swear from harmless word (e.g. "amın" vs "amin")
const RAW_TR_SWEARS = new Set([
  'amın',
  'amı',
  'amına',
  'amını',
  'amım',
  'amıma',
  'amından',
  'amında',
]);

// Exact folded Turkish & English swear tokens
const EXACT_SWEARS = new Set([
  // Turkish abbreviations & exact/inflected forms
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
  'skrm',
  'am',
  'ami',
  'amim',
  'amina',
  'amini',
  'amima',
  'aminda',
  'amindan',
  'amcik',
  'amcigi',
  'amciga',
  'amcigini',
  'amkodum',
  'amkdum',
  'aminakoyim',
  'aminakoyayim',
  'aminakoyum',
  'amnakoyim',
  'amnakoyayim',
  'amkoyim',
  'amkoyayim',
  'got',
  'gotu',
  'gotun',
  'gotune',
  'gotunu',
  'gotum',
  'gotume',
  'gotumu',
  'gotunde',
  'gotunden',
  'gotveren',
  'gotlek',
  'gotoglan',
  'gotoglani',
  'sik',
  'siki',
  'sikin',
  'sikim',
  'sikime',
  'sikimi',
  'sikine',
  'sikini',
  'siker',
  'sikerim',
  'sikeyim',
  'sikiyim',
  'sikem',
  'sikti',
  'siktim',
  'siktin',
  'siktir',
  'siktirin',
  'siktirgit',
  'siktigim',
  'siktigimin',
  'sikik',
  'sikis',
  'sikismek',
  'hassiktir',
  'hasiktir',
  'pic',
  'pici',
  'picin',
  'picini',
  'pice',
  'picler',
  'piclik',
  'pust',
  'pustu',
  'pustlar',
  'pustluk',
  'ibne',
  'ibneyi',
  'ibneye',
  'ibnesi',
  'ibneler',
  'ibnelik',
  'kahpe',
  'kaltak',
  'surtuk',
  'fahise',
  'orospu',
  'orosbu',
  'pezevenk',
  'yavsak',
  'yarrak',
  'yarragi',
  'yarragim',
  'yarragini',
  'yarragina',
  'yarak',
  'yaragi',
  'yaragim',
  'dalyarak',
  'dalyarrak',
  'tasak',
  'tassak',
  'dasak',
  'dassak',
  'serefsiz',
  'haysiyetsiz',
  'namussuz',
  'gavat',
  'bok',
  'boktan',
  'boklu',
  'sicayim',
  'sicarim',
  'sictim',
  'ebeni',
  'anani',
  'bacini',
  'avradini',
  'kodum',
  'kodumun',
  'kodugum',
  'kodugumun',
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

// Longer Turkish/English roots (>=4 chars) that safely catch agglutinative suffixes
const ROOT_PREFIXES = [
  'siktir',
  'sikeyim',
  'sikerim',
  'sikiyim',
  'siktig',
  'sikik',
  'sikim',
  'sikis',
  'hassiktir',
  'hasiktir',
  'orospu',
  'orosbu',
  'pezevenk',
  'yarrak',
  'yarrag',
  'yarak',
  'dalyarak',
  'dalyarrak',
  'amcik',
  'amcig',
  'aminakoy',
  'amnakoy',
  'amkoy',
  'gotveren',
  'gotlek',
  'gotoglan',
  'yavsak',
  'serefsiz',
  'haysiyetsiz',
  'namussuz',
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
  'dassak',
  'dasak',
  'boktan',
  'boklu',
  'gerizekali',
  'kodugum',
  'kodumun',
  'fuck',
  'motherfuck',
  'bullshit',
  'asshole',
  'bitch',
  'nigger',
  'nigga',
  'faggot',
];

// Multi-word Turkish swear phrases (matched on folded consecutive words so both words get masked!)
const MULTI_WORD_SWEARS: readonly (readonly [string, string])[] = [
  ['ebenin', 'am'],
  ['ebenin', 'ami'],
  ['ebenin', 'amin'],
  ['ebenin', 'amina'],
  ['ebenin', 'amini'],
  ['ebenin', 'amcigi'],
  ['ebeni', 'sikeyim'],
  ['ebeni', 'sikerim'],
  ['ananin', 'am'],
  ['ananin', 'ami'],
  ['ananin', 'amin'],
  ['ananin', 'amina'],
  ['ananin', 'amini'],
  ['ananin', 'amcigi'],
  ['anani', 'sikeyim'],
  ['anani', 'sikerim'],
  ['bacinin', 'ami'],
  ['bacinin', 'amina'],
  ['bacinin', 'amini'],
  ['avradinin', 'ami'],
  ['avradinin', 'amina'],
  ['orospu', 'cocugu'],
  ['orospu', 'evladi'],
  ['orosbu', 'cocugu'],
  ['orosbu', 'evladi'],
  ['amina', 'koyayim'],
  ['amina', 'koyim'],
  ['amina', 'koyum'],
  ['amina', 'kodum'],
  ['amina', 'kodugum'],
  ['amk', 'cocugu'],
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

function rawTurkishLetters(raw: string): string {
  const lower = raw.toLocaleLowerCase('tr-TR');
  let out = '';
  for (let i = 0; i < lower.length; i++) {
    const ch = lower[i];
    if (
      (ch >= 'a' && ch <= 'z') ||
      ch === 'ç' ||
      ch === 'ğ' ||
      ch === 'ı' ||
      ch === 'ö' ||
      ch === 'ş' ||
      ch === 'ü'
    ) {
      out += ch;
    }
  }
  return out;
}

function foldTurkishLeet(raw: string): string {
  const lower = raw.toLocaleLowerCase('tr-TR');
  let out = '';
  for (let i = 0; i < lower.length; i++) {
    const ch = lower[i];
    const mapped = LEET_MAP[ch] ?? ch;
    if (mapped >= 'a' && mapped <= 'z') {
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

function isSwearWord(rawCore: string, folded: string): boolean {
  if (!folded || folded.length < 2) return false;

  const rawLetters = rawTurkishLetters(rawCore);
  const rawC2 = collapseRepeats(rawLetters, 2);
  const rawC1 = collapseRepeats(rawLetters, 1);

  if (TR_SAFE_RAW.has(rawLetters) || TR_SAFE_RAW.has(rawC2) || TR_SAFE_RAW.has(rawC1)) {
    return false;
  }
  if (RAW_TR_SWEARS.has(rawLetters) || RAW_TR_SWEARS.has(rawC2) || RAW_TR_SWEARS.has(rawC1)) {
    return true;
  }

  return isSwearFolded(folded);
}

function isSwearFolded(folded: string): boolean {
  if (!folded || folded.length < 2) return false;
  const c2 = collapseRepeats(folded, 2);
  const c1 = collapseRepeats(folded, 1);

  if (TR_SAFE_FOLDED.has(folded) || TR_SAFE_FOLDED.has(c2) || TR_SAFE_FOLDED.has(c1)) {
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
  if (folded.length >= 3 && (leoProfanity.check(folded) || leoProfanity.check(c2))) {
    return true;
  }
  return false;
}

function maskToken(word: string): string {
  const len = Math.max(3, Math.min(6, word.length));
  return '*'.repeat(len);
}

function splitOuterPunct(tok: string): { lead: string; core: string; trail: string } {
  const match = tok.match(/^([^\p{L}\p{N}@$]*)(.*?)([^\p{L}\p{N}]*)$/u);
  return {
    lead: match ? match[1] : '',
    core: match ? match[2] : tok,
    trail: match ? match[3] : '',
  };
}

/**
 * Censors Turkish & English swear words (including inflections, multi-word phrases,
 * diacritic/leetspeak/repeated-letter/spaced-out bypasses) while preserving normal words.
 */
export function censorText(input: string): string {
  if (!input) return '';
  const tokens = input.split(/(\s+)/);

  const wordIndices: number[] = [];
  const wordParts: { lead: string; core: string; trail: string; folded: string; c1: string }[] = [];
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i].trim().length > 0) {
      const parts = splitOuterPunct(tokens[i]);
      const folded = foldTurkishLeet(parts.core);
      wordIndices.push(i);
      wordParts.push({ ...parts, folded, c1: collapseRepeats(folded, 1) });
    }
  }

  // Pass 1a: Spaced-out single-character bypasses like "a m k", "o ç", "f u c k", "s i k t i r"
  const spacedCensored = new Set<number>();
  let wi = 0;
  while (wi < wordIndices.length) {
    if (wordParts[wi].folded.length === 1) {
      let end = wi;
      let combined = wordParts[wi].folded;
      while (end + 1 < wordIndices.length && wordParts[end + 1].folded.length === 1) {
        combined += wordParts[end + 1].folded;
        end++;
      }
      if (end > wi && isSwearFolded(combined)) {
        for (let k = wi; k <= end; k++) spacedCensored.add(wordIndices[k]);
      }
      wi = end + 1;
    } else {
      wi++;
    }
  }

  // Pass 1b: Multi-word swear phrases like "ebenin amı", "ananın amı", "orospu çocuğu", "amına koyayım"
  const phraseCensored = new Set<number>();
  for (let i = 0; i + 1 < wordIndices.length; i++) {
    const a = wordParts[i];
    const b = wordParts[i + 1];
    for (let p = 0; p < MULTI_WORD_SWEARS.length; p++) {
      const [first, second] = MULTI_WORD_SWEARS[p];
      const matchA = a.folded === first || a.c1 === first;
      const matchB = b.folded === second || b.c1 === second || b.folded.startsWith(second);
      if (matchA && matchB) {
        phraseCensored.add(wordIndices[i]);
        phraseCensored.add(wordIndices[i + 1]);
        break;
      }
    }
  }

  // Pass 2: Individual word tokens (preserving outer punctuation like "amk!" -> "***!")
  for (let j = 0; j < wordIndices.length; j++) {
    const tIdx = wordIndices[j];
    const { lead, core, trail, folded } = wordParts[j];
    if (spacedCensored.has(tIdx)) {
      tokens[tIdx] = '*';
      continue;
    }
    if (phraseCensored.has(tIdx) || isSwearWord(core, folded)) {
      tokens[tIdx] = `${lead}${maskToken(core)}${trail}`;
    }
  }

  return tokens.join('');
}
