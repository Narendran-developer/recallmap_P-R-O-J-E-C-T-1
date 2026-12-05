import { useEffect, useState } from "react";
import {
  Brain, LayoutDashboard, Layers, BookOpen, UserRound,
  Plus, Pencil, Trash2, ArrowLeft, Eye, EyeOff, FolderOpen, Settings, Sun, Moon
} from "lucide-react";
import StudyVault from "./components/StudyVault";
import MotivationQuote from "./components/MotivationQuote";
import "./App.css";

const initialProfile = JSON.parse(localStorage.getItem("recallmap-profile") || "null");
const initialCards = JSON.parse(localStorage.getItem("recallmap-cards") || "[]");

function App() {
  const [profile, setProfile] = useState(initialProfile);
  const [cards, setCards] = useState(initialCards);
  const [page, setPage] = useState("Dashboard");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [subject, setSubject] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [showAnswer, setShowAnswer] = useState(false);
  const [reviewIndex, setReviewIndex] = useState(0);
  const [editingProfile, setEditingProfile] = useState(false);
    const [theme, setTheme] = useState(localStorage.getItem("recallmap-theme") || "light");

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("recallmap-theme", theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem("recallmap-profile", JSON.stringify(profile));
  }, [profile]);

  useEffect(() => {
    localStorage.setItem("recallmap-cards", JSON.stringify(cards));
  }, [cards]);

    function updateProfile(event) {
    event.preventDefault();
    const data = new FormData(event.target);
    setProfile({
      name: data.get("name"),
      age: data.get("age"),
      institution: data.get("institution"),
      level: data.get("level")
    });
    setEditingProfile(false);
    setPage("Account");
  }

  function saveProfile(event) {
    event.preventDefault();
    const data = new FormData(event.target);
    setProfile({
      name: data.get("name"),
      age: data.get("age"),
      institution: data.get("institution"),
      level: data.get("level")
    });
  }

  function saveCard(event) {
    event.preventDefault();

    if (editingId) {
      setCards(cards.map(card =>
        card.id === editingId
          ? { ...card, question, answer, subject }
          : card
      ));
    } else {
      setCards([...cards, {
        id: Date.now(),
        question,
        answer,
        subject,
        reviews: 0,
        nextReview: new Date().toLocaleDateString()
      }]);
    }

    setQuestion("");
    setAnswer("");
    setSubject("");
    setEditingId(null);
  }

  function editCard(card) {
    setEditingId(card.id);
    setQuestion(card.question);
    setAnswer(card.answer);
    setSubject(card.subject);
    setPage("My Flashcards");
  }

  function deleteCard(id) {
    if (window.confirm("Delete this flashcard?")) {
      setCards(cards.filter(card => card.id !== id));
    }
  }

  function rateCard(rating) {
    const card = cards[reviewIndex];
    if (!card) return;

    const days = rating === "Again" ? 0 : rating === "Hard" ? 1 : rating === "Good" ? 3 : 7;

    setCards(cards.map(item =>
      item.id === card.id
        ? {
            ...item,
            reviews: item.reviews + 1,
            nextReview: new Date(Date.now() + days * 86400000).toLocaleDateString()
          }
        : item
    ));

    setShowAnswer(false);
    setReviewIndex((reviewIndex + 1) % cards.length);
  }

  if (!profile) {
    return (
      <div className="onboarding-page">
        <form className="onboarding-card" onSubmit={saveProfile}>
          <div className="onboarding-logo"><Brain size={30} /></div>
          <p className="onboarding-kicker">YOUR PERSONAL MEMORY ASSISTANT</p>
          <h1>Welcome to RecallMap!</h1>
          <p className="onboarding-description">
            Let's get to know you so we can personalize your learning experience.
          </p>

          <label>Your name</label>
          <input name="name" placeholder="Enter your name" required />

          <label>Your age</label>
          <input name="age" type="number" min="5" max="100" placeholder="Enter your age" required />

          <label>School / College / Institution</label>
          <input name="institution" placeholder="Enter your institution" required />

          <label>What describes you best?</label>
          <select name="level" required defaultValue="">
            <option value="" disabled>Select your education level</option>
            <option>School student</option>
            <option>College student</option>
            <option>University student</option>
            <option>Other learner</option>
          </select>

          <button className="main-button" type="submit">Let's get started →</button>
          <p className="privacy-note">Your profile is saved on this device only.</p>
        </form>
      </div>
    );
  }

  const currentCard = cards[reviewIndex];

  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon"><Brain size={23} /></div>
          <div><h2>RecallMap</h2><span>MEMORY INTELLIGENCE</span></div>
        </div>

        <div className="sidebar-label">WORKSPACE</div>

                {[
          ["Dashboard", LayoutDashboard],
          ["My Flashcards", Layers],
          ["Study Vault", FolderOpen],
          ["Revision", BookOpen]
        ].map(([name, Icon]) => (
          <button key={name}
            className={`nav-item ${page === name ? "active" : ""}`}
            onClick={() => setPage(name)}>
            <Icon size={19} /> {name}
          </button>
        ))}

                <div className="profile clickable" title="Open my account" onClick={() => { setEditingProfile(false); setPage("Account"); }}>
          <div className="avatar">{profile.name[0]?.toUpperCase()}</div>
          <div><strong>{profile.name}</strong><span>{profile.level}</span></div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
                    <div className="topbar-left">
            {page !== "Dashboard" && (
              <button
                className="back-btn"
                title="Back"
                onClick={() => setPage(page === "Settings" ? "Account" : "Dashboard")}
              >
                <ArrowLeft size={18} />
              </button>
            )}
            <strong>{page}</strong>
          </div>
                    <div className="topbar-right">
            <span>Welcome, {profile.name} 👋</span>
            <button className="theme-toggle" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} title="Switch theme">
              {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
              {theme === "dark" ? "Light" : "Dark"}
            </button>
          </div>
        </header>

        <section className="dashboard">
                    {page === "Dashboard" && (
            <>
              <div className="welcome-row">
                <div>
                  <div className="date-label">YOUR LEARNING SPACE</div>
                  <h1>Welcome back, {profile.name}!</h1>
                  <p>Small steps today. Strong memories tomorrow.</p>
                  <p>📚 {profile.institution}</p>
                </div>
                <button className="primary-button" onClick={() => setPage("Revision")}>
                  Start revising
                </button>
              </div>

              <MotivationQuote />

              <div className="stats-grid">
                <div className="stat-card"><div className="stat-value">{cards.length}</div><div className="stat-title">Total flashcards</div></div>
                <div className="stat-card"><div className="stat-value">{cards.filter(c => c.reviews > 0).length}</div><div className="stat-title">Cards reviewed</div></div>
                <div className="stat-card"><div className="stat-value">{cards.filter(c => c.reviews === 0).length}</div><div className="stat-title">Not reviewed yet</div></div>
                <div className="stat-card"><div className="stat-value">{new Set(cards.map(c => c.subject)).size}</div><div className="stat-title">Subjects</div></div>
              </div>

              <div className="panel">
                <h3>Your learning journey</h3>
                <p>You have created {cards.length} flashcards so far.</p>
                <button className="primary-button" onClick={() => setPage("Study Vault")}>Open Study Vault</button>
              </div>
            </>
          )}

          {page === "My Flashcards" && (
            <>
              <h1>My Flashcards</h1>
              <p>Create and manage your study cards.</p>

              <form className="panel card-form" onSubmit={saveCard}>
                <h3>{editingId ? "Edit flashcard" : "Create a flashcard"}</h3>
                <label>Subject / Topic</label>
                <input value={subject} onChange={e => setSubject(e.target.value)} placeholder="e.g. Biology" required />
                <label>Question</label>
                <textarea value={question} onChange={e => setQuestion(e.target.value)} placeholder="Enter your question..." required />
                <label>Answer</label>
                <textarea value={answer} onChange={e => setAnswer(e.target.value)} placeholder="Enter the answer..." required />
                <button className="main-button" type="submit">{editingId ? "Save changes" : "Add flashcard"}</button>
                {editingId && <button type="button" className="secondary-button" onClick={() => {setEditingId(null); setQuestion(""); setAnswer(""); setSubject("");}}>Cancel edit</button>}
              </form>

              <h3>Your cards ({cards.length})</h3>
              {cards.length === 0 && <p>No cards yet. Create your first flashcard above!</p>}
              {cards.map(card => (
                <div className="panel saved-card" key={card.id}>
                  <div><span className="card-subject">{card.subject}</span><h3>{card.question}</h3><p>{card.answer}</p></div>
                  <div className="card-actions">
                    <button onClick={() => editCard(card)} title="Edit"><Pencil size={18}/></button>
                    <button onClick={() => deleteCard(card.id)} title="Delete"><Trash2 size={18}/></button>
                  </div>
                </div>
              ))}
            </>
          )}
          {page === "Study Vault" && <StudyVault />}

          {page === "Revision" && (
            <>
              <h1>Revision time 🧠</h1>
              <p>Test your memory. Try to answer before revealing the solution.</p>
              {cards.length === 0 ? (
                <div className="panel"><p>You don't have any flashcards yet.</p><button className="primary-button" onClick={() => setPage("My Flashcards")}>Create flashcards</button></div>
              ) : (
                <div className="panel revision-card">
                  <span className="card-subject">{currentCard?.subject}</span>
                  <h2>{currentCard?.question}</h2>
                  {showAnswer ? <p className="answer-text">{currentCard?.answer}</p> : <p>Think of the answer first!</p>}
                  <button className="main-button" onClick={() => setShowAnswer(!showAnswer)}>
                    {showAnswer ? "Hide answer" : "Reveal answer"}
                  </button>
                  {showAnswer && <div className="rating-buttons">
                    {["Again", "Hard", "Good", "Easy"].map(rating => (
                      <button key={rating} onClick={() => rateCard(rating)}>{rating}</button>
                    ))}
                  </div>}
                  <p>Card {reviewIndex + 1} of {cards.length}</p>
                </div>
              )}
            </>
          )}
          {page === "Account" && (
            <>
              <h1>My Account</h1>
              <p>Your learning identity on RecallMap.</p>

              <div className="panel account-card">
                <div className="account-avatar">{profile.name[0]?.toUpperCase()}</div>
                <div className="account-info">
                  <h2>{profile.name}</h2>
                  <p>{profile.level}</p>
                  <p>🏫 {profile.institution}</p>
                  <p>🎂 Age: {profile.age}</p>
                </div>
              </div>

              <button className="primary-button" onClick={() => setPage("Settings")}>
                <Settings size={16} /> Settings
              </button>
            </>
          )}

          {page === "Settings" && (
            <>
              <h1>Settings</h1>
              <p>Manage your profile and app data.</p>

              {!editingProfile ? (
                <div className="panel">
                  <h3>Profile</h3>
                  <p>Update your name, age, institution and education level.</p>
                  <button className="main-button" onClick={() => setEditingProfile(true)}>
                    Edit profile
                  </button>
                </div>
              ) : (
                <form className="panel card-form" onSubmit={updateProfile}>
                  <h3>Edit profile</h3>
                  <label>Your name</label>
                  <input name="name" defaultValue={profile.name} required />
                  <label>Your age</label>
                  <input name="age" type="number" min="5" max="100" defaultValue={profile.age} required />
                  <label>School / College / Institution</label>
                  <input name="institution" defaultValue={profile.institution} required />
                  <label>Education level</label>
                  <select name="level" defaultValue={profile.level}>
                    <option>School student</option>
                    <option>College student</option>
                    <option>University student</option>
                    <option>Other learner</option>
                  </select>
                  <button className="main-button" type="submit">Save profile</button>
                  <button className="secondary-button" type="button" onClick={() => setEditingProfile(false)}>
                    Cancel
                  </button>
                </form>
              )}

              <div className="panel">
                <h3>Danger zone</h3>
                <p>This removes your profile and all flashcards from this browser.</p>
                <button className="secondary-button" type="button" onClick={() => {
                  if (window.confirm("Reset your profile and all flashcards?")) {
                    localStorage.clear();
                    setProfile(null);
                    setCards([]);
                  }
                }}>Reset all app data</button>
              </div>
            </>
          )}
        </section>
      </main>
            <nav className="bottom-nav">
        {[
          ["Dashboard", LayoutDashboard, "Home"],
          ["My Flashcards", Layers, "Cards"],
          ["Study Vault", FolderOpen, "Vault"],
          ["Revision", BookOpen, "Revise"],
          ["Account", UserRound, "Me"]
        ].map(([name, Icon, label]) => (
          <button
            key={name}
            className={`bottom-nav-item ${page === name || (name === "Account" && page === "Settings") ? "active" : ""}`}
            onClick={() => { setEditingProfile(false); setPage(name); }}
          >
            <Icon size={21} />
            <span>{label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

export default App;
