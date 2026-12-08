const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');
const ALLOWED_SLOTS = Appointment.ALLOWED_SLOTS;

const parseMidnightUTC = (dateInput) => {
  const dateString = typeof dateInput === 'string' ? dateInput.trim() : null;
  const dateParts = dateString && /^(\d{4})-(\d{2})-(\d{2})(?:$|T)/.exec(dateString);
  if (dateParts) {
    const [, yearString, monthString, dayString] = dateParts;
    const year = Number(yearString);
    const month = Number(monthString);
    const day = Number(dayString);
    const date = new Date(Date.UTC(year, month - 1, day));
    if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
      return null;
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) return date;
  }
  const parsed = new Date(dateString || dateInput);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Date(Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate()));
};

const validateAppointment = (req, res, next) => {
  const { doctorId, date, timeSlot, visitType } = req.body || {};
  if (!doctorId || !mongoose.isValidObjectId(doctorId)) {
    return res.status(400).json({ success: false, message: 'Valid doctorId is required' });
  }
  const normalizedDate = parseMidnightUTC(date);
  if (!normalizedDate) {
    return res.status(400).json({ success: false, message: 'Valid appointment date is required' });
  }
  const now = new Date();
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  if (normalizedDate < today) {
    return res.status(400).json({ success: false, message: 'Appointment date cannot be in the past' });
  }
  if (!timeSlot || !ALLOWED_SLOTS.includes(timeSlot)) {
    return res.status(400).json({ success: false, message: `Invalid timeSlot. Allowed slots: ${ALLOWED_SLOTS.join(', ')}` });
  }
  if (visitType && !['in-person', 'video'].includes(visitType)) {
    return res.status(400).json({ success: false, message: 'Visit type must be in-person or video' });
  }
  req.normalizedAppointmentDate = normalizedDate;
  next();
};

module.exports = validateAppointment;

