import { Router } from "express";
import { AVAILABLE_SKILLS, BRANCHES } from "../data/seed.js";
import {
  sanitizeStudent,
  updateStudentAvailability,
  updateStudentProfile,
} from "../data/store.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

function validateAvailabilitySlots(slots) {
  if (!Array.isArray(slots)) {
    return { error: "Availability must be an array of time slots" };
  }

  const cleaned = [];
  for (let i = 0; i < slots.length; i++) {
    const slot = slots[i] || {};
    const day = String(slot.day || "").trim();
    const startTime = String(slot.startTime || "").trim();
    const endTime = String(slot.endTime || "").trim();

    if (!day || !TIME_RE.test(startTime) || !TIME_RE.test(endTime)) {
      return { error: "Each availability slot must have a day, start time, and end time" };
    }
    if (startTime >= endTime) {
      return { error: `End time must be after start time for ${day}` };
    }

    cleaned.push({
      id: slot.id ? String(slot.id) : `avail-${Date.now()}-${i}`,
      day,
      startTime,
      endTime,
    });
  }

  return { slots: cleaned };
}

// PUT /api/profile
router.put("/", requireAuth, (req, res) => {
  const {
    name = "",
    branch = "",
    teachingSkills,
    learningSkills,
    teachingSkill = "",
    learningSkill = "",
    availability,
  } = req.body || {};

  const trimmedName = name.trim();
  const trimmedBranch = branch.trim();

  const finalTeaching = Array.isArray(teachingSkills)
    ? [...new Set(teachingSkills.map((s) => String(s).trim()).filter(Boolean))]
    : teachingSkill
    ? [teachingSkill.trim()]
    : [];

  const finalLearning = Array.isArray(learningSkills)
    ? [...new Set(learningSkills.map((s) => String(s).trim()).filter(Boolean))]
    : learningSkill
    ? [learningSkill.trim()]
    : [];

  if (!trimmedName || !trimmedBranch || finalTeaching.length === 0 || finalLearning.length === 0) {
    return res.status(400).json({
      error: "Name, branch, at least one teaching skill, and at least one learning skill are required",
    });
  }

  if (!BRANCHES.includes(trimmedBranch)) {
    return res.status(400).json({ error: "Invalid branch selected" });
  }

  const invalidSkill = [...finalTeaching, ...finalLearning].find(
    (s) => !AVAILABLE_SKILLS.includes(s)
  );
  if (invalidSkill) {
    return res.status(400).json({ error: `Invalid skill selected: ${invalidSkill}` });
  }

  const overlap = finalTeaching.find((s) => finalLearning.includes(s));
  if (overlap) {
    return res.status(400).json({
      error: `"${overlap}" cannot be in both teaching and learning skills`,
    });
  }

  let validatedAvailability;
  if (availability !== undefined) {
    const check = validateAvailabilitySlots(availability);
    if (check.error) {
      return res.status(400).json({ error: check.error });
    }
    validatedAvailability = check.slots;
  }

  const updated = updateStudentProfile(req.user.id, {
    name: trimmedName,
    branch: trimmedBranch,
    teachingSkills: finalTeaching,
    learningSkills: finalLearning,
    ...(validatedAvailability !== undefined ? { availability: validatedAvailability } : {}),
  });

  if (!updated) {
    return res.status(404).json({ error: "Student not found" });
  }

  return res.json({ student: sanitizeStudent(updated) });
});

// PUT /api/profile/availability
router.put("/availability", requireAuth, (req, res) => {
  const { availability = [] } = req.body || {};
  const check = validateAvailabilitySlots(availability);
  if (check.error) {
    return res.status(400).json({ error: check.error });
  }

  const updated = updateStudentAvailability(req.user.id, check.slots);
  if (!updated) {
    return res.status(404).json({ error: "Student not found" });
  }

  return res.json({ student: sanitizeStudent(updated) });
});

export default router;
