
import React, { useState } from "react";
import { apiRequest } from "../api/client.js";
import { formatTime12h } from "./AvailabilitySection.jsx";

function getTodayDate() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function BookingModal({
  currentStudent,
  selectedStudent,
  onClose,
  onBooked,
}) {
  const [skillName, setSkillName] = useState(
    selectedStudent.teachingSkills?.[0]?.name || ""
  );
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [duration, setDuration] = useState("60");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!skillName || !date || !startTime) {
      setError("Please fill in all booking details.");
      return;
    }

    try {
      setLoading(true);

      await apiRequest("/sessions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          teacherId: selectedStudent.id,
          learnerId: currentStudent.id,
          skillName,
          date,
          startTime,
          duration: Number(duration),
        }),
      });

      onBooked?.();
      onClose();
    } catch (err) {
      setError(err.message || "Unable to create booking. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const availability = selectedStudent.availability || [];

  return (
    <div className="booking-modal-overlay" onClick={onClose}>
      <div
        className="booking-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="booking-modal-header">
          <div>
            <h2>Book a Session</h2>
            <p>Schedule a skill-learning session</p>
          </div>

          <button
            type="button"
            className="booking-modal-close"
            onClick={onClose}
            aria-label="Close booking form"
          >
            &times;
          </button>
        </div>

        <div className="booking-student-info">
          <div className="booking-avatar">
            {selectedStudent.name?.charAt(0).toUpperCase()}
          </div>
          <div>
            <strong>{selectedStudent.name}</strong>
            <p>Your matched learning partner</p>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Skill you want to learn</label>
            <select
              className="form-select"
              value={skillName}
              onChange={(e) => setSkillName(e.target.value)}
              required
            >
              {selectedStudent.teachingSkills?.map((skill) => (
                <option key={skill.id} value={skill.name}>
                  {skill.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Session date</label>
            <input
              className="form-input"
              type="date"
              min={getTodayDate()}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>

          <div className="booking-form-row">
            <div className="form-group">
              <label className="form-label">Start time</label>
              <input
                className="form-input"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Duration</label>
              <select
                className="form-select"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
              >
                <option value="60">60 minutes</option>
                <option value="90">90 minutes</option>
                <option value="120">120 minutes</option>
              </select>
            </div>
          </div>

          {availability.length > 0 && (
            <div className="booking-availability">
              <strong>Available hours</strong>
              {availability.map((slot) => (
                <span key={slot.id}>
                  {slot.day}: {formatTime12h(slot.startTime)} –{" "}
                  {formatTime12h(slot.endTime)}
                </span>
              ))}
              <small>
                Your selected time will be checked against availability
                and existing bookings.
              </small>
            </div>
          )}

          {error && <div className="alert-error">{error}</div>}

          <div className="booking-modal-actions">
            <button
              type="button"
              className="btn-chip"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="btn-primary"
              disabled={loading || !selectedStudent.teachingSkills?.length}
            >
              {loading ? "Sending..." : "Send Booking Request"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}