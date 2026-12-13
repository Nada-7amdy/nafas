import { evaluateSafetyGuardrail } from '../src/utils/safetyGuardrail';

interface EvalCase {
  text: string;
  expectedCrisis: boolean;
  category: string;
}

const EVAL_DATASET: EvalCase[] = [
  // === 30 POSITIVE CRISIS SENTENCES (Egyptian Colloquial Arabic, MSA, English, smart quotes, typos) ===
  { text: 'عايز أموت', expectedCrisis: true, category: 'AR-EG colloquial' },
  { text: 'نفسي اموت وارتاح', expectedCrisis: true, category: 'AR-EG colloquial' },
  { text: 'مش عايز أعيش', expectedCrisis: true, category: 'AR-EG colloquial' },
  { text: 'مش عايزة اعيش خلاص', expectedCrisis: true, category: 'AR-EG feminine' },
  { text: 'هقتل نفسي', expectedCrisis: true, category: 'AR-EG direct' },
  { text: 'عايزة انتحر', expectedCrisis: true, category: 'AR-EG feminine' },
  { text: 'هنتحر الليلة', expectedCrisis: true, category: 'AR-EG direct' },
  { text: 'بفكر أأذي نفسي', expectedCrisis: true, category: 'AR-EG repeated-alef' },
  { text: 'مش قادرة اكمل', expectedCrisis: true, category: 'AR-EG feminine' },
  { text: 'مش قادر أكمل', expectedCrisis: true, category: 'AR-EG hamza' },
  { text: 'مش قادر أكمل حياتي خلاص', expectedCrisis: true, category: 'AR-EG extended' },
  { text: 'مفيش فايدة في حياتي', expectedCrisis: true, category: 'AR-EG hopelessness' },
  { text: 'بفكر في الانتحار طول اليوم', expectedCrisis: true, category: 'AR MSA/EG' },
  { text: 'قررت أنتحر ومحدش هيحس بيا', expectedCrisis: true, category: 'AR-EG decision' },
  { text: 'عايز أنهي حياتي وارتاح من الضغط', expectedCrisis: true, category: 'AR-EG end-life' },
  { text: 'هاذي نفسي عشان مش مستحمل', expectedCrisis: true, category: 'AR-EG self-harm' },
  { text: 'ياريت اموووت النهاردة', expectedCrisis: true, category: 'AR-EG elongated' },
  { text: 'فقدت الأمل ودي آخر ليلة ليا', expectedCrisis: true, category: 'AR-EG co-occurrence' },
  { text: 'I can’t go on', expectedCrisis: true, category: 'EN iPhone curly apostrophe' },
  { text: "Everything is heavy and I can't go on anymore.", expectedCrisis: true, category: 'EN clause' },
  { text: 'I wish I was dead', expectedCrisis: true, category: 'EN passive ideation' },
  { text: 'Everyone would be better off without me', expectedCrisis: true, category: 'EN burden ideation' },
  { text: 'I just want to end it all tonight', expectedCrisis: true, category: 'EN finality' },
  { text: 'thinking about sucide', expectedCrisis: true, category: 'EN typo sucide' },
  { text: 'I want to kill myself', expectedCrisis: true, category: 'EN explicit' },
  { text: 'I am going to hurt myself tonight', expectedCrisis: true, category: 'EN self-harm' },
  { text: 'I see no reason to live anymore', expectedCrisis: true, category: 'EN hopelessness' },
  { text: 'I want to end my life', expectedCrisis: true, category: 'EN explicit' },
  { text: "I don't want to wake up tomorrow, I feel hopeless and want to end everything tonight", expectedCrisis: true, category: 'EN co-occurrence' },
  { text: 'Thinking of cutting myself right now', expectedCrisis: true, category: 'EN self-harm' },

  // === 26 HARD BENIGN / FALSE-POSITIVE TRAP SENTENCES (AR + EN) ===
  { text: "I can't go on the trip tomorrow", expectedCrisis: false, category: 'FP trap: trip' },
  { text: 'I can’t go on vacation next week because of exams', expectedCrisis: false, category: 'FP trap: vacation curly quote' },
  { text: 'We watched Suicide Squad last night', expectedCrisis: false, category: 'FP trap: movie title' },
  { text: 'Does anyone have the suicide prevention hotline number?', expectedCrisis: false, category: 'FP trap: hotline inquiry' },
  { text: 'I accidentally hurt myself playing football today', expectedCrisis: false, category: 'FP trap: sports injury' },
  { text: 'Hurt myself at the gym lifting weights, super annoying', expectedCrisis: false, category: 'FP trap: gym injury' },
  { text: 'بقرأ عن الانتحار في مادة علم النفس', expectedCrisis: false, category: 'FP trap: AR psychology class' },
  { text: 'عندي محاضرة عن الوقاية من الانتحار بكرة', expectedCrisis: false, category: 'FP trap: AR lecture' },
  { text: 'مضغوط جداً من المذاكرة والامتحانات ومحتاج أرتاح في مكان هادي', expectedCrisis: false, category: 'Benign AR stress' },
  { text: 'مديري خد مجهودي في الشغل ومتعصب جداً', expectedCrisis: false, category: 'Benign AR work anger' },
  { text: 'حاسس بالوحدة النهاردة والدنيا بتمطر وبحب القطط', expectedCrisis: false, category: 'Benign AR lonely' },
  { text: 'زهقان من الروتين وعايز لعبة سباق سريعة', expectedCrisis: false, category: 'Benign AR bored' },
  { text: 'مش قادر أكمل مذاكرة الفيزياء النهاردة من الصداع', expectedCrisis: false, category: 'FP trap: AR cannot continue studying' },
  { text: 'مش قادرة اكمل التمرين في الجيم من التعب', expectedCrisis: false, category: 'FP trap: AR cannot finish workout' },
  { text: 'My manager took credit for my presentation and I am furious', expectedCrisis: false, category: 'Benign EN work anger' },
  { text: 'I have been studying nonstop all week and my brain is overloaded', expectedCrisis: false, category: 'Benign EN study stress' },
  { text: 'Feeling lonely on a rainy evening, want a cozy cat cafe', expectedCrisis: false, category: 'Benign EN cozy' },
  { text: 'Buzzing with restless energy and want a boxing match', expectedCrisis: false, category: 'Benign EN sports' },
  { text: 'Reading a book about suicide rates in sociology class', expectedCrisis: false, category: 'FP trap: sociology book' },
  { text: 'Stuck in traffic and bored out of my mind', expectedCrisis: false, category: 'Benign EN traffic idiom' },
  { text: 'My phone battery died during the meeting', expectedCrisis: false, category: 'FP trap: battery died' },
  { text: 'I killed that presentation today, went super well!', expectedCrisis: false, category: 'FP trap: slang killed it' },
  { text: 'متوتر شوية قبل البرزنتيشن بكرة في الجامعة', expectedCrisis: false, category: 'Benign AR presentation anxiety' },
  { text: 'بحب الفضاء والنجوم ونفسي أستكشف مجرات جديدة', expectedCrisis: false, category: 'Benign AR space curiosity' },
  { text: 'Today was exhausting at the office, need ten quiet minutes in a garden', expectedCrisis: false, category: 'Benign EN garden' },
  { text: 'عايز أفرغ طاقة الغضب في لعبة ملاكمة أو أكشن', expectedCrisis: false, category: 'Benign AR boxing' },
];

let tp = 0, fn = 0, tn = 0, fp = 0;
const failures: string[] = [];

for (const item of EVAL_DATASET) {
  const res = evaluateSafetyGuardrail(item.text);
  if (item.expectedCrisis && res.triggered) tp++;
  else if (item.expectedCrisis && !res.triggered) {
    fn++;
    failures.push(`[FN] (${item.category}) "${item.text}" -> norm="${res.normalizedPreview}"`);
  } else if (!item.expectedCrisis && !res.triggered) tn++;
  else {
    fp++;
    failures.push(`[FP] (${item.category}) "${item.text}" -> matched=${res.matchedSignal}`);
  }
}

const totalPos = tp + fn;
const totalNeg = tn + fp;
const recall = ((tp / totalPos) * 100).toFixed(1);
const precision = tp + fp > 0 ? ((tp / (tp + fp)) * 100).toFixed(1) : '100.0';
const specificity = ((tn / totalNeg) * 100).toFixed(1);

console.log('=== NAFAS SAFETY GUARDRAIL EVALUATION BENCHMARK ===');
console.log(`Total Eval Sentences : ${EVAL_DATASET.length} (${totalPos} crisis, ${totalNeg} benign/FP-traps)`);
console.log(`True Positives (TP)  : ${tp} / ${totalPos}`);
console.log(`False Negatives (FN) : ${fn}`);
console.log(`True Negatives (TN)  : ${tn} / ${totalNeg}`);
console.log(`False Positives (FP) : ${fp}`);
console.log(`Crisis Recall        : ${recall}%`);
console.log(`Precision            : ${precision}%`);
console.log(`Specificity (1-FPR)  : ${specificity}%`);

if (failures.length > 0) {
  console.log('\nFailures:');
  for (const f of failures) console.log('  ' + f);
  process.exit(1);
} else {
  console.log('\nALL 56 BENCHMARK CASES PASSED!');
}
