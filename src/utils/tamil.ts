// Comprehensive offline English -> Tamil dictionary + phonetic transliterator
// Ensures Store Name, Subtitle, Bill Topic, and EVERY custom Item Name render in Tamil script.

const PHRASE_MAP: Record<string, string> = {
  'metro fresh mart': 'மெட்ரோ பிரெஷ் மார்ட்',
  'super market': 'சூப்பர் மார்க்கெட்',
  'departmental store': 'டிபார்ட்மென்டல் ஸ்டோர்',
  'general store': 'ஜெனரல் ஸ்டோர்',
  'medical store': 'மெடிக்கல் ஸ்டோர்',
  'water bottle': 'தண்ணீர் பாட்டில்',
  'cooking oil': 'சமையல் எண்ணெய்',
  'coconut oil': 'தேங்காய் எண்ணெய்',
  'gingelly oil': 'நல்லெண்ணெய்',
  'sunflower oil': 'சூரியகாந்தி எண்ணெய்',
  'groundnut oil': 'கடலை எண்ணெய்',
  'ice cream': 'ஐஸ்கிரீம்',
  'cold coffee': 'கோல்ட் காபி',
  'filter coffee': 'பில்டர் காபி',
  'lemon tea': 'லெமன் டீ',
  'green tea': 'கிரீன் டீ',
  'black tea': 'பிளாக் டீ',
  'masala dosa': 'மசாலா தோசை',
  'ghee roast': 'நெய் ரோஸ்ட்',
  'onion dosa': 'வெங்காய தோசை',
  'plain dosa': 'சாதா தோசை',
  'rava dosa': 'ரவா தோசை',
  'fried rice': 'பிரைட் ரைஸ்',
  'chicken biryani': 'சிக்கன் பிரியாணி',
  'mutton biryani': 'மட்டன் பிரியாணி',
  'veg biryani': 'வெஜ் பிரியாணி',
  'egg biryani': 'முட்டை பிரியாணி',
  'curd rice': 'தயிர் சாதம்',
  'lemon rice': 'எலுமிச்சை சாதம்',
  'sambar rice': 'சாம்பார் சாதம்',
  'tomato rice': 'தக்காளி சாதம்',
  'hair oil': 'தலை எண்ணெய்',
  'face wash': 'ஃபேஸ் வாஷ்',
  'hand wash': 'ஹேண்ட் வாஷ்',
  'washing powder': 'சலவை தூள்',
  'bath soap': 'குளியல் சோப்பு',
  'tooth brush': 'பல் துலக்கி',
  'tooth paste': 'பற்பசை',
  'brown bread': 'பிரவுன் பிரெட்',
  'white bread': 'வெள்ளை ரொட்டி',
  'green chilli': 'பச்சை மிளகாய்',
  'red chilli': 'சிவப்பு மிளகாய்',
  'curry leaves': 'கறிவேப்பிலை',
  'coriander leaves': 'கொத்தமல்லி இலை',
  'turmeric powder': 'மஞ்சள் தூள்',
  'chilli powder': 'மிளகாய் தூள்',
  'coriander powder': 'மல்லி தூள்',
  'garam masala': 'கரம் மசாலா',
  'sambar powder': 'சாம்பார் பொடி',
  'rasam powder': 'ரசம் பொடி',
  'toor dal': 'துவரம் பருப்பு',
  'urad dal': 'உளுத்தம் பருப்பு',
  'moong dal': 'பாசிப் பருப்பு',
  'chana dal': 'கடலைப் பருப்பு',
  'wheat flour': 'கோதுமை மாவு',
  'rice flour': 'அரிசி மாவு',
  'besan flour': 'கடலை மாவு',
};

const WORD_MAP: Record<string, string> = {
  // Store & business terms
  metro: 'மெட்ரோ',
  fresh: 'பிரெஷ்',
  mart: 'மார்ட்',
  super: 'சூப்பர்',
  market: 'மார்க்கெட்',
  store: 'ஸ்டோர்',
  stores: 'ஸ்டோர்ஸ்',
  shop: 'கடை',
  traders: 'டிரேடர்ஸ்',
  enterprises: 'என்டர்பிரைசஸ்',
  hotel: 'ஹோட்டல்',
  restaurant: 'உணவகம்',
  cafe: 'கஃபே',
  bakery: 'பேக்கரி',
  sweets: 'ஸ்வீட்ஸ்',
  snacks: 'ஸ்நாக்ஸ்',
  medical: 'மெடிக்கல்',
  pharmacy: 'மருந்தகம்',
  textiles: 'டெக்ஸ்டைல்ஸ்',
  silks: 'சில்க்ஸ்',
  hardware: 'ஹார்டுவேர்',
  electricals: 'எலக்ட்ரிக்கல்ஸ்',
  electronics: 'எலக்ட்ரானிக்ஸ்',
  mobiles: 'மொபைல்ஸ்',
  fruits: 'பழங்கள்',
  vegetables: 'காய்கறிகள்',
  provisions: 'மளிகை',
  grocery: 'மளிகை',
  counter: 'கவுண்டர்',
  main: 'மெயின்',
  road: 'ரோடு',
  street: 'தெரு',
  nagar: 'நகர்',
  chennai: 'சென்னை',
  madurai: 'மதுரை',
  coimbatore: 'கோயம்புத்தூர்',
  trichy: 'திருச்சி',
  salem: 'சேலம்',

  // Common groceries & food
  rice: 'அரிசி',
  sugar: 'சர்க்கரை',
  jaggery: 'வெல்லம்',
  milk: 'பால்',
  tea: 'டீ',
  coffee: 'காபி',
  water: 'தண்ணீர்',
  oil: 'எண்ணெய்',
  salt: 'உப்பு',
  egg: 'முட்டை',
  eggs: 'முட்டை',
  bread: 'ரொட்டி',
  bun: 'பன்',
  biscuit: 'பிஸ்கட்',
  biscuits: 'பிஸ்கட்',
  butter: 'வெண்ணெய்',
  ghee: 'நெய்',
  curd: 'தயிர்',
  cheese: 'சீஸ்',
  paneer: 'பன்னீர்',
  honey: 'தேன்',
  jam: 'ஜாம்',
  onion: 'வெங்காயம்',
  tomato: 'தக்காளி',
  potato: 'உருளைக்கிழங்கு',
  carrot: 'கேரட்',
  beans: 'பீன்ஸ்',
  cabbage: 'முட்டைக்கோஸ்',
  cauliflower: 'காலிஃபிளவர்',
  brinjal: 'கத்திரிக்காய்',
  drumstick: 'முருங்கைக்காய்',
  ladiesfinger: 'வெண்டைக்காய்',
  beetroot: 'பீட்ரூட்',
  radish: 'முள்ளங்கி',
  chilli: 'மிளகாய்',
  pepper: 'மிளகு',
  cumin: 'சீரகம்',
  mustard: 'கடுகு',
  fenugreek: 'வெந்தயம்',
  tamarind: 'புளி',
  turmeric: 'மஞ்சள்',
  garlic: 'பூண்டு',
  ginger: 'இஞ்சி',
  lemon: 'எலுமிச்சை',
  coconut: 'தேங்காய்',
  apple: 'ஆப்பிள்',
  banana: 'வாழைப்பழம்',
  orange: 'ஆரஞ்சு',
  mango: 'மாம்பழம்',
  grapes: 'திராட்சை',
  papaya: 'பப்பாளி',
  pomegranate: 'மாதுளை',
  watermelon: 'தர்பூசணி',
  guava: 'கொய்யா',
  pineapple: 'அன்னாசி',
  dal: 'பருப்பு',
  dhal: 'பருப்பு',
  flour: 'மாவு',
  atta: 'கோதுமை மாவு',
  maida: 'மைதா',
  rava: 'ரவை',
  semiya: 'சேமியா',
  poha: 'அவல்',
  oats: 'ஓட்ஸ்',
  peanut: 'வேர்க்கடலை',
  peanuts: 'வேர்க்கடலை',
  cashew: 'முந்திரி',
  almond: 'பாதாம்',
  raisins: 'உலர் திராட்சை',
  dates: 'பேரீச்சம்பழம்',
  chicken: 'சிக்கன்',
  mutton: 'மட்டன்',
  fish: 'மீன்',
  prawn: 'இறால்',
  meat: 'இறைச்சி',
  soap: 'சோப்பு',
  shampoo: 'ஷாம்பூ',
  toothpaste: 'பற்பசை',
  toothbrush: 'பல் துலக்கி',
  brush: 'பிரஷ்',
  paste: 'பேஸ்ட்',
  powder: 'பவுடர்',
  cream: 'கிரீம்',
  lotion: 'லோஷன்',
  detergent: 'சலவை தூள்',
  surf: 'சர்ஃப்',
  agarbatti: 'ஊதுபத்தி',
  camphor: 'கற்பூரம்',
  matchbox: 'தீப்பெட்டி',
  candle: 'மெழுகுவர்த்தி',
  idli: 'இட்லி',
  dosa: 'தோசை',
  dosai: 'தோசை',
  vada: 'வடை',
  vadai: 'வடை',
  pongal: 'பொங்கல்',
  poori: 'பூரி',
  puri: 'பூரி',
  chapati: 'சப்பாத்தி',
  chappathi: 'சப்பாத்தி',
  parotta: 'பரோட்டா',
  biryani: 'பிரியாணி',
  briyani: 'பிரியாணி',
  meals: 'சாப்பாடு',
  sambar: 'சாம்பார்',
  rasam: 'ரசம்',
  chutney: 'சட்னி',
  samosa: 'சமோசா',
  bajji: 'பஜ்ஜி',
  bonda: 'போண்டா',
  puff: 'பஃப்',
  puffs: 'பஃப்ஸ்',
  cake: 'கேக்',
  sweet: 'இனிப்பு',
  laddu: 'லட்டு',
  jangiri: 'ஜாங்கிரி',
  halwa: 'அல்வா',
  mysorepak: 'மைசூர்பாக்',
  mixture: 'மிக்சர்',
  murukku: 'முறுக்கு',
  juice: 'ஜூஸ்',
  soda: 'சோடா',
  cool: 'கூல்',
  drink: 'குளிர்பானம்',
  drinks: 'குளிர்பானம்',
  chocolate: 'சாக்லேட்',
  chips: 'சிப்ஸ்',
  noodles: 'நூடுல்ஸ்',
  maggi: 'மேகி',
  pasta: 'பாஸ்தா',
  pizza: 'பீட்சா',
  burger: 'பர்கர்',
  sandwich: 'சாண்ட்விச்',
  masala: 'மசாலா',
  special: 'ஸ்பெஷல்',
  plain: 'சாதா',
  veg: 'வெஜ்',
  nonveg: 'நான்வெஜ்',
  roast: 'ரோஸ்ட்',
  fry: 'வறுவல்',
  curry: 'கறி',
  gravy: 'கிரேவி',
  soup: 'சூப்',

  // Stationery, clothing & general goods
  pen: 'பேனா',
  pencil: 'பென்சில்',
  eraser: 'ரப்பர்',
  sharpener: 'ஷார்ப்பனர்',
  scale: 'ஸ்கேல்',
  book: 'புத்தகம்',
  notebook: 'நோட்புக்',
  paper: 'காகிதம்',
  file: 'ஃபைல்',
  bag: 'பை',
  bottle: 'பாட்டில்',
  box: 'பெட்டி',
  packet: 'பாக்கெட்',
  pack: 'பேக்',
  cover: 'கவர்',
  shirt: 'சட்டை',
  saree: 'சேலை',
  pant: 'பேண்ட்',
  jeans: 'ஜீன்ஸ்',
  tshirt: 'டீ-ஷர்ட்',
  dhoti: 'வேட்டி',
  towel: 'துண்டு',
  kurti: 'குர்த்தி',
  chudidar: 'சுடிதார்',
  slipper: 'செருப்பு',
  shoe: 'ஷூ',
  shoes: 'ஷூ',
  socks: 'சாக்ஸ்',
  tablet: 'மாத்திரை',
  tablets: 'மாத்திரை',
  syrup: 'சிரப்',
  medicine: 'மருந்து',
  balm: 'பாம்',
  bandage: 'பேண்டேஜ்',
  cotton: 'பஞ்சு',
  bulb: 'பல்ப்',
  wire: 'வயர்',
  switch: 'சுவிட்ச்',
  battery: 'பேட்டரி',
  charger: 'சார்ஜர்',
  cable: 'கேபிள்',
  earphone: 'இயர்போன்',
  mobile: 'மொபைல்',
  phone: 'போன்',
  glass: 'கிளாஸ்',
  cup: 'கப்',
  plate: 'தட்டு',
  spoon: 'ஸ்பூன்',

  // Units & modifiers
  kg: 'கிலோ',
  g: 'கிராம்',
  gm: 'கிராம்',
  gram: 'கிராம்',
  grams: 'கிராம்',
  ltr: 'லிட்டர்',
  litre: 'லிட்டர்',
  liter: 'லிட்டர்',
  ml: 'மி.லி',
  pcs: 'எண்ணிக்கை',
  piece: 'எண்ணிக்கை',
  small: 'சிறிய',
  medium: 'நடுத்தர',
  large: 'பெரிய',
  big: 'பெரிய',
  mini: 'மினி',
  full: 'முழு',
  half: 'அரை',
  quarter: 'கால்',
  hot: 'சூடான',
  cold: 'குளிர்ந்த',
  green: 'பச்சை',
  red: 'சிவப்பு',
  white: 'வெள்ளை',
  black: 'கருப்பு',
  yellow: 'மஞ்சள்',
  blue: 'நீலம்',
  aavin: 'ஆவின்',
  tata: 'டாடா',
  amul: 'அமுல்',
  colgate: 'கோல்கேட்',
  parle: 'பார்லே',
  britannia: 'பிரிட்டானியா',
  nestle: 'நெஸ்லே',
  boost: 'பூஸ்ட்',
  horlicks: 'ஹார்லிக்ஸ்',
  bru: 'புரூ',
  sunrise: 'சன்ரைஸ்',
  lux: 'லக்ஸ்',
  hamam: 'ஹமாம்',
  dettol: 'டெட்டால்',
  lifebuoy: 'லைஃப்பாய்',
  dove: 'டவ்',
  rin: 'ரின்',
  vim: 'விம்',
  harpic: 'ஹார்பிக்',
  clinic: 'கிளினிக்',
  ponds: 'பாண்ட்ஸ்',
  fair: 'ஃபேர்',
  lovely: 'லவ்லி',
  and: 'மற்றும்',
};

const VOWEL_STANDALONE: Record<string, string> = {
  aa: 'ஆ',
  ee: 'ஈ',
  ii: 'ஈ',
  oo: 'ஊ',
  uu: 'ஊ',
  ai: 'ஐ',
  au: 'ஔ',
  ou: 'ஔ',
  ea: 'ஈ',
  a: 'அ',
  e: 'எ',
  i: 'இ',
  o: 'ஒ',
  u: 'உ',
};

const VOWEL_SIGN: Record<string, string> = {
  aa: 'ா',
  ee: 'ீ',
  ii: 'ீ',
  oo: 'ூ',
  uu: 'ூ',
  ai: 'ை',
  au: 'ௌ',
  ou: 'ௌ',
  ea: 'ீ',
  a: '',
  e: 'ெ',
  i: 'ி',
  o: 'ொ',
  u: 'ு',
};

const CONSONANT_MAP: Array<[string, string]> = [
  ['ksh', 'க்ஷ'],
  ['sh', 'ஷ'],
  ['ch', 'ச'],
  ['th', 'த'],
  ['dh', 'த'],
  ['ph', 'ஃப'],
  ['bh', 'ப'],
  ['gh', 'க'],
  ['kh', 'க'],
  ['jh', 'ஜ'],
  ['zh', 'ழ'],
  ['ng', 'ங்'],
  ['nj', 'ஞ'],
  ['ny', 'ஞ'],
  ['nd', 'ண்ட'],
  ['nt', 'ண்ட'],
  ['ck', 'க்க'],
  ['k', 'க'],
  ['c', 'க'],
  ['g', 'க'],
  ['s', 'ச'],
  ['j', 'ஜ'],
  ['t', 'ட'],
  ['d', 'ட'],
  ['n', 'ன'],
  ['p', 'ப'],
  ['b', 'ப'],
  ['f', 'ஃப'],
  ['m', 'ம'],
  ['y', 'ய'],
  ['r', 'ர'],
  ['l', 'ல'],
  ['v', 'வ'],
  ['w', 'வ'],
  ['z', 'ஸ'],
  ['h', 'ஹ'],
  ['q', 'க'],
  ['x', 'க்ஸ'],
];

const PULLI = '்';

function hasTamilChars(text: string): boolean {
  return /[\u0B80-\u0BFF]/.test(text);
}

function transliterateWordToTamil(rawWord: string): string {
  if (!rawWord) return '';
  if (hasTamilChars(rawWord)) return rawWord;
  if (!/[a-zA-Z]/.test(rawWord)) return rawWord;

  const lower = rawWord.toLowerCase();
  if (WORD_MAP[lower]) {
    return WORD_MAP[lower];
  }

  // Handle simple English plurals like "apples" -> "apple"
  if (lower.endsWith('s') && lower.length > 3 && WORD_MAP[lower.slice(0, -1)]) {
    return WORD_MAP[lower.slice(0, -1)];
  }
  if (lower.endsWith('es') && lower.length > 4 && WORD_MAP[lower.slice(0, -2)]) {
    return WORD_MAP[lower.slice(0, -2)];
  }

  let out = '';
  let i = 0;

  while (i < lower.length) {
    const ch = lower[i];
    if (!/[a-z]/.test(ch)) {
      out += rawWord[i];
      i += 1;
      continue;
    }

    // Check standalone vowel at start or after non-consonant
    const twoChar = lower.slice(i, i + 2);
    if (VOWEL_STANDALONE[twoChar]) {
      out += VOWEL_STANDALONE[twoChar];
      i += 2;
      continue;
    }
    if (VOWEL_STANDALONE[ch]) {
      out += VOWEL_STANDALONE[ch];
      i += 1;
      continue;
    }

    // Match longest consonant sequence
    let matchedCons: string | null = null;
    let consLen = 0;
    for (const [latin, tamil] of CONSONANT_MAP) {
      if (lower.startsWith(latin, i)) {
        // Better 'c' pronunciation before e/i/y -> 'ச'
        if (latin === 'c' && /[eiy]/.test(lower[i + 1] || '')) {
          matchedCons = 'ச';
        } else if (latin === 'n' && i === 0) {
          matchedCons = 'ந';
        } else if (latin === 's' && i > 0) {
          matchedCons = 'ஸ';
        } else {
          matchedCons = tamil;
        }
        consLen = latin.length;
        break;
      }
    }

    if (!matchedCons) {
      out += rawWord[i];
      i += 1;
      continue;
    }

    i += consLen;

    // Special case: 'ng' already includes pulli
    if (matchedCons.endsWith(PULLI)) {
      out += matchedCons;
      continue;
    }

    // Look ahead for vowel sign after consonant
    const nextTwo = lower.slice(i, i + 2);
    const nextOne = lower[i] || '';

    if (VOWEL_SIGN[nextTwo] !== undefined && nextTwo.length === 2) {
      out += matchedCons + VOWEL_SIGN[nextTwo];
      i += 2;
    } else if (VOWEL_SIGN[nextOne] !== undefined && nextOne.length === 1) {
      // Silent trailing 'e' in English words like "cake", "plate", "store"
      if (nextOne === 'e' && i === lower.length - 1 && lower.length > 2) {
        out += matchedCons + PULLI;
        i += 1;
      } else {
        out += matchedCons + VOWEL_SIGN[nextOne];
        i += 1;
      }
    } else {
      // No following vowel -> add pulli (halant)
      out += matchedCons + PULLI;
    }
  }

  return out;
}

/**
 * Converts any English text (store name, subtitle, item name) into Tamil script
 * using phrase matches, retail vocabulary, and phonetic transliteration.
 * Preserves existing Tamil text, numbers, and punctuation cleanly.
 */
export function toTamilText(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return '';
  if (hasTamilChars(trimmed) && !/[a-zA-Z]/.test(trimmed)) {
    return trimmed;
  }

  const lowerFull = trimmed.toLowerCase();
  if (PHRASE_MAP[lowerFull]) {
    return PHRASE_MAP[lowerFull];
  }

  // Replace known multi-word phrases inside longer strings first
  let working = trimmed;
  for (const [phrase, tamil] of Object.entries(PHRASE_MAP)) {
    const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`\\b${escaped}\\b`, 'gi');
    working = working.replace(regex, tamil);
  }

  // Convert remaining English word tokens while keeping separators/punctuation intact
  return working.replace(/[A-Za-z]+/g, (word) => transliterateWordToTamil(word));
}

// Phonetic-only map: English words written directly in Tamil script (NO meaning translation!)
// e.g. "Chain Medium" -> "செயின் மீடியம்" (NEVER "நடுத்தர")
const PHONETIC_MAP: Record<string, string> = {
  // Sizes & modifiers (phonetic, NOT translated)
  small: 'ஸ்மால்',
  medium: 'மீடியம்',
  med: 'மெட்',
  large: 'லார்ஜ்',
  big: 'பிக்',
  mini: 'மினி',
  full: 'ஃபுல்',
  half: 'ஹாஃப்',
  quarter: 'குவார்ட்டர்',
  long: 'லாங்',
  short: 'ஷார்ட்',
  thin: 'தின்',
  thick: 'திக்',
  heavy: 'ஹெவி',
  light: 'லைட்',
  soft: 'சாஃப்ட்',
  extra: 'எக்ஸ்ட்ரா',
  single: 'சிங்கிள்',
  double: 'டபுள்',
  triple: 'டிரிபிள்',
  plain: 'பிளெயின்',
  special: 'ஸ்பெஷல்',
  fancy: 'ஃபேன்சி',
  new: 'நியூ',
  old: 'ஓல்ட்',
  model: 'மாடல்',
  design: 'டிசைன்',
  size: 'சைஸ்',
  type: 'டைப்',
  quality: 'குவாலிட்டி',
  super: 'சூப்பர்',
  pure: 'பியூர்',
  matte: 'மேட்',
  antique: 'ஆன்டிக்',
  glossy: 'கிளாஸி',
  micro: 'மைக்ரோ',
  forming: 'பார்மிங்',
  polish: 'பாலிஷ்',
  one: 'ஒன்',
  gram: 'கிராம்',
  grams: 'கிராம்',

  // Colors (phonetic, NOT translated)
  gold: 'கோல்ட்',
  golden: 'கோல்டன்',
  silver: 'சில்வர்',
  red: 'ரெட்',
  green: 'கிரீன்',
  white: 'வைட்',
  black: 'பிளாக்',
  blue: 'ப்ளூ',
  yellow: 'யெல்லோ',
  pink: 'பிங்க்',
  maroon: 'மெரூன்',
  brown: 'பிரவுன்',
  orange: 'ஆரஞ்சு',
  purple: 'பர்பிள்',
  violet: 'வயலட்',
  rose: 'ரோஸ்',
  multi: 'மல்டி',
  color: 'கலர்',
  colour: 'கலர்',
  ad: 'ஏடி',
  cz: 'சிஇஸட்',

  // Jewellery items (phonetic)
  chain: 'செயின்',
  chains: 'செயின்ஸ்',
  covering: 'கவரிங்',
  haram: 'ஹாரம்',
  aaram: 'ஆரம்',
  necklace: 'நெக்லஸ்',
  choker: 'சோக்கர்',
  jhumka: 'ஜும்கா',
  jhumkas: 'ஜும்காஸ்',
  jimikki: 'ஜிமிக்கி',
  earring: 'இயர்ரிங்',
  earrings: 'இயர்ரிங்ஸ்',
  bangle: 'பேங்கிள்',
  bangles: 'பேங்கிள்ஸ்',
  valayal: 'வளையல்',
  ring: 'ரிங்',
  rings: 'ரிங்ஸ்',
  finger: 'பிங்கர்',
  nose: 'நோஸ்',
  pin: 'பின்',
  mukkuthi: 'மூக்குத்தி',
  anklet: 'ஆங்க்லெட்',
  kolusu: 'கொலுசு',
  bracelet: 'பிரேஸ்லெட்',
  pendant: 'பெண்டன்ட்',
  locket: 'லாக்கெட்',
  dollar: 'டாலர்',
  temple: 'டெம்பிள்',
  bridal: 'பிரைடல்',
  lakshmi: 'லக்ஷ்மி',
  pearl: 'பேர்ல்',
  pearls: 'பேர்ல்ஸ்',
  stone: 'ஸ்டோன்',
  stones: 'ஸ்டோன்ஸ்',
  diamond: 'டைமண்ட்',
  ruby: 'ரூபி',
  emerald: 'எமரால்ட்',
  kemp: 'கெம்ப்',
  stud: 'ஸ்டட்',
  studs: 'ஸ்டட்ஸ்',
  drop: 'ட்ராப்',
  drops: 'ட்ராப்ஸ்',
  oddiyanam: 'ஒட்டியாணம்',
  hip: 'ஹிப்',
  belt: 'பெல்ட்',
  vanki: 'வங்கி',
  armlet: 'ஆர்ம்லெட்',
  maang: 'மாங்',
  tikka: 'டிக்கா',
  nethichutti: 'நெத்திச்சுட்டி',
  mugappu: 'முகப்பு',
  thali: 'தாலி',
  mangalsutra: 'மங்களசூத்ரா',
  kodi: 'கொடி',
  set: 'செட்',
  sets: 'செட்ஸ்',
  pair: 'பேர்',
  pairs: 'பேர்ஸ்',
  piece: 'பீஸ்',
  pcs: 'பீஸ்',
  box: 'பாக்ஸ்',
  packet: 'பாக்கெட்',
  pack: 'பேக்',
  bag: 'பேக்',
  cover: 'கவர்',
  clip: 'கிளிப்',
  hair: 'ஹேர்',
  band: 'பேண்ட்',
  bead: 'பீட்',
  beads: 'பீட்ஸ்',
  crystal: 'கிரிஸ்டல்',
  kundan: 'குந்தன்',
  meena: 'மீனா',
  kasu: 'காசு',
  mala: 'மாலா',
  malai: 'மாலை',
  ball: 'பால்',
  balls: 'பால்ஸ்',
  star: 'ஸ்டார்',
  flower: 'பிளவர்',
  leaf: 'லீஃப்',
  round: 'ரவுண்ட்',
  square: 'ஸ்கொயர்',
  flat: 'ஃபிளாட்',
  cut: 'கட்',
  cutting: 'கட்டிங்',
  twist: 'ட்விஸ்ட்',
  rope: 'ரோப்',
  snake: 'ஸ்நேக்',
  wheat: 'வீட்',
  curb: 'கர்ப்',
  figaro: 'பிகாரோ',
  mugapu: 'முகப்பு',
  saradu: 'சரடு',
  kappu: 'காப்பு',
  kada: 'கடா',
  metti: 'மெட்டி',
  toe: 'டோ',
  waist: 'வெய்ஸ்ட்',
  baby: 'பேபி',
  kids: 'கிட்ஸ்',
  ladies: 'லேடீஸ்',
  gents: 'ஜென்ட்ஸ்',
  mens: 'மென்ஸ்',
  women: 'வுமன்',
  womens: 'வுமன்ஸ்',
  bridel: 'பிரைடல்',
  combo: 'காம்போ',
  free: 'ஃப்ரீ',
  gift: 'கிஃப்ட்',
};

function transliteratePhoneticWord(rawWord: string): string {
  if (!rawWord) return '';
  if (hasTamilChars(rawWord)) return rawWord;
  if (!/[a-zA-Z]/.test(rawWord)) return rawWord;

  const lower = rawWord.toLowerCase();
  if (PHONETIC_MAP[lower]) {
    return PHONETIC_MAP[lower];
  }

  let out = '';
  let i = 0;

  while (i < lower.length) {
    const ch = lower[i];
    if (!/[a-z]/.test(ch)) {
      out += rawWord[i];
      i += 1;
      continue;
    }

    const twoChar = lower.slice(i, i + 2);
    if (VOWEL_STANDALONE[twoChar]) {
      out += VOWEL_STANDALONE[twoChar];
      i += 2;
      continue;
    }
    if (VOWEL_STANDALONE[ch]) {
      out += VOWEL_STANDALONE[ch];
      i += 1;
      continue;
    }

    let matchedCons: string | null = null;
    let consLen = 0;
    for (const [latin, tamil] of CONSONANT_MAP) {
      if (lower.startsWith(latin, i)) {
        if (latin === 'c' && /[eiy]/.test(lower[i + 1] || '')) {
          matchedCons = 'ச';
        } else if (latin === 'n' && i === 0) {
          matchedCons = 'ந';
        } else if (latin === 's' && i > 0) {
          matchedCons = 'ஸ';
        } else {
          matchedCons = tamil;
        }
        consLen = latin.length;
        break;
      }
    }

    if (!matchedCons) {
      out += rawWord[i];
      i += 1;
      continue;
    }

    i += consLen;

    if (matchedCons.endsWith(PULLI)) {
      out += matchedCons;
      continue;
    }

    const nextTwo = lower.slice(i, i + 2);
    const nextOne = lower[i] || '';

    if (VOWEL_SIGN[nextTwo] !== undefined && nextTwo.length === 2) {
      out += matchedCons + VOWEL_SIGN[nextTwo];
      i += 2;
    } else if (VOWEL_SIGN[nextOne] !== undefined && nextOne.length === 1) {
      if (nextOne === 'e' && i === lower.length - 1 && lower.length > 2) {
        out += matchedCons + PULLI;
        i += 1;
      } else {
        out += matchedCons + VOWEL_SIGN[nextOne];
        i += 1;
      }
    } else {
      out += matchedCons + PULLI;
    }
  }

  return out;
}

/**
 * Phonetic-only English -> Tamil script transliteration for item names.
 * Never translates words by meaning (e.g. "Chain Medium" -> "செயின் மீடியம்").
 * Preserves any text that already contains Tamil characters completely untouched
 * (so Tamil or mixed Tamil+English names like "குண்டு M" never get altered).
 */
export function transliterateToTamil(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return '';
  if (hasTamilChars(trimmed)) {
    return trimmed;
  }
  return trimmed.replace(/[A-Za-z]+/g, (word) => transliteratePhoneticWord(word));
}
