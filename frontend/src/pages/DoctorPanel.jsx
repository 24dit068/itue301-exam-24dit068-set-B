import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL;

const DoctorPanel = () => {
  const { role, token } = useAuth();
  const [appointmentId, setAppointmentId] = useState('');
  const [nextStatus, setNextStatus] = useState('checked-in');
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  if (!token) return <Navigate to="/" replace />;
  if (role !== 'doctor') return <Navigate to="/my-appointments" replace />;

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    setFeedback('');
    setError('');
    try {
      const res = await fetch(`${API_URL}/appointments/${appointmentId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.message || 'Status update failed');
      else setFeedback(`Appointment updated to ${data.data.status}`);
    } catch {
      setError('Unable to update appointment status.');
    }
  };

  return (
    <div className="container">
      <form className="card form-card" onSubmit={handleStatusUpdate}>
        <h2>Doctor Status Update</h2>
        <label>Appointment ID</label>
        <input value={appointmentId} onChange={(e) => setAppointmentId(e.target.value)} required />
        <label>Next Status</label>
        <select value={nextStatus} onChange={(e) => setNextStatus(e.target.value)}>
          <option value="checked-in">checked-in</option>
          <option value="in-consultation">in-consultation</option>
          <option value="completed">completed</option>
          <option value="cancelled">cancelled</option>
        </select>
        {feedback && <p className="success">{feedback}</p>}
        {error && <p className="error">{error}</p>}
        <button type="submit" style={{ marginTop: 16 }}>Update Status</button>
      </form>
    </div>
  );
};

export default DoctorPanel;

