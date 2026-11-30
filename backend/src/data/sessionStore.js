
import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SESSIONS_FILE = path.join(__dirname, "sessions.json");

// Read all sessions from JSON storage
const DEMO_SESSIONS = [
  {
    id: "demo-aarav-vikram-001",
    teacherId: "stu-9",
    learnerId: "stu-1",
    skillName: "TypeScript",
    date: "2026-12-07",
    startTime: "18:00",
    duration: 120,
    status: "Completed",
    createdAt: "2026-11-30T13:55:04.218Z",
    updatedAt: "2026-11-30T13:56:01.164Z",
    decision: "Accepted"
  }
];

function loadSessions() {
  if (!fs.existsSync(SESSIONS_FILE)) {
    fs.writeFileSync(
      SESSIONS_FILE,
      JSON.stringify(DEMO_SESSIONS, null, 2)
    );
  }

  const data = fs.readFileSync(SESSIONS_FILE, "utf-8");
  return JSON.parse(data);
}

// Save sessions to JSON storage
function saveSessions(sessions) {
  fs.writeFileSync(
    SESSIONS_FILE,
    JSON.stringify(sessions, null, 2)
  );
}

// Get all sessions belonging to a student
export function getStudentSessions(studentId) {
  const sessions = loadSessions();

  return sessions.filter(
    (session) =>
      session.teacherId === studentId ||
      session.learnerId === studentId
  );
}

// Find a session using its ID
export function findSessionById(sessionId) {
  const sessions = loadSessions();

  return sessions.find(
    (session) => session.id === sessionId
  ) || null;
}

// Create a new session
export function createSession(sessionData) {
  const sessions = loadSessions();

  const newSession = {
    id: randomUUID(),
    ...sessionData,
    status: "Pending",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  sessions.push(newSession);
  saveSessions(sessions);

  return newSession;
}

// Update an existing session
export function updateSession(sessionId, updates) {
  const sessions = loadSessions();

  const index = sessions.findIndex(
    (session) => session.id === sessionId
  );

  if (index === -1) return null;

  sessions[index] = {
    ...sessions[index],
    ...updates,
    id: sessionId,
    updatedAt: new Date().toISOString(),
  };

  saveSessions(sessions);

  return sessions[index];
}
