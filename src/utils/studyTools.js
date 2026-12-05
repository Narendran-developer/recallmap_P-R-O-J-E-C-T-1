const STOP_WORDS = new Set(
  "a about above after again all also am an and any are as at be because been before being below between both but by can could did do does doing down during each few for from further had has have having he her here hers him his how i if in into is it its just me more most my no nor not of off on once only or other our out over own same she should so some such than that the their theirs them then there these they this those through to too under until up very was we were what when where which while who whom why will with would you your".split(" ")
);

function cleanText(text) {
  return (text || "").replace(/\s+/g, " ").trim();
}

export function splitSentences(text) {
  return cleanText(text)
    .split(/(?<=[.!?])\s+(?=[A-Z0-9])/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 40 && s.length <= 300);
}

function wordsOf(sentence) {
  return (sentence.toLowerCase().match(/[a-z][a-z'-]{2,}/g) || []).filter(
    (w) => !STOP_WORDS.has(w)
  );
}

function wordFrequency(text) {
  const freq = {};
  for (const w of wordsOf(text)) freq[w] = (freq[w] || 0) + 1;
  return freq;
}

export function getKeywords(text, count = 10) {
  const freq = wordFrequency(text);
  return Object.entries(freq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, count)
    .map(([word]) => word);
}

function scoreSentences(text) {
  const freq = wordFrequency(text);
  const sentences = splitSentences(text);
  return sentences.map((sentence, index) => {
    const words = wordsOf(sentence);
    const total = words.reduce((sum, w) => sum + (freq[w] || 0), 0);
    let score = words.length ? total / Math.sqrt(words.length) : 0;
    if (index < 3) score *= 1.2;
    if (/\b(is|are|means|refers to|defined as|called)\b/i.test(sentence)) score *= 1.25;
    return { sentence, index, score };
  });
}

export function generateSummary(text, maxSentences = 5) {
  const scored = scoreSentences(text);
  if (scored.length === 0) return [];
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, maxSentences)
    .sort((a, b) => a.index - b.index)
    .map((s) => s.sentence);
}

function pickKeyTerm(sentence, keywords) {
  const lower = sentence.toLowerCase();
  const candidates = keywords.filter((k) => lower.includes(k));
  if (candidates.length === 0) return null;
  return candidates.sort((a, b) => b.length - a.length)[0];
}

export function generateQuestions(text, count = 8) {
  const keywords = getKeywords(text, 25);
  const scored = scoreSentences(text).sort((a, b) => b.score - a.score);
  const questions = [];
  const used = new Set();

  for (const item of scored) {
    if (questions.length >= count) break;
    const term = pickKeyTerm(item.sentence, keywords);
    if (!term || used.has(term)) continue;
    used.add(term);

    const definition = item.sentence.match(/^(.{3,60}?)\s+(is|are|means|refers to)\s+(.+)$/i);
    let question;
    if (definition) {
      question = `What ${definition[2].toLowerCase() === "are" ? "are" : "is"} ${definition[1].trim()}?`;
    } else {
      question = `Explain the role of "${term}" in this topic.`;
    }
    questions.push({
      id: Date.now() + questions.length + Math.random(),
      question,
      answer: item.sentence,
    });
  }
  return questions;
}

function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function generateQuiz(text, count = 5) {
  const keywords = getKeywords(text, 40);
  const scored = scoreSentences(text).sort((a, b) => b.score - a.score);
  const quiz = [];
  const used = new Set();

  for (const item of scored) {
    if (quiz.length >= count) break;
    const term = pickKeyTerm(item.sentence, keywords);
    if (!term || used.has(term)) continue;

    const distractors = shuffle(keywords.filter((k) => k !== term && k.length > 3)).slice(0, 3);
    if (distractors.length < 3) continue;
    used.add(term);

    const blanked = item.sentence.replace(new RegExp(term, "i"), "_____");
    quiz.push({
      id: Date.now() + quiz.length + Math.random(),
      question: `Fill in the blank: ${blanked}`,
      options: shuffle([term, ...distractors]),
      correct: term,
      explanation: item.sentence,
    });
  }
  return quiz;
}