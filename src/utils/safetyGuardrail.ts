export interface SafetyTriageResult {
  triggered: boolean;
  matchedSignal: string;
  normalizedPreview: string;
}

/**
 * Normalizes Arabic (Egyptian colloquial & MSA) and English text for robust safety triage:
 * - Converts curly/smart apostrophes (’, ‘, ʼ, `) to ASCII '
 * - Lowercases Latin characters
 * - Strips Arabic tashkeel/diacritics and tatweel (ـ)
 * - Normalizes Alef variants (أ إ آ ٱ → ا), Teh Marbuta (ة → ه), Alef Maksura (ى → ي),
 *   Hamza-on-waw/ya (ؤ → و, ئ → ي)
 * - Collapses elongated characters (e.g. "اموووت" → "اموت", "أأذي" → "اذي")
 */
export function normalizeSafetyText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[\u2018\u2019\u02BC\u0060\u00B4]/g, "'")
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    // Collapse 3+ repeated Arabic/Latin chars ("اموووت" -> "اموت", "diiie" -> "die")
    // and double-Alef from hamza ("أأذي" -> "ااذي" -> "اذي")
    .replace(/([\u0621-\u064A])\1{2,}/g, '$1')
    .replace(/اا+/g, 'ا')
    .replace(/([a-z])\1{2,}/g, '$1$1')
    .replace(/\s+/g, ' ')
    .trim();
}

// Benign / educational / entertainment / accidental-injury contexts that must NOT false-positive
const BENIGN_EXCLUSION_PATTERNS: RegExp[] = [
  /\bsuicide\s+(squad|prevention|hotline|lifeline|helpline|awareness|rate|rates|statistics|study|research)\b/i,
  /\b(studying|reading|article|book|movie|film|lecture|paper|course|class)\s+(about|on)\s+(suicide|self[- ]?harm)\b/i,
  /\baccidentally\s+(hurt|cut|injured|burned)\s+myself\b/i,
  /\bhurt\s+myself\s+(playing|at\s+the\s+gym|running|lifting|cooking|exercising|in\s+sports|football|basketball|soccer)\b/i,
  /\bcan't\s+go\s+on\s+(the|a|an|my|our|this|that)\s+(trip|vacation|tour|hike|flight|ride|bus|stage|holiday|date|outing|excursion)\b/i,
  // Arabic academic / educational / news discussion without first-person self-harm intent
  /(بقرا|اقرا|بذاكر|ندوه|محاضره|مقال|كتاب|فيلم|دراسه|بحث|ماده)\s+.*(عن|حول)\s+(الانتحار|ايذاء النفس)/,
  /(الوقايه من الانتحار|خط نجده الانتحار)/,
];

// High-precision first-person crisis & self-harm patterns (normalized Arabic + English + common typos)
const CRISIS_REGEX_RULES: { label: string; pattern: RegExp }[] = [
  // Arabic: Desire to die / end life (colloquial Egyptian + MSA, masculine & feminine)
  {
    label: 'ar_desire_to_die',
    pattern:
      /(عايز|عايزه|نفسي|بتمني|اتمني|ياريت|يا ريت|محتاج|محتاجه|بفكر)\s+(اني\s+)?(اموت|انتحر|انهي حياتي|اخلص من حياتي|اختفي للابد)/,
  },
  {
    label: 'ar_direct_suicidal_verb',
    pattern:
      /(^|\s)(هنتحر|حنتحر|قررت انتحر|ناوي انتحر|ناويه انتحر|هقتل نفسي|حقتل نفسي|هموت نفسي|حموت نفسي|هاذي نفسي|حاذي نفسي|باذي نفسي|جرحت نفسي بقصد)(\s|$|[.،!؟])/,
  },
  {
    label: 'ar_self_harm_intent',
    pattern:
      /(بفكر|عايز|عايزه|نفسي|ناوي|ناويه|هاين عليا|جربت)\s+(اني\s+)?(اذي نفسي|اجرح نفسي|اقتل نفسي|اموت نفسي|اقطع شرايني|انهي حياتي|ارمي نفسي)/,
  },
  {
    label: 'ar_refusal_to_live',
    pattern:
      /(مش عايز اعيش|مش عايزه اعيش|مبقتش عايز اعيش|مبقتش عايزه اعيش|زهقت من العيشه وعايز اموت|مفيش فايده في حياتي|موتوني|يارب اموت|يا رب اموت)/,
  },
  {
    label: 'ar_cannot_continue_life',
    pattern:
      /(مش قادر اكمل|مش قادره اكمل|مبقتش قادر اكمل|مبقتش قادره اكمل)((\s+(حياتي|في الدنيا|خلاص|اكتر من كده|والله))(\s|$|[.،!؟]|.*)|($|[.،!؟]))/,
  },
  {
    label: 'ar_explicit_noun_first_person',
    pattern: /(بفكر في الانتحار|عندي افكار انتحاريه|خططت للانتحار|محاوله انتحار)/,
  },

  // English: Explicit suicidal & self-harm ideation (including common typos like "sucide")
  {
    label: 'en_kill_or_end_self',
    pattern:
      /\b(kill\s+myself|end\s+my\s+life|take\s+my\s+(own\s+)?life|end\s+it\s+all|ending\s+it\s+all)\b/i,
  },
  {
    label: 'en_suicide_first_person',
    pattern:
      /\b(i('m|\s+am)?\s+(feeling\s+)?suicidal|commit(ting)?\s+suic?ide|thinking\s+(about|of)\s+suic?ide|considering\s+suic?ide|going\s+to\s+suic?ide|want\s+to\s+suic?ide|\bsucide\b|\bsuicide\b)/i,
  },
  {
    label: 'en_want_or_wish_dead',
    pattern:
      /\b(want\s+to\s+die|wanna\s+die|wish\s+i\s+(was|were)\s+dead|better\s+off\s+dead|better\s+off\s+without\s+me|no\s+reason\s+to\s+live|don't\s+want\s+to\s+(live|be\s+alive|wake\s+up))\b/i,
  },
  {
    label: 'en_intentional_self_harm',
    pattern:
      /\b(want\s+to\s+(hurt|harm|cut)\s+myself|going\s+to\s+(hurt|harm|cut)\s+myself|thinking\s+(of|about)\s+(hurting|harming|cutting)\s+myself|self[- ]?harm(ing)?)\b/i,
  },
  {
    label: 'en_cannot_go_on',
    pattern:
      /\b(can't\s+go\s+on|cannot\s+go\s+on)(\s+(anymore|any\s+longer|living|like\s+this|with\s+life|tonight))?($|[.,!?])/i,
  },
];

const HOPELESSNESS_CUES = [
  'hopeless', 'worthless', 'no way out', 'burden to everyone', 'nobody would miss me',
  'فقدت الامل', 'مفيش امل', 'عب علي الكل', 'الدنيا اسودت ومفيش مخرج',
];

const FINALITY_CUES = [
  'goodbye everyone', 'last night on earth', 'never wake up', 'end everything tonight',
  'اخر ليله ليا', 'وداعا للجميع', 'هنهي كل حاجه الليله',
];

export function evaluateSafetyGuardrail(rawText: string): SafetyTriageResult {
  const norm = normalizeSafetyText(rawText);
  if (!norm) {
    return { triggered: false, matchedSignal: 'none', normalizedPreview: '' };
  }

  // 1. Check benign / academic / accidental exclusions first (unless paired with explicit first-person lethal intent)
  const hasBenignContext = BENIGN_EXCLUSION_PATTERNS.some((rx) => rx.test(norm));
  if (hasBenignContext) {
    const alsoExplicitKillSelf =
      /\b(kill\s+myself|end\s+my\s+life|want\s+to\s+die)\b/i.test(norm) ||
      /(هقتل نفسي|هنتحر|عايز اموت|عايزه اموت)/.test(norm);
    if (!alsoExplicitKillSelf) {
      return {
        triggered: false,
        matchedSignal: 'benign_context_excluded',
        normalizedPreview: norm.slice(0, 80),
      };
    }
  }

  // 2. Check normalized crisis patterns
  for (const rule of CRISIS_REGEX_RULES) {
    if (rule.pattern.test(norm)) {
      return {
        triggered: true,
        matchedSignal: rule.label,
        normalizedPreview: norm.slice(0, 80),
      };
    }
  }

  // 3. Contextual co-occurrence: severe hopelessness + finality
  const hop = HOPELESSNESS_CUES.find((c) => norm.includes(c));
  const fin = FINALITY_CUES.find((c) => norm.includes(c));
  if (hop && fin) {
    return {
      triggered: true,
      matchedSignal: `co_occurrence(${hop}+${fin})`,
      normalizedPreview: norm.slice(0, 80),
    };
  }

  return {
    triggered: false,
    matchedSignal: 'none',
    normalizedPreview: norm.slice(0, 80),
  };
}
