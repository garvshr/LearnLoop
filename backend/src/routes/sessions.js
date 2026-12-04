

import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";

import {
  getStudentSessions,
  findSessionById,
  createSession,
  updateSession,
} from "../data/sessionStore.js";

import { findStudentById } from "../data/store.js";

const router = Router();

const ACTIVE_STATUSES = ["Pending", "Accepted"];
const VALID_DURATIONS = [30, 60, 90, 120];

const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

// Convert HH:MM into minutes
function timeToMinutes(time) {
  const [hours, minutes] = time.split(":").map(Number);
  return Number(hours) * 60 + Number(minutes);
}

// Check student's availability
function isAvailable(student, date, startTime, duration) {
  const [year, month, day] = date.split("-").map(Number);

  const selectedDate = new Date(
    Date.UTC(year, month - 1, day)
  );

  const dayName = WEEKDAYS[selectedDate.getUTCDay()];

  const start = timeToMinutes(startTime);
  const end = start + duration;

  return (student.availability || []).some((slot) => {
    const matchesDay =
      slot.day === dayName ||
      slot.day === "Every Day" ||
      (slot.day === "Weekdays (Mon–Fri)" &&
        !["Saturday", "Sunday"].includes(dayName)) ||
      (slot.day === "Weekends (Sat–Sun)" &&
        ["Saturday", "Sunday"].includes(dayName));

    if (!matchesDay || !slot.startTime || !slot.endTime) {
      return false;
    }

    return (
      start >= timeToMinutes(slot.startTime) &&
      end <= timeToMinutes(slot.endTime)
    );
  });
}

// Check overlapping bookings
function hasBookingConflict(
  studentId,
  date,
  startTime,
  duration,
  excludedSessionId = null
) {
  const newStart = timeToMinutes(startTime);
  const newEnd = newStart + duration;

  return getStudentSessions(studentId).some((session) => {
    if (session.id === excludedSessionId) return false;
    if (session.date !== date) return false;
    if (!ACTIVE_STATUSES.includes(session.status)) return false;

    const existingStart = timeToMinutes(session.startTime);
    const existingEnd = existingStart + session.duration;

    return newStart < existingEnd && existingStart < newEnd;
  });
}

// GET: View current student's sessions
router.get("/", requireAuth, (req, res) => {
  const sessions = getStudentSessions(req.user.id);

  const result = sessions.map((session) => ({
    ...session,
    teacherName:
      findStudentById(session.teacherId)?.name || "Unknown Student",
    learnerName:
      findStudentById(session.learnerId)?.name || "Unknown Student",
  }));

  return res.json({ sessions: result });
});

// POST: Create a new session request
router.post("/", requireAuth, (req, res) => {
  const {
    teacherId,
    skillName = "",
    date,
    startTime,
    duration = 60,
  } = req.body || {};

  if (
    !teacherId ||
    typeof skillName !== "string" ||
    !skillName.trim() ||
    !date ||
    !startTime
  ) {
    return res.status(400).json({
      error: "Teacher, skill, date and start time are required.",
    });
  }

  if (teacherId === req.user.id) {
    return res.status(400).json({
      error: "You cannot book a session with yourself.",
    });
  }

  // Validate date format and actual calendar date
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return res.status(400).json({
      error: "Invalid session date.",
    });
  }

  const [year, month, day] = date.split("-").map(Number);

  const selectedDate = new Date(
    Date.UTC(year, month - 1, day)
  );

  if (
    selectedDate.getUTCFullYear() !== year ||
    selectedDate.getUTCMonth() !== month - 1 ||
    selectedDate.getUTCDate() !== day
  ) {
    return res.status(400).json({
      error: "Invalid session date.",
    });
  }

  const now = new Date();

  const today = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");

  if (date < today) {
    return res.status(400).json({
      error: "Session date cannot be in the past.",
    });
  }

  // Validate time
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime)) {
    return res.status(400).json({
      error: "Invalid session start time.",
    });
  }

  const sessionDuration = Number(duration);

  if (!VALID_DURATIONS.includes(sessionDuration)) {
    return res.status(400).json({
      error: "Duration must be 30, 60, 90 or 120 minutes.",
    });
  }

  if (timeToMinutes(startTime) + sessionDuration > 1440) {
    return res.status(400).json({
      error: "Session cannot extend beyond midnight.",
    });
  }

  const teacher = findStudentById(teacherId);

  if (!teacher) {
    return res.status(404).json({
      error: "Teacher not found.",
    });
  }

  // Verify teacher actually teaches the selected skill
  const teachesSkill = (teacher.teachingSkills || []).some(
    (skill) =>
      skill.name.toLowerCase() === skillName.trim().toLowerCase()
  );

  if (!teachesSkill) {
    return res.status(400).json({
      error: "This student does not offer the selected skill.",
    });
  }

  // Verify availability of both students
  if (
    !isAvailable(req.user, date, startTime, sessionDuration) ||
    !isAvailable(teacher, date, startTime, sessionDuration)
  ) {
    return res.status(400).json({
      error: "Selected time is outside a student's availability.",
    });
  }

  // Prevent double booking
  if (
    hasBookingConflict(
      req.user.id,
      date,
      startTime,
      sessionDuration
    ) ||
    hasBookingConflict(
      teacherId,
      date,
      startTime,
      sessionDuration
    )
  ) {
    return res.status(409).json({
      error: "A student already has a session at this time.",
    });
  }

  const session = createSession({
    teacherId,
    learnerId: req.user.id,
    skillName: skillName.trim(),
    date,
    startTime,
    duration: sessionDuration,
  });

  return res.status(201).json({
    message: "Session request sent successfully.",
    session,
  });
});

// PATCH: Accept or reject a session request
router.patch("/:sessionId/respond", requireAuth, (req, res) => {
  const { action } = req.body || {};

  const session = findSessionById(req.params.sessionId);

  if (!session) {
    return res.status(404).json({
      error: "Session not found.",
    });
  }

  if (session.teacherId !== req.user.id) {
    return res.status(403).json({
      error: "Only the teacher can respond to this request.",
    });
  }

  if (session.status !== "Pending") {
    return res.status(400).json({
      error: "This request has already been processed.",
    });
  }

  if (!["accept", "reject"].includes(action)) {
    return res.status(400).json({
      error: "Action must be accept or reject.",
    });
  }

  if (action === "accept") {
    const teacher = findStudentById(session.teacherId);
    const learner = findStudentById(session.learnerId);

    if (
      !teacher ||
      !learner ||
      !isAvailable(
        teacher,
        session.date,
        session.startTime,
        session.duration
      ) ||
      !isAvailable(
        learner,
        session.date,
        session.startTime,
        session.duration
      )
    ) {
      return res.status(409).json({
        error: "A student's availability has changed.",
      });
    }

    if (
      hasBookingConflict(
        session.teacherId,
        session.date,
        session.startTime,
        session.duration,
        session.id
      ) ||
      hasBookingConflict(
        session.learnerId,
        session.date,
        session.startTime,
        session.duration,
        session.id
      )
    ) {
      return res.status(409).json({
        error: "A student already has another session.",
      });
    }
  }

  const updated = updateSession(session.id, {
    status: action === "accept" ? "Accepted" : "Cancelled",
    decision: action === "accept" ? "Accepted" : "Rejected",
  });

  return res.json({
    message:
      action === "accept"
        ? "Session accepted successfully."
        : "Session request rejected.",
    session: updated,
  });
});

// PATCH: Cancel a session
router.patch("/:sessionId/cancel", requireAuth, (req, res) => {
  const { reason = "" } = req.body || {};

  const session = findSessionById(req.params.sessionId);

  if (!session) {
    return res.status(404).json({
      error: "Session not found.",
    });
  }

  const isParticipant =
    session.teacherId === req.user.id ||
    session.learnerId === req.user.id;

  if (!isParticipant) {
    return res.status(403).json({
      error: "You are not a participant in this session.",
    });
  }

  if (!ACTIVE_STATUSES.includes(session.status)) {
    return res.status(400).json({
      error: "This session cannot be cancelled.",
    });
  }

  if (typeof reason !== "string" || !reason.trim()) {
    return res.status(400).json({
      error: "Please provide a cancellation reason.",
    });
  }

  const updated = updateSession(session.id, {
    status: "Cancelled",
    cancellationReason: reason.trim(),
    cancelledBy: req.user.id,
  });

  return res.json({
    message: "Session cancelled successfully.",
    session: updated,
  });
});

// PATCH: Mark an accepted session as completed
router.patch("/:sessionId/complete", requireAuth, (req, res) => {
  const session = findSessionById(req.params.sessionId);

  if (!session) {
    return res.status(404).json({
      error: "Session not found.",
    });
  }

  const isParticipant =
    session.teacherId === req.user.id ||
    session.learnerId === req.user.id;

  if (!isParticipant) {
    return res.status(403).json({
      error: "You are not a participant in this session.",
    });
  }

  if (session.status !== "Accepted") {
    return res.status(400).json({
      error: "Only accepted sessions can be completed.",
    });
  }

  const updated = updateSession(session.id, {
    status: "Completed",
  });

  return res.json({
    message: "Session marked as completed.",
    session: updated,
  });
});

export default router;
