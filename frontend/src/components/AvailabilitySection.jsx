import React, { useState } from "react";

const DAY_OPTIONS = [
  "Weekdays (Mon–Fri)",
  "Weekends (Sat–Sun)",
  "Every Day",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

export function formatTime12h(time24) {
  if (!time24 || !time24.includes(":")) return time24;
  const [hStr, mStr] = time24.split(":");
  const h = Number(hStr);
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 || 12;
  return `${h12}:${mStr} ${suffix}`;
}

/**
 * Reusable Availability Hours editor.
 * Allows adding/removing day + start/end time slots.
 */
export default function AvailabilitySection({
  slots = [],
  onChange,
  onSave,
  saving = false,
}) {
  const [day, setDay] = useState("Weekdays (Mon–Fri)");
  const [startTime, setStartTime] = useState("18:00");
  const [endTime, setEndTime] = useState("20:00");
  const [slotError, setSlotError] = useState("");

  const handleAddSlot = () => {
    setSlotError("");
    if (!startTime || !endTime) {
      setSlotError("Please choose both start and end times.");
      return;
    }
    if (startTime >= endTime) {
      setSlotError("End time must be after start time.");
      return;
    }

    const newSlot = {
      id: `avail-${Date.now()}`,
      day,
      startTime,
      endTime,
    };

    onChange([...slots, newSlot]);
  };

  const handleRemoveSlot = (idToRemove) => {
    onChange(slots.filter((s) => s.id !== idToRemove));
  };

  return (
    <div className="availability-box">
      <div className="availability-inputs">
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">Days</label>
          <select
            className="form-select"
            value={day}
            onChange={(e) => setDay(e.target.value)}
          >
            {DAY_OPTIONS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">From</label>
          <input
            type="time"
            className="form-input"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
          />
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">To</label>
          <input
            type="time"
            className="form-input"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
          />
        </div>

        <button
          type="button"
          className="btn-chip"
          style={{ padding: "0.7rem 1rem", fontSize: "0.88rem", alignSelf: "end" }}
          onClick={handleAddSlot}
        >
          + Add Slot
        </button>
      </div>

      {slotError && (
        <div className="alert-error" style={{ marginTop: "0.75rem", marginBottom: 0 }}>
          {slotError}
        </div>
      )}

      <div className="availability-list">
        {slots.length === 0 ? (
          <span style={{ color: "#64748b", fontSize: "0.85rem" }}>
            No availability hours added yet.
          </span>
        ) : (
          slots.map((slot) => (
            <div key={slot.id} className="availability-chip">
              <span>
                <strong>{slot.day}:</strong> {formatTime12h(slot.startTime)} –{" "}
                {formatTime12h(slot.endTime)}
              </span>
              <button
                type="button"
                className="chip-remove"
                style={{ color: "#0369a1" }}
                onClick={() => handleRemoveSlot(slot.id)}
                title="Remove slot"
              >
                ×
              </button>
            </div>
          ))
        )}
      </div>

      {onSave && (
        <div style={{ marginTop: "1rem" }}>
          <button
            type="button"
            className="btn-primary"
            style={{ width: "auto", padding: "0.6rem 1.25rem" }}
            onClick={onSave}
            disabled={saving}
          >
            {saving ? "Saving..." : "Save Availability Hours"}
          </button>
        </div>
      )}
    </div>
  );
}
