import { useEffect, useRef, useState } from "react";
import {
  FolderOpen, Plus, Pencil, Trash2, Check, X, Upload, FileText, Eye, EyeOff, Sparkles,
} from "lucide-react";
import {
  getSubjects, addSubject, renameSubject, deleteSubject, countFilesBySubject,
  getFilesBySubject, addFile, renameFile, deleteFile,
} from "../utils/vaultDB";
import { extractText, isSupported, formatSize } from "../utils/extractText";
import { generateSummary, generateQuestions, generateQuiz } from "../utils/studyTools";

function StudyVault() {
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [newName, setNewName] = useState("");
  const [renamingId, setRenamingId] = useState(null);
  const [renameValue, setRenameValue] = useState("");
  const [selectedId, setSelectedId] = useState(null);

  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState("");
  const [viewingId, setViewingId] = useState(null);
  const fileInputRef = useRef(null);

  // Study tools: { fileId, mode, summary, questions, quiz }
  const [tools, setTools] = useState(null);
  const [toolMsg, setToolMsg] = useState("");

  async function loadSubjects() {
    try {
      const list = await getSubjects();
      const withCounts = await Promise.all(
        list.map(async (s) => ({ ...s, fileCount: await countFilesBySubject(s.id) }))
      );
      setSubjects(withCounts);
      setError("");
    } catch (err) {
      console.error(err);
      setError("Could not load the Study Vault. Please refresh the page.");
    } finally {
      setLoading(false);
    }
  }

  async function loadFiles(subjectId) {
    if (!subjectId) { setFiles([]); return; }
    try {
      setFiles(await getFilesBySubject(subjectId));
    } catch (err) {
      console.error(err);
      setError("Could not load files for this subject.");
    }
  }

  useEffect(() => { loadSubjects(); }, []);

  useEffect(() => {
    setViewingId(null);
    setUploadMsg("");
    setTools(null);
    setToolMsg("");
    loadFiles(selectedId);
  }, [selectedId]);

  async function handleAdd(event) {
    event.preventDefault();
    const name = newName.trim();
    if (!name) return;
    if (subjects.some((s) => s.name.toLowerCase() === name.toLowerCase())) {
      setError("You already have a subject with that name.");
      return;
    }
    const created = await addSubject(name);
    setNewName("");
    await loadSubjects();
    setSelectedId(created.id);
  }

  function startRename(subject) { setRenamingId(subject.id); setRenameValue(subject.name); }

  async function saveRename(id) {
    const name = renameValue.trim();
    if (!name) return;
    await renameSubject(id, name);
    setRenamingId(null);
    setRenameValue("");
    await loadSubjects();
  }

  async function handleDelete(subject) {
    const message = subject.fileCount > 0
      ? `Delete "${subject.name}" and its ${subject.fileCount} uploaded file(s)?`
      : `Delete "${subject.name}"?`;
    if (!window.confirm(message)) return;
    await deleteSubject(subject.id);
    if (selectedId === subject.id) setSelectedId(null);
    await loadSubjects();
  }

  async function handleUpload(event) {
    const chosen = Array.from(event.target.files || []);
    event.target.value = "";
    if (chosen.length === 0 || !selectedId) return;

    setUploading(true);
    setError("");
    const problems = [];
    let added = 0;

    for (const file of chosen) {
      if (!isSupported(file.name)) {
        problems.push(`${file.name}: only PDF, DOCX and TXT are supported.`);
        continue;
      }
      try {
        setUploadMsg(`Reading ${file.name}...`);
        const text = await extractText(file);
        await addFile({ subjectId: selectedId, name: file.name, type: file.type, size: file.size, blob: file, text });
        added++;
        if (!text) problems.push(`${file.name}: saved, but no readable text was found (it may be a scanned PDF).`);
      } catch (err) {
        console.error(err);
        problems.push(`${file.name}: could not be read.`);
      }
    }

    setUploading(false);
    setUploadMsg(added > 0 ? `${added} file(s) added successfully.` : "");
    if (problems.length > 0) setError(problems.join(" "));
    await loadFiles(selectedId);
    await loadSubjects();
  }

  async function handleRenameFile(file) {
    const name = window.prompt("Rename file:", file.name);
    if (!name || !name.trim()) return;
    await renameFile(file.id, name);
    await loadFiles(selectedId);
  }

  async function handleDeleteFile(file) {
    if (!window.confirm(`Delete "${file.name}"?`)) return;
    await deleteFile(file.id);
    if (viewingId === file.id) setViewingId(null);
    if (tools?.fileId === file.id) setTools(null);
    await loadFiles(selectedId);
    await loadSubjects();
  }

  /* ---------- Study tools ---------- */

  function runTool(file, mode) {
    setToolMsg("");
    if (!file.text || file.text.length < 200) {
      setTools(null);
      setToolMsg(`"${file.name}" has too little readable text to generate from.`);
      return;
    }
    let result = {};
    if (mode === "summary") result = { summary: generateSummary(file.text, 5) };
    if (mode === "questions") result = { questions: generateQuestions(file.text, 8) };
    if (mode === "quiz") result = { quiz: generateQuiz(file.text, 5), answers: {} };

    const empty =
      (mode === "summary" && result.summary.length === 0) ||
      (mode === "questions" && result.questions.length === 0) ||
      (mode === "quiz" && result.quiz.length === 0);
    if (empty) {
      setTools(null);
      setToolMsg("Could not find enough full sentences in this file. Try notes written in sentences.");
      return;
    }
    setTools({ fileId: file.id, mode, ...result });
  }

  function editQuestion(id, field, value) {
    setTools((t) => ({ ...t, questions: t.questions.map((q) => (q.id === id ? { ...q, [field]: value } : q)) }));
  }

  function removeQuestion(id) {
    setTools((t) => ({ ...t, questions: t.questions.filter((q) => q.id !== id) }));
  }

  function chooseOption(quizId, option) {
    setTools((t) => ({ ...t, answers: { ...t.answers, [quizId]: option } }));
  }

  // Reads and writes the same localStorage key that App.jsx uses for flashcards.
  function addCardsToApp(items) {
    const subjectName = selected ? selected.name : "General";
    const existing = JSON.parse(localStorage.getItem("recallmap-cards") || "[]");
    const newCards = items.map((item, i) => ({
      id: Date.now() + i,
      question: item.question,
      answer: item.answer,
      subject: subjectName,
      reviews: 0,
      nextReview: new Date().toLocaleDateString(),
    }));
    localStorage.setItem("recallmap-cards", JSON.stringify([...existing, ...newCards]));
    setToolMsg(`${newCards.length} flashcard(s) added to "${subjectName}". Reload the page or open My Flashcards to see them.`);
  }

  const selected = subjects.find((s) => s.id === selectedId);

  return (
    <>
      <h1>Study Vault 🗂️</h1>
      <p>Create a slot for each subject and keep all your notes in one place.</p>

      <form className="panel vault-add-form" onSubmit={handleAdd}>
        <input
          value={newName}
          onChange={(e) => { setNewName(e.target.value); setError(""); }}
          placeholder="New subject, e.g. Computer Science"
          required
        />
        <button className="main-button" type="submit"><Plus size={16} /> Add subject</button>
      </form>

      {error && <p className="vault-error">{error}</p>}
      {loading && <p>Loading your vault...</p>}

      {!loading && subjects.length === 0 && (
        <div className="panel"><p>Your vault is empty. Add your first subject above to get started!</p></div>
      )}

      {selected && (
        <div className="panel vault-detail">
          <div className="vault-detail-head">
            <h3>📂 {selected.name}</h3>
            <button className="main-button vault-upload-btn" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
              <Upload size={16} /> {uploading ? "Processing..." : "Add files"}
            </button>
            <input ref={fileInputRef} type="file" accept=".pdf,.docx,.txt" multiple hidden onChange={handleUpload} />
          </div>
          <p className="vault-hint">Supported: PDF, DOCX and TXT notes.</p>
          {uploadMsg && <p className="vault-success">{uploadMsg}</p>}
          {toolMsg && <p className="vault-success">{toolMsg}</p>}

          {files.length === 0 && !uploading && (
            <div className="vault-empty-files">
              <FileText size={28} />
              <p>No files yet. Click "Add files" to upload your notes.</p>
            </div>
          )}

          {files.map((file) => (
            <div className="vault-file" key={file.id}>
              <div className="vault-file-row">
                <FileText size={20} />
                <div className="vault-file-info">
                  <strong>{file.name}</strong>
                  <span className="vault-file-meta">
                    {formatSize(file.size)} · {file.text ? file.text.split(/\s+/).length : 0} words
                  </span>
                </div>
                <div className="vault-file-actions">
                  <button title={viewingId === file.id ? "Hide text" : "View text"} onClick={() => setViewingId(viewingId === file.id ? null : file.id)}>
                    {viewingId === file.id ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                  <button title="Rename" onClick={() => handleRenameFile(file)}><Pencil size={16} /></button>
                  <button title="Delete" onClick={() => handleDeleteFile(file)}><Trash2 size={16} /></button>
                </div>
              </div>

              <div className="tool-buttons">
                <button className={tools?.fileId === file.id && tools.mode === "summary" ? "on" : ""} onClick={() => runTool(file, "summary")}>
                  <Sparkles size={14} /> Summary
                </button>
                <button className={tools?.fileId === file.id && tools.mode === "questions" ? "on" : ""} onClick={() => runTool(file, "questions")}>
                  <Sparkles size={14} /> Questions
                </button>
                <button className={tools?.fileId === file.id && tools.mode === "quiz" ? "on" : ""} onClick={() => runTool(file, "quiz")}>
                  <Sparkles size={14} /> Quiz
                </button>
              </div>

              {viewingId === file.id && (
                <pre className="vault-text">{file.text || "No readable text was found in this file."}</pre>
              )}

              {tools?.fileId === file.id && tools.mode === "summary" && (
                <div className="tool-result">
                  <h4>Summary</h4>
                  <ul>{tools.summary.map((s, i) => <li key={i}>{s}</li>)}</ul>
                </div>
              )}

              {tools?.fileId === file.id && tools.mode === "questions" && (
                <div className="tool-result">
                  <h4>Important questions ({tools.questions.length})</h4>
                  {tools.questions.map((q) => (
                    <div className="q-edit" key={q.id}>
                      <label>Question</label>
                      <textarea value={q.question} onChange={(e) => editQuestion(q.id, "question", e.target.value)} />
                      <label>Answer</label>
                      <textarea value={q.answer} onChange={(e) => editQuestion(q.id, "answer", e.target.value)} />
                      <div className="q-actions">
                        <button onClick={() => addCardsToApp([q])}>Make flashcard</button>
                        <button onClick={() => removeQuestion(q.id)}>Remove</button>
                      </div>
                    </div>
                  ))}
                  {tools.questions.length > 0 && (
                    <button className="main-button" onClick={() => addCardsToApp(tools.questions)}>
                      Convert all to flashcards
                    </button>
                  )}
                </div>
              )}

              {tools?.fileId === file.id && tools.mode === "quiz" && (
                <div className="tool-result">
                  <h4>Quiz ({tools.quiz.length})</h4>
                  {tools.quiz.map((q, n) => {
                    const picked = tools.answers[q.id];
                    return (
                      <div className="quiz-q" key={q.id}>
                        <p><strong>{n + 1}.</strong> {q.question}</p>
                        <div className="quiz-options">
                          {q.options.map((opt) => {
                            let cls = "";
                            if (picked) {
                              if (opt === q.correct) cls = "right";
                              else if (opt === picked) cls = "wrong";
                            }
                            return (
                              <button key={opt} className={cls} disabled={!!picked} onClick={() => chooseOption(q.id, opt)}>
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                        {picked && <p className="quiz-explain">{picked === q.correct ? "Correct! " : "Not quite. "}{q.explanation}</p>}
                      </div>
                    );
                  })}
                  <button className="main-button" onClick={() => addCardsToApp(tools.quiz.map((q) => ({ question: q.question, answer: q.explanation })))}>
                    Convert quiz to flashcards
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="vault-grid">
        {subjects.map((subject) => (
          <div
            key={subject.id}
            className={`vault-card ${selectedId === subject.id ? "selected" : ""}`}
            onClick={() => renamingId !== subject.id && setSelectedId(subject.id)}
          >
            <div className="vault-card-icon"><FolderOpen size={22} /></div>

            {renamingId === subject.id ? (
              <div className="vault-rename" onClick={(e) => e.stopPropagation()}>
                <input
                  value={renameValue}
                  onChange={(e) => setRenameValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") saveRename(subject.id);
                    if (e.key === "Escape") setRenamingId(null);
                  }}
                  autoFocus
                />
                <button title="Save" onClick={() => saveRename(subject.id)}><Check size={16} /></button>
                <button title="Cancel" onClick={() => setRenamingId(null)}><X size={16} /></button>
              </div>
            ) : (
              <>
                <h3>{subject.name}</h3>
                <span className="vault-count">{subject.fileCount} {subject.fileCount === 1 ? "file" : "files"}</span>
                <div className="vault-card-actions" onClick={(e) => e.stopPropagation()}>
                  <button title="Rename" onClick={() => startRename(subject)}><Pencil size={16} /></button>
                  <button title="Delete" onClick={() => handleDelete(subject)}><Trash2 size={16} /></button>
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </>
  );
}

export default StudyVault;