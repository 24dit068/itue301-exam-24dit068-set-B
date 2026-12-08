const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

const User = require('../models/User');
const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');
const cache = require('../config/cache');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');
const appointmentEvents = require('../events/appointmentEvents');

const router = express.Router();
const DOCTORS_CACHE_KEY = 'doctors:all';
const STATUS_FLOW = ['booked', 'checked-in', 'in-consultation', 'completed'];

router.post('/auth/register', async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body || {};
    if (!password || String(password).length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, password: hashedPassword, phone, role: 'patient' });
    return res.status(201).json({
      success: true,
      message: 'Patient registered successfully',
      data: { id: user._id, name: user.name, email: user.email, phone: user.phone, role: user.role },
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/auth/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required' });
    }
    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }
    const token = jwt.sign({ id: user._id.toString(), role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
    return res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      user: { id: user._id, name: user.name, email: user.email, phone: user.phone, role: user.role },
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/doctors', async (req, res, next) => {
  try {
    const cached = cache.get(DOCTORS_CACHE_KEY);
    if (cached) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({ success: true, count: cached.length, data: cached });
    }
    const doctors = await Doctor.find().sort({ createdAt: 1 }).lean();
    cache.set(DOCTORS_CACHE_KEY, doctors);
    res.set('X-Cache', 'MISS');
    return res.status(200).json({ success: true, count: doctors.length, data: doctors });
  } catch (err) {
    return next(err);
  }
});

router.patch('/doctors/:id', authGuard, authorize('doctor', 'admin'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid doctor id' });
    }

    const allowedFields = ['name', 'specialization', 'consultationFee', 'isAvailable'];
    const updates = Object.fromEntries(
      allowedFields
        .filter((field) => Object.prototype.hasOwnProperty.call(req.body || {}, field))
        .map((field) => [field, req.body[field]])
    );
    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ success: false, message: 'At least one doctor field is required' });
    }

    const doctor = await Doctor.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });
    if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found' });

    cache.del(DOCTORS_CACHE_KEY);
    return res.status(200).json({ success: true, message: 'Doctor updated successfully', data: doctor });
  } catch (err) {
    return next(err);
  }
});

router.post('/appointments', authGuard, authorize('patient', 'doctor', 'admin'), validateAppointment, async (req, res, next) => {
  try {
    const { doctorId, timeSlot, visitType } = req.body;
    const date = req.normalizedAppointmentDate;
    const doctor = await Doctor.findById(doctorId);
    if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found' });
    if (!doctor.isAvailable) return res.status(400).json({ success: false, message: 'Selected doctor is not available' });

    const existing = await Appointment.findOne({
      doctorId,
      date,
      timeSlot,
      status: { $ne: 'cancelled' },
    });
    if (existing) {
      return res.status(409).json({ success: false, message: 'This doctor slot is already booked' });
    }

    const appointmentNo = `MS-${Date.now()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
    const appointment = await Appointment.create({
      appointmentNo,
      patientId: req.user.id,
      doctorId,
      date,
      timeSlot,
      visitType: visitType || 'in-person',
      fee: visitType === 'video' ? Math.round(doctor.consultationFee * 0.8) : doctor.consultationFee,
      status: 'booked',
    });
    const populated = await Appointment.findById(appointment._id).populate('doctorId', 'name specialization consultationFee').populate('patientId', 'name email phone');

    appointmentEvents.emit('appointment-booked', {
      appointmentNo,
      doctorName: doctor.name,
      date,
      timeSlot,
    });

    return res.status(201).json({ success: true, message: 'Appointment booked successfully', data: populated });
  } catch (err) {
    return next(err);
  }
});

router.get('/appointments/my', authGuard, authorize('patient', 'doctor', 'admin'), async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .populate('doctorId', 'name specialization consultationFee')
      .sort({ date: 1, timeSlot: 1 });
    return res.status(200).json({ success: true, count: appointments.length, data: appointments });
  } catch (err) {
    return next(err);
  }
});

router.patch('/appointments/:id/status', authGuard, authorize('doctor', 'admin'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body || {};
    if (!mongoose.isValidObjectId(id)) return res.status(400).json({ success: false, message: 'Invalid appointment id' });
    if (!STATUS_FLOW.includes(status)) {
      return res.status(400).json({ success: false, message: `Invalid status. Allowed statuses: ${STATUS_FLOW.join(', ')}` });
    }
    const appointment = await Appointment.findById(id);
    if (!appointment) return res.status(404).json({ success: false, message: 'Appointment not found' });

    const currentIndex = STATUS_FLOW.indexOf(appointment.status);
    const nextIndex = STATUS_FLOW.indexOf(status);
    if (appointment.status === 'completed' || appointment.status === 'cancelled') {
      return res.status(400).json({ success: false, message: 'This appointment status cannot be changed further' });
    }
    if (nextIndex !== currentIndex + 1) {
      return res.status(400).json({ success: false, message: `Invalid status transition. Next status must be ${STATUS_FLOW[currentIndex + 1]}` });
    }
    appointment.status = status;
    await appointment.save();
    const populated = await Appointment.findById(id).populate('doctorId', 'name specialization consultationFee').populate('patientId', 'name email phone');
    return res.status(200).json({ success: true, message: 'Appointment status updated', data: populated });
  } catch (err) {
    return next(err);
  }
});

router.patch('/appointments/:id/cancel', authGuard, authorize('patient'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid appointment id' });
    }
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return res.status(404).json({ success: false, message: 'Appointment not found' });
    if (appointment.patientId.toString() !== req.user.id) return res.status(403).json({ success: false, message: 'You cannot cancel this appointment' });
    if (appointment.status !== 'booked') return res.status(400).json({ success: false, message: 'Only booked appointments can be cancelled' });
    appointment.status = 'cancelled';
    await appointment.save();
    return res.status(200).json({ success: true, message: 'Appointment cancelled', data: appointment });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

