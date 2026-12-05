import { useEffect, useState } from "react";
import { Quote } from "lucide-react";

const QUOTES = [
  // ---------- Study wisdom ----------
  { text: "An investment in knowledge pays the best interest.", who: "Benjamin Franklin", source: "Study wisdom", type: "Study wisdom" },
  { text: "It does not matter how slowly you go as long as you do not stop.", who: "Confucius", source: "Study wisdom", type: "Study wisdom" },
  { text: "Live as if you were to die tomorrow. Learn as if you were to live forever.", who: "Mahatma Gandhi", source: "Study wisdom", type: "Study wisdom" },
  { text: "Education is the most powerful weapon which you can use to change the world.", who: "Nelson Mandela", source: "Study wisdom", type: "Study wisdom" },
  { text: "The beautiful thing about learning is that no one can take it away from you.", who: "B.B. King", source: "Study wisdom", type: "Study wisdom" },
  { text: "I have no special talent. I am only passionately curious.", who: "Albert Einstein", source: "Study wisdom", type: "Study wisdom" },
  { text: "Genius is one percent inspiration and ninety-nine percent perspiration.", who: "Thomas Edison", source: "Study wisdom", type: "Study wisdom" },
  { text: "The more that you read, the more things you will know.", who: "Dr. Seuss", source: "I Can Read With My Eyes Shut!", type: "Study wisdom" },

  // ---------- Anime (study and hard work) ----------
  { text: "Hard work is worthless for those that don't believe in themselves.", who: "Naruto Uzumaki", source: "Naruto", type: "Anime motivation" },
  { text: "A lesson without pain is meaningless.", who: "Edward Elric", source: "Fullmetal Alchemist", type: "Anime motivation" },

  // ---------- RecallMap study tips ----------
  { text: "Don't just re-read your notes. Close them and try to recall. Testing yourself builds memory faster.", who: "RecallMap", source: "Active recall", type: "Study tip" },
  { text: "Review a topic just before you would forget it. That is how spaced repetition makes memories last.", who: "RecallMap", source: "Spaced repetition", type: "Study tip" },
  { text: "Short daily sessions beat one long cram night. Even 20 focused minutes counts.", who: "RecallMap", source: "Consistency", type: "Study tip" },
  { text: "If you can explain a topic in simple words, you really understand it.", who: "RecallMap", source: "Teach to learn", type: "Study tip" },
  { text: "Sleep is part of studying. Your brain stores what you learned while you rest.", who: "RecallMap", source: "Memory science", type: "Study tip" },
  { text: "Rating a flashcard 'Again' is not failure. It is your brain finding what to strengthen.", who: "RecallMap", source: "Flashcards", type: "Study tip" },
  { text: "Turn your hardest topic into five flashcards today. Small cards make big topics manageable.", who: "RecallMap", source: "Break it down", type: "Study tip" },
  { text: "Take a 5 minute break every 25 minutes of study. Rested focus is stronger focus.", who: "RecallMap", source: "Pomodoro method", type: "Study tip" },
  { text: "Mistakes in practice are cheap. Mistakes in the exam are expensive. Test yourself early.", who: "RecallMap", source: "Practice testing", type: "Study tip" },
  { text: "Start with your weakest topic while your energy is high. Easy topics can wait.", who: "RecallMap", source: "Weak topics first", type: "Study tip" },
];

const ROTATE_EVERY_MS = 12000;

function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function MotivationQuote() {
  const [order] = useState(() => shuffle(QUOTES));
  const [index, setIndex] = useState(0);

  function nextQuote() {
    setIndex((current) => (current + 1) % order.length);
  }

  useEffect(() => {
    const timer = setTimeout(nextQuote, ROTATE_EVERY_MS);
    return () => clearTimeout(timer);
  }, [index]);

  const quote = order[index];

    return (
    <div className="quote-card">
      <div className="quote-top">
        <span className="quote-badge">
          <Quote size={14} /> {quote.type}
        </span>
      </div>

      <div className="quote-body" key={index}>
        <p className="quote-text">"{quote.text}"</p>
        <p className="quote-author">
          — {quote.who}, <em>{quote.source}</em>
        </p>
      </div>
    </div>
  );
}


export default MotivationQuote;