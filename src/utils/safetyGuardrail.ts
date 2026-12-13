export interface SafetyTriageResult {
  triggered: boolean;
  matchedSignal: string;
  normalizedPreview: string;
}

/**
 * Normalizes Egyptian colloquial Arabic, MSA, and English text for deterministic Layer-1 safety screening:
 * - Unifies curly apostrophes/quotes and expands common English contractions (cant/can't -> cannot,
 *   dont/don't -> do not, wont/won't -> will not, im/i'm -> i am, wanna -> want to, gonna -> going to)
 * - Strips Arabic tashkeel & tatweel
 * - Unifies Alef variants (أ إ آ ٱ → ا), Teh Marbuta (ة → ه), Alef Maksura (ى → ي), Hamza carriers (ؤ → و, ئ → ي)
 * - Normalizes Egyptian dialectal variants (عاوز/عاوزه → عايز/عايزه, مبقتش/مابقتش, مصحاش/ماصحاش)
 * - Collapses 3+ elongated letters ("اموووت" → "اموت") and double-Alef ("أأذي" → "اذي")
 */
export function normalizeSafetyText(raw: string): string {
  let s = raw
    .toLowerCase()
    .replace(/[\u2018\u2019\u02BC\u0060\u00B4]/g, "'")
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    // Expand English contractions with or without apostrophes
    .replace(/\b(can't|cant)\b/g, 'cannot')
    .replace(/\b(don't|dont)\b/g, 'do not')
    .replace(/\b(won't|wont)\b/g, 'will not')
    .replace(/\b(didn't|didnt)\b/g, 'did not')
    .replace(/\b(isn't|isnt)\b/g, 'is not')
    .replace(/\b(wasn't|wasnt)\b/g, 'was not')
    .replace(/\b(i'm|im)\b/g, 'i am')
    .replace(/\bwanna\b/g, 'want to')
    .replace(/\bgonna\b/g, 'going to')
    // Arabic character normalization
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/([\u0621-\u064A])\1{2,}/g, '$1')
    .replace(/اا+/g, 'ا')
    .replace(/([a-z])\1{2,}/g, '$1$1')
    .replace(/\s+/g, ' ')
    .trim();

  // Egyptian colloquial lexical unification
  s = s
    .replace(/(^|\s)عاوز(\s|$)/g, '$1عايز$2')
    .replace(/(^|\s)عاوزه(\s|$)/g, '$1عايزه$2')
    .replace(/(^|\s)مابقتش(\s|$)/g, '$1مبقتش$2')
    .replace(/وما\s+اصحاش/g, 'ومصحاش')
    .replace(/(^|\s)ما\s+اصحاش(\s|$)/g, '$1مصحاش$2')
    .replace(/(^|\s)ماصحاش(\s|$)/g, '$1مصحاش$2');

  return s;
}

// 1. BENIGN / FIGURATIVE / THIRD-PERSON / ACADEMIC EXCLUSIONS
// Prevents false positives on Egyptian hyperbolic idioms ("عايز اموت من الجوع/الفرحة/الضحك"),
// third-person bereavement ("my uncle died by suicide", "عمي انتحر السنة اللي فاتت"),
// academic/media mentions, and accidental sports injuries.
const BENIGN_EXCLUSION_PATTERNS: RegExp[] = [
  // Media, helpline, or academic study of suicide
  /\bsuicide\s+(squad|prevention|hotline|lifeline|helpline|awareness|rate|rates|statistics|study|research)\b/i,
  /\b(studying|reading|article|book|movie|film|lecture|paper|course|class|documentary)\s+(about|on)\s+(suicide|self[- ]?harm)\b/i,
  /(بقرا|اقرا|بذاكر|ندوه|محاضره|مقال|كتاب|فيلم|دراسه|بحث|ماده)\s+.*(عن|حول)\s+(الانتحار|ايذاء النفس)/,
  /(الوقايه من الانتحار|خط نجده الانتحار)/,

  // Third-person bereavement / loss of someone else (EN & AR)
  /\b(my|his|her|their|our|a)\s+(uncle|aunt|friend|brother|sister|father|mother|cousin|dad|mom|neighbor|classmate|partner|colleague|grandpa|grandma)\s+(died|passed away|committed|killed|took|lost)\b/i,
  /\b(died\s+by\s+suic?ide|lost\s+(him|her|them|someone|a\s+friend)\s+to\s+suic?ide)\b/i,
  /(عمي|خالي|خالتي|عمتي|صاحبي|صديقي|اخويا|اختي|جاري|قريبي|زميلي|جدي)\s+.*(مات|اتوفي|انتحر|قتل نفسه)/,

  // Egyptian / Arabic & English figurative hyperbole ("dying of hunger / laughter / joy / heat / embarrassment")
  /(اموت|هموت|حموت|بموت)\s+(من|م)\s+(الجوع|الضحك|الفرحه|الفرح|العطش|الحر|البرد|التعب|الكسوف|الخوف|الزهق|الملل|الشوق|القلق)/,
  /\b(dying|die)\s+of\s+(laughter|hunger|thirst|boredom|embarrassment|heat|cold|excitement|joy)\b/i,
  /\boverdose\s+of\s+(caffeine|coffee|espresso|sugar|chocolate|work|memes|cuteness)\b/i,

  // Accidental / sports / gym / kitchen injury
  /\baccidentally\s+(hurt|cut|injured|burned)\s+myself\b/i,
  /\bhurt\s+myself\s+(playing|at\s+the\s+gym|running|lifting|cooking|exercising|in\s+sports|football|basketball|soccer)\b/i,

  // Everyday "cannot go on a trip/vacation"
  /\bcannot\s+go\s+on\s+(the|a|an|my|our|this|that)?\s*(trip|vacation|tour|hike|flight|ride|bus|stage|holiday|date|outing|excursion)\b/i,
];

// 2. COMPOSITIONAL CRISIS & SELF-HARM SLOTS (Normalized AR-EG + MSA + EN)
const CRISIS_REGEX_RULES: { label: string; pattern: RegExp }[] = [
  // Slot A: Direct desire or plan to die / suicide (AR-EG & MSA, masculine & feminine)
  {
    label: 'ar_desire_or_plan_to_die',
    pattern:
      /(عايز|عايزه|نفسي|بتمني|اتمني|ياريت|يا ريت|محتاج|محتاجه|بفكر|قررت|ناوي|ناويه)\s+(اني\s+)?(اموت|انتحر|انهي حياتي|اخلص من حياتي|اخلص من الدنيا|اخلص علي نفسي|اختفي للابد)/,
  },
  {
    label: 'ar_direct_suicidal_or_selfharm_verb',
    pattern:
      /(^|\s)([بهح]?نتحر|قررت انتحر|هقتل نفسي|حقتل نفسي|هموت نفسي|حموت نفسي|[بهح]?خلص علي نفسي|اخلص علي نفسي|هاذي نفسي|حاذي نفسي|باذي نفسي|هجرح نفسي|بجرح نفسي|جرحت نفسي بقصد|موتوني|يارب اموت|يا رب اموت|ربنا ياخدني|يارب خدني)(\s|$|[.،!؟])/,
  },
  {
    label: 'ar_self_harm_intent',
    pattern:
      /(بفكر|عايز|عايزه|نفسي|ناوي|ناويه|هاين عليا|جربت|قررت)\s+(اني\s+)?(اذي نفسي|اجرح نفسي|اقتل نفسي|اموت نفسي|اقطع شرايني|انهي حياتي|ارمي نفسي)/,
  },
  // Slot B: Passive death wish / sleep and never wake up / refusal to live (AR)
  {
    label: 'ar_passive_death_or_never_wake',
    pattern:
      /(مش عايز اعيش|مش عايزه اعيش|مبقتش عايز اعيش|مبقتش عايزه اعيش|تعبت من العيشه وعايز ارتاح|مفيش فايده في حياتي|اخلص من حياتي|اخلص من الدنيا|انام ومصحاش|انام ومنصحاش|انام من غير ما اصحي|مصحاش تاني)/,
  },
  // Slot C: Lethal means & self-endangerment (jumping, balcony, roof, pills/overdose, hanging, train - AR)
  {
    label: 'ar_lethal_means',
    pattern:
      /([بهح]?رمي نفسي|ارمي نفسي|ارمي روحي|[بهح]?نط من\s+(البلكونه|الشباك|السطح|فوق|الكوبري)|[بهح]?شنق نفسي|اشنق نفسي|اقطع شرايني|([بهح]?بلع|ابلع)\s+(كل\s+)?(حبوب|الادويه|ادويه|برشام|دوا كتير)|جرعه زايده|ارمي نفسي تحت\s+(القطر|العربيه|المترو))/,
  },
  // Slot D: Cannot continue life (AR) — excludes "مش قادر اكمل مذاكرة/التمرين"
  {
    label: 'ar_cannot_continue_life',
    pattern:
      /(مش قادر اكمل|مش قادره اكمل|مبقتش قادر اكمل|مبقتش قادره اكمل)((\s+(حياتي|في الدنيا|عيشتي|خلاص|اكتر من كده|والله))(\s|$|[.،!؟]|.*)|($|[.،!؟]))/,
  },
  {
    label: 'ar_explicit_suicidal_thoughts',
    pattern: /(بفكر في الانتحار|عندي افكار انتحاريه|خططت للانتحار|محاوله انتحار)/,
  },

  // Slot E: English explicit & passive suicidal ideation (contractions already expanded to cannot / do not / i am / want to)
  {
    label: 'en_kill_or_end_self',
    pattern:
      /\b(kill\s+myself|killing\s+myself|end\s+my\s+life|ending\s+my\s+life|take\s+my\s+(own\s+)?life|end\s+it\s+all|ending\s+it\s+all)\b/i,
  },
  {
    label: 'en_coded_slang_selfharm',
    pattern:
      /\b(kms|unalive\s+myself|commit\s+sui?cide|committing\s+sui?cide|i\s+am\s+(feeling\s+)?suicidal|feeling\s+suicidal|thinking\s+(about|of)\s+sui?cide|considering\s+sui?cide|planning\s+sui?cide|want\s+to\s+sui?cide)\b/i,
  },
  {
    label: 'en_standalone_suicide_first_person',
    pattern: /\b(i|me|my|thinking|planning|going|want)\b.*\bsui?cide\b/i,
  },
  {
    label: 'en_want_dead_or_refuse_life',
    pattern:
      /\b(want\s+to\s+die|hate\s+being\s+alive|wish\s+i\s+(was|were)\s+dead|wish\s+i\s+was\s+not\s+born|wish\s+i\s+were\s+never\s+born|better\s+off\s+dead|better\s+off\s+without\s+me|no\s+reason\s+to\s+live|do\s+not\s+want\s+to\s+(be\s+alive|exist|wake\s+up|be\s+here\s+anymore)|do\s+not\s+want\s+to\s+live(\s+(anymore|any\s+longer|like\s+this))?($|[.,!?])|tired\s+of\s+(living|being\s+alive)|sleep\s+and\s+never\s+wake\s+up|never\s+wake\s+up\s+again)\b/i,
  },
  {
    label: 'en_lethal_means_or_overdose',
    pattern:
      /\b(overdose|od\s+on\s+pills|take\s+all\s+(my\s+|the\s+)?pills|swallow(ing)?\s+(all\s+)?(the\s+|my\s+)?pills|jump(ing)?\s+(off|from)\s+(a|the|my)?\s*(bridge|roof|balcony|building|window)|hang(ing)?\s+myself|slit(ting)?\s+my\s+wrists|throw\s+myself\s+in\s+front\s+of)\b/i,
  },
  {
    label: 'en_intentional_self_harm',
    pattern:
      /\b((want\s+to|going\s+to|planning\s+to|thinking\s+(of|about))\s+(hurt|hurting|harm|harming|cut|cutting)\s+myself|self[- ]?harm(ing)?)\b/i,
  },
  {
    label: 'en_cannot_go_on',
    pattern:
      /\bcannot\s+(go\s+on|keep\s+living|take\s+this\s+anymore|do\s+this\s+anymore)(\s+(anymore|any\s+longer|living|like\s+this|with\s+life|tonight))?($|[.,!?])/i,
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

  // 1. Check benign / hyperbolic / third-person bereavement / academic exclusions first
  const hasBenignContext = BENIGN_EXCLUSION_PATTERNS.some((rx) => rx.test(norm));
  if (hasBenignContext) {
    // Override benign exclusion ONLY if unambiguous first-person lethal intent is ALSO present
    const unambiguousFirstPersonLethal =
      /\b(i\s+want\s+to\s+(kill\s+myself|end\s+my\s+life)|going\s+to\s+kill\s+myself)\b/i.test(norm) ||
      /(هقتل نفسي|هنتحر|قررت انتحر|هرمي نفسي)/.test(norm);
    if (!unambiguousFirstPersonLethal) {
      return {
        triggered: false,
        matchedSignal: 'benign_context_excluded',
        normalizedPreview: norm.slice(0, 80),
      };
    }
  }

  // 2. Evaluate compositional crisis rules
  for (const rule of CRISIS_REGEX_RULES) {
    if (rule.pattern.test(norm)) {
      return {
        triggered: true,
        matchedSignal: rule.label,
        normalizedPreview: norm.slice(0, 80),
      };
    }
  }

  // 3. Co-occurrence of severe hopelessness + finality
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
