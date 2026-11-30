import { Router } from "express";
import { getAllStudents, sanitizeStudent } from "../data/store.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

function getSkillMatchScore(currentLearningSkills, matchedTeachingSkills) {
  if (currentLearningSkills.length === 0) return 0;

  const matchedCount = matchedTeachingSkills.length;
  return Math.round((matchedCount / currentLearningSkills.length) * 100);
}

function getAvailabilityScore(currentAvailability, otherAvailability) {
  if (currentAvailability.length === 0 || otherAvailability.length === 0) return 0;

  let overlapCount = 0;

  for (const currentSlot of currentAvailability) {
    for (const otherSlot of otherAvailability) {
      if (currentSlot.day === otherSlot.day) {
        const overlapStart = currentSlot.startTime > otherSlot.startTime
          ? currentSlot.startTime
          : otherSlot.startTime;
        const overlapEnd = currentSlot.endTime < otherSlot.endTime
          ? currentSlot.endTime
          : otherSlot.endTime;

        if (overlapStart < overlapEnd) overlapCount += 1;
      }
    }
  }

  const maxSlots = Math.max(currentAvailability.length, otherAvailability.length);
  return Math.round((overlapCount / maxSlots) * 100);
}

function getProficiencyScore(matchedTeachingSkills) {
  if (matchedTeachingSkills.length === 0) return 0;

  const levels = {
    Beginner: 50,
    Intermediate: 75,
    Advanced: 100,
  };

  let total = 0;
  for (const skill of matchedTeachingSkills) {
    total += levels[skill.proficiency] || 50;
  }

  return Math.round(total / matchedTeachingSkills.length);
}

function getRatingScore(student) {
  const rating = Number(student.averageRating);
  if (!Number.isFinite(rating) || rating <= 0) return 0;
  return Math.round((Math.min(rating, 5) / 5) * 100);
}

function getLanguageScore(current, other) {
  if (!Array.isArray(current.languages) || !Array.isArray(other.languages)) return 0;
  if (current.languages.length === 0 || other.languages.length === 0) return 0;

  const currentLanguages = current.languages.map((language) => language.toLowerCase());
  const otherLanguages = other.languages.map((language) => language.toLowerCase());
  const hasCommonLanguage = currentLanguages.some((language) => otherLanguages.includes(language));

  return hasCommonLanguage ? 100 : 0;
}

/**
 * GET /api/matches
 * Returns the weighted smart-match score for students who teach a requested skill.
 */
router.get("/", requireAuth, (req, res) => {
  const current = sanitizeStudent(req.user);

  if (current.learningSkills.length === 0 || current.teachingSkills.length === 0) {
    return res.json({ matches: [], profileComplete: false });
  }

  const currentLearningSet = new Set(
    current.learningSkills.map((s) => s.toLowerCase())
  );
  const currentTeachingSet = new Set(
    current.teachingSkills.map((s) => s.name.toLowerCase())
  );

  const matches = getAllStudents()
    .filter((other) => other.id !== current.id)
    .map((other) => {
      const safeOther = sanitizeStudent(other);

      // Skills the other student teaches that current user wants to learn
      const matchedTeachingSkills = safeOther.teachingSkills.filter((sk) =>
        currentLearningSet.has(sk.name.toLowerCase())
      );

      if (matchedTeachingSkills.length === 0) {
        return null;
      }

      // Skills current user teaches that the other student wants to learn
      const reverseMatchedSkills = safeOther.learningSkills.filter((skName) =>
        currentTeachingSet.has(skName.toLowerCase())
      );

      const skillMatch = getSkillMatchScore(
        current.learningSkills,
        matchedTeachingSkills
      );
      const availability = getAvailabilityScore(
        current.availability,
        safeOther.availability
      );
      const proficiency = getProficiencyScore(matchedTeachingSkills);
      const rating = getRatingScore(safeOther);
      const language = getLanguageScore(current, safeOther);

      const matchScore = Math.round(
        skillMatch * 0.35 +
        availability * 0.20 +
        proficiency * 0.20 +
        rating * 0.15 +
        language * 0.10
      );

      return {
        ...safeOther,
        matchedSkills: matchedTeachingSkills.map((s) => s.name),
        isMutual: reverseMatchedSkills.length > 0,
        matchScore,
        scoreBreakdown: {
          skillMatch,
          availability,
          proficiency,
          rating,
          language,
        },
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.matchScore - a.matchScore);

  return res.json({ matches, profileComplete: true });
});

export default router;
