import { openDB } from "idb";

const DB_NAME = "recallmap-vault";
const DB_VERSION = 1;

let dbPromise = null;

function getDB() {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains("subjects")) {
          db.createObjectStore("subjects", { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains("files")) {
          const files = db.createObjectStore("files", { keyPath: "id" });
          files.createIndex("subjectId", "subjectId");
        }
      },
    });
  }
  return dbPromise;
}

function makeId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

/* ---------- Subjects ---------- */

export async function getSubjects() {
  const db = await getDB();
  const all = await db.getAll("subjects");
  return all.sort((a, b) => a.createdAt - b.createdAt);
}

export async function addSubject(name) {
  const db = await getDB();
  const subject = {
    id: makeId(),
    name: name.trim(),
    createdAt: Date.now(),
  };
  await db.put("subjects", subject);
  return subject;
}

export async function renameSubject(id, newName) {
  const db = await getDB();
  const subject = await db.get("subjects", id);
  if (!subject) return null;
  subject.name = newName.trim();
  await db.put("subjects", subject);
  return subject;
}

export async function deleteSubject(id) {
  const db = await getDB();
  const tx = db.transaction(["subjects", "files"], "readwrite");
  const fileKeys = await tx.objectStore("files").index("subjectId").getAllKeys(id);
  for (const key of fileKeys) {
    await tx.objectStore("files").delete(key);
  }
  await tx.objectStore("subjects").delete(id);
  await tx.done;
}

/* ---------- Files ---------- */

export async function getFilesBySubject(subjectId) {
  const db = await getDB();
  const files = await db.getAllFromIndex("files", "subjectId", subjectId);
  return files.sort((a, b) => b.uploadedAt - a.uploadedAt);
}

export async function getFile(id) {
  const db = await getDB();
  return db.get("files", id);
}

export async function addFile({ subjectId, name, type, size, blob, text }) {
  const db = await getDB();
  const file = {
    id: makeId(),
    subjectId,
    name,
    type,
    size,
    blob,
    text: text || "",
    uploadedAt: Date.now(),
  };
  await db.put("files", file);
  return file;
}

export async function renameFile(id, newName) {
  const db = await getDB();
  const file = await db.get("files", id);
  if (!file) return null;
  file.name = newName.trim();
  await db.put("files", file);
  return file;
}

export async function updateFileText(id, text) {
  const db = await getDB();
  const file = await db.get("files", id);
  if (!file) return null;
  file.text = text;
  await db.put("files", file);
  return file;
}

export async function deleteFile(id) {
  const db = await getDB();
  await db.delete("files", id);
}

export async function countFilesBySubject(subjectId) {
  const db = await getDB();
  return db.countFromIndex("files", "subjectId", subjectId);
}