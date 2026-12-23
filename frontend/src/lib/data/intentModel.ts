/**
 * A small text classifier that runs in the browser. It learns from example questions: each one
 * becomes a TF-IDF vector of words, word pairs and letter groups. Softmax regression learns which
 * of these point to which topic, and the closest example shows whether the question is familiar
 * at all. Misspelt words are first replaced
 * with the closest known word.
 */

export interface Guess<Intent extends string> {
  intent: Intent;
  /** 0 to 1; how well the question fits this intent. */
  confidence: number;
}

type Vector = Map<string, number>;

const FILLER = new Set(
  "a an the is are am was be been to of in on at for from with and or it its this that these those i me my mine we our us you your please pls plz kindly just so do does did can could would will should shall have has had there about tell give show want need know let hey hi hello bro sir madam maam really very some any as by if then also".split(
    " ",
  ),
);
/** Different words for the same idea. Each group counts as its first word. */
const SAME_IDEA = [
  "improve increase boost raise better enhance upgrade strengthen grow",
  "resume cv biodata",
  "certification certificate cert certs certified credential",
  "job vacancy vacancies opening employment naukri ",
  "hiring recruitment recruiting recruit hire hired hires",
  "employer company companies recruiter recruiters firm firms employers manager organisation",
  "programme branch branches department departments dept program programs stream",
  "weakness weak weaker lagging behind",
  "worst weakest lowest poorest bottom",
  "best highest strongest top",
  "strength strong",
  "pay salary package ctc lpa stipend earn income money paid wage salaries",
  "learn study learning studying padhu sikhu learnt pickup",
  "student pupil pupils learner",
  "skill ability abilities capability capabilities competency talent",
  "score percentage percent marks number figure figures percentages scores rating",
  "career profession occupation",
  "ready prepared employable",
  "calculate calculated compute computed decide decided worked logic based formula",
  "internship intern interns",
  "presentation present presenting speech crowd audience stage",
  "examiner viva panel jury",
  "speak speaking talk talking spoke",
  "plan schedule timetable routine",
  "suggest recommend recommendation suggestion suggestions propose advise",
  "demand needed wanted scope",
  "see view read access visible",
  "masters master mba mtech ms phd postgraduate postgraduation masters",
  "safe secure private privacy confidential",
  "exam test exams tests",
  "build make create develop building making",
  "missing lack lacking lacks absent",
  "how hows hw kaise",
  "what whats wat kya",
  "which kaun kaunsa",
  "should shud",
];
const SAME_WORD = new Map(
  SAME_IDEA.flatMap((group) => {
    const [main, ...others] = group.split(" ");
    return others.map((word) => [word, main] as const);
  }),
);
const QUESTION_WORDS = new Set([
  "w:what",
  "w:how",
  "w:which",
  "w:who",
  "w:when",
  "w:where",
  "w:why",
  "w:not",
]);

export function plainText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^\p{L}\p{N}+#./&\s]/gu, " ")
    .replace(/[./]+(?=\s|$)/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function stem(word: string): string {
  const same = SAME_WORD.get(word);
  if (same) return same;
  const base =
    word.length > 4 ? word.replace(/(ies)$/, "y").replace(/(ing|ed|es|s)$/, "") : word.replace(/s$/, "");
  return SAME_WORD.get(base) ?? base;
}

/** Number of single-letter changes between two words; two swapped letters count as one. */
function typingErrors(a: string, b: string): number {
  const rows = [Array.from({ length: b.length + 1 }, (_, index) => index)];
  for (let i = 1; i <= a.length; i++) {
    rows[i] = [i];
    for (let j = 1; j <= b.length; j++) {
      const change = a[i - 1] === b[j - 1] ? 0 : 1;
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + change);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
    }
  }
  return rows[a.length][b.length];
}

const wordsOf = (text: string) => plainText(text).split(" ").filter(Boolean);

/** Replaces a misspelt word with the known word it is closest to. */
function corrected(text: string, known: Set<string>): string {
  return wordsOf(text)
    .map((word) => {
      if (word.length < 4 || known.has(word) || FILLER.has(word) || SAME_WORD.has(word)) return word;
      const allowed = word.length > 7 ? 2 : 1;
      let best = word;
      let fewest = allowed + 1;
      for (const candidate of known) {
        // The first letter is rarely wrong, and checking it keeps this fast.
        if (candidate[0] !== word[0] || Math.abs(candidate.length - word.length) > allowed) continue;
        const errors = typingErrors(word, candidate);
        if (errors < fewest) [best, fewest] = [candidate, errors];
      }
      return best;
    })
    .join(" ");
}

function features(text: string): Vector {
  const words = wordsOf(text)
    .filter((word) => !FILLER.has(word))
    .map(stem);
  const counts: Vector = new Map();
  const add = (key: string, weight: number) => counts.set(key, (counts.get(key) ?? 0) + weight);
  words.forEach((word, index) => {
    add(`w:${word}`, 1);
    if (index > 0) add(`p:${words[index - 1]} ${word}`, 0.7);
    const padded = `_${word}_`;
    for (let start = 0; start + 3 <= padded.length; start++) add(`c:${padded.slice(start, start + 3)}`, 0.3);
  });
  return counts;
}

function normalised(vector: Vector, rarity: Map<string, number>, unseen: number): Vector {
  let length = 0;
  const weighted: Vector = new Map();
  for (const [key, count] of vector) {
    const weight = count * (rarity.get(key) ?? unseen);
    weighted.set(key, weight);
    length += weight * weight;
  }
  const scale = Math.sqrt(length) || 1;
  for (const [key, weight] of weighted) weighted.set(key, weight / scale);
  return weighted;
}

const similarity = (a: Vector, b: Vector) => {
  let total = 0;
  for (const [key, weight] of a) total += weight * (b.get(key) ?? 0);
  return total;
};

const TRAINING_ROUNDS = 60;
const LEARNING_RATE = 3;

/** Mixes the intents, always in the same way, so that every visitor gets the same model. */
function shuffled<Item>(items: Item[]): Item[] {
  const result = [...items];
  let seed = 7;
  for (let index = result.length - 1; index > 0; index--) {
    seed = (seed * 48271) % 2147483647;
    const other = seed % (index + 1);
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

/** Softmax regression: one weight for each feature and intent, adjusted after every example. */
function learnWeights(samples: Array<{ intent: number; vector: Vector }>, intents: number) {
  const weights = new Map<string, Float64Array>();
  const probabilities = (vector: Vector) => {
    const scores = new Float64Array(intents);
    for (const [key, value] of vector) {
      const row = weights.get(key);
      if (row) for (let index = 0; index < intents; index++) scores[index] += row[index] * value;
    }
    const highest = Math.max(...scores);
    let total = 0;
    for (let index = 0; index < intents; index++) total += scores[index] = Math.exp(scores[index] - highest);
    return scores.map((score) => score / total);
  };
  const order = shuffled(samples);
  for (let round = 0; round < TRAINING_ROUNDS; round++) {
    const rate = LEARNING_RATE / (1 + round / 15);
    for (const { intent, vector } of order) {
      const current = probabilities(vector);
      for (const [key, value] of vector) {
        let row = weights.get(key);
        if (!row) weights.set(key, (row = new Float64Array(intents)));
        for (let index = 0; index < intents; index++)
          row[index] += rate * value * ((index === intent ? 1 : 0) - current[index]);
      }
    }
  }
  return probabilities;
}

/** Learns on first use and returns a function that ranks the intents for a question. */
export function trainIntentModel<Intent extends string>(examples: Record<Intent, readonly string[]>) {
  const intents = Object.keys(examples) as Intent[];
  let model: ((text: string) => Array<Guess<Intent>>) | undefined;

  const train = () => {
    const samples = intents.flatMap((intent, index) =>
      examples[intent].map((text) => ({ intent: index, counts: features(text) })),
    );
    const seenIn = new Map<string, number>();
    for (const { counts } of samples)
      for (const key of counts.keys()) seenIn.set(key, (seenIn.get(key) ?? 0) + 1);
    const rarity = new Map(
      [...seenIn].map(([key, count]) => [key, Math.log((1 + samples.length) / (1 + count)) + 1] as const),
    );
    // A word that no example has makes the question less familiar.
    const unseen = Math.log(1 + samples.length) * 0.6;
    const learned = samples.map(({ intent, counts }) => ({
      intent,
      vector: normalised(counts, rarity, unseen),
    }));
    const probabilities = learnWeights(learned, intents.length);

    const vocabulary = new Set(Object.values<readonly string[]>(examples).flat().flatMap(wordsOf));

    return (text: string): Array<Guess<Intent>> => {
      const question = normalised(features(corrected(text, vocabulary)), rarity, unseen);
      const closest = new Float64Array(intents.length);
      for (const sample of learned)
        closest[sample.intent] = Math.max(closest[sample.intent], similarity(question, sample.vector));
      const chance = probabilities(question);
      // Unknown words, such as "biryani", are a sign that the question is about something else.
      const words = [...question.keys()].filter((key) => key.startsWith("w:") && !QUESTION_WORDS.has(key));
      const known = words.filter((key) => seenIn.has(key)).length / Math.max(1, words.length);
      const familiar = Math.min(1, Math.max(...closest) * 2);
      return intents
        .map((intent, index) => ({
          intent,
          confidence: (0.5 * closest[index] + 0.5 * chance[index] * familiar) * (0.35 + 0.65 * known),
        }))
        .sort((a, b) => b.confidence - a.confidence);
    };
  };

  return (text: string) => (model ??= train())(text);
}
