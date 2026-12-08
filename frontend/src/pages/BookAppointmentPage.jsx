import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL;
const TIME_SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];

const BookAppointmentPage = () => {
  const { token } = useAuth();
  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [timeSlot, setTimeSlot] = useState('09:00');
  const [visitType, setVisitType] = useState('in-person');
  const [submitting, setSubmitting] = useState(false);
  const [bookedNo, setBookedNo] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        const res = await fetch(`${API_URL}/doctors`);
        const data = await res.json();
        if (res.ok && Array.isArray(data.data)) {
          setDoctors(data.data);
          const available = data.data.find((d) => d.isAvailable);
          setDoctorId((available || data.data[0])?._id || '');
        }
      } catch {
        setError('Unable to load doctors list.');
      } finally {
        setLoadingDoctors(false);
      }
    };
    fetchDoctors();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookedNo('');
    setSubmitting(true);
    try {
      const res = await fetch(`${API_URL}/appointments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ doctorId, date, timeSlot, visitType }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.message || 'Booking failed');
      else setBookedNo(data.data.appointmentNo);
    } catch {
      setError('Unable to book appointment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container">
      <form className="card form-card" onSubmit={handleSubmit}>
        <h2>Book Appointment</h2>
        {loadingDoctors ? <p>Loading doctors...</p> : (
          <>
            <label>Doctor</label>
            <select value={doctorId} onChange={(e) => setDoctorId(e.target.value)} required>
              <option value="">Select a doctor</option>
              {doctors.map((d) => (
                <option key={d._id} value={d._id} disabled={!d.isAvailable}>
                  {d.name} - {d.specialization} (₹{d.consultationFee}){d.isAvailable ? '' : ' - unavailable'}
                </option>
              ))}
            </select>
            <label>Date</label>
            <input type="date" value={date} min={new Date().toISOString().slice(0, 10)} onChange={(e) => setDate(e.target.value)} required />
            <label>Time Slot</label>
            <select value={timeSlot} onChange={(e) => setTimeSlot(e.target.value)}>
              {TIME_SLOTS.map((slot) => <option key={slot} value={slot}>{slot}</option>)}
            </select>
            <label>Visit Type</label>
            <select value={visitType} onChange={(e) => setVisitType(e.target.value)}>
              <option value="in-person">In-person</option>
              <option value="video">Video</option>
            </select>
          </>
        )}
        {error && <p className="error">{error}</p>}
        {bookedNo && <p className="success">Appointment booked: #{bookedNo}</p>}
        <button type="submit" disabled={submitting || loadingDoctors} style={{ marginTop: 16 }}>
          {submitting ? 'Booking...' : 'Confirm Booking'}
        </button>
      </form>
    </div>
  );
};

export default BookAppointmentPage;

