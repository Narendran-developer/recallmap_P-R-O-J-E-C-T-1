import { useEffect, useRef, useState } from "react";
import {
  FolderOpen, Plus, Pencil, Trash2, Check, X, Upload, FileText, Eye, EyeOff,
} from "lucide-react";
import {
  getSubjects,
  addSubject,
  renameSubject,
  deleteSubject,
  countFilesBySubject,
  getFilesBySubject,
  addFile,
  renameFile,
  deleteFile,
} from "../utils/vaultDB";
import { extractText, isSupported, formatSize } from "../utils/extractText";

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

  async function loadSubjects() {
    try {
      const list = await getSubjects();
      const withCounts = await Promise.all(
        list.map(async (s) => ({
          ...s,
          fileCount: await countFilesBySubject(s.id),
        }))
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
    if (!subjectId) {
      setFiles([]);
      return;
    }
    try {
      setFiles(await getFilesBySubject(subjectId));
    } catch (err) {
      console.error(err);
      setError("Could not load files for this subject.");
    }
  }

  useEffect(() => {
    loadSubjects();
  }, []);

  useEffect(() => {
    setViewingId(null);
    setUploadMsg("");
    loadFiles(selectedId);
  }, [selectedId]);

  async function handleAdd(event) {
    event.preventDefault();
    const name = newName.trim();
    if (!name) return;
    const exists = subjects.some(
      (s) => s.name.toLowerCase() === name.toLowerCase()
    );
    if (exists) {
      setError("You already have a subject with that name.");
      return;
    }
    const created = await addSubject(name);
    setNewName("");
    await loadSubjects();
    setSelectedId(created.id);
  }

  function startRename(subject) {
    setRenamingId(subject.id);
    setRenameValue(subject.name);
  }

  async function saveRename(id) {
    const name = renameValue.trim();
    if (!name) return;
    await renameSubject(id, name);
    setRenamingId(null);
    setRenameValue("");
    await loadSubjects();
  }

  async function handleDelete(subject) {
    const message =
      subject.fileCount > 0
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
        await addFile({
          subjectId: selectedId,
          name: file.name,
          type: file.type,
          size: file.size,
          blob: file,
          text,
        });
        added++;
        if (!text) {
          problems.push(`${file.name}: saved, but no readable text was found (it may be a scanned PDF).`);
        }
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
    await loadFiles(selectedId);
    await loadSubjects();
  }

  const selected = subjects.find((s) => s.id === selectedId);

  return (
    <>
      <h1>Study Vault 🗂️</h1>
      <p>Create a slot for each subject and keep all your notes in one place.</p>

      <form className="panel vault-add-form" onSubmit={handleAdd}>
        <input
          value={newName}
          onChange={(e) => {
            setNewName(e.target.value);
            setError("");
          }}
          placeholder="New subject, e.g. Computer Science"
          required
        />
        <button className="main-button" type="submit">
          <Plus size={16} /> Add subject
        </button>
      </form>

      {error && <p className="vault-error">{error}</p>}
      {loading && <p>Loading your vault...</p>}

      {!loading && subjects.length === 0 && (
        <div className="panel">
          <p>Your vault is empty. Add your first subject above to get started!</p>
        </div>
      )}

      {selected && (
        <div className="panel vault-detail">
          <div className="vault-detail-head">
            <h3>📂 {selected.name}</h3>
            <button
              className="main-button vault-upload-btn"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
            >
              <Upload size={16} /> {uploading ? "Processing..." : "Add files"}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.txt"
              multiple
              hidden
              onChange={handleUpload}
            />
          </div>
          <p className="vault-hint">Supported: PDF, DOCX and TXT notes.</p>
          {uploadMsg && <p className="vault-success">{uploadMsg}</p>}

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
                  <button
                    title={viewingId === file.id ? "Hide text" : "View text"}
                    onClick={() => setViewingId(viewingId === file.id ? null : file.id)}
                  >
                    {viewingId === file.id ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                  <button title="Rename" onClick={() => handleRenameFile(file)}>
                    <Pencil size={16} />
                  </button>
                  <button title="Delete" onClick={() => handleDeleteFile(file)}>
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
              {viewingId === file.id && (
                <pre className="vault-text">
                  {file.text || "No readable text was found in this file."}
                </pre>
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
            <div className="vault-card-icon">
              <FolderOpen size={22} />
            </div>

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
                <button title="Save" onClick={() => saveRename(subject.id)}>
                  <Check size={16} />
                </button>
                <button title="Cancel" onClick={() => setRenamingId(null)}>
                  <X size={16} />
                </button>
              </div>
            ) : (
              <>
                <h3>{subject.name}</h3>
                <span className="vault-count">
                  {subject.fileCount} {subject.fileCount === 1 ? "file" : "files"}
                </span>
                <div
                  className="vault-card-actions"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button title="Rename" onClick={() => startRename(subject)}>
                    <Pencil size={16} />
                  </button>
                  <button title="Delete" onClick={() => handleDelete(subject)}>
                    <Trash2 size={16} />
                  </button>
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