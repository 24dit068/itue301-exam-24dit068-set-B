import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AppointmentCard from '../components/AppointmentCard';

const API_URL = import.meta.env.VITE_API_URL;

const MyAppointmentsPage = () => {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [visitTypeFilter, setVisitTypeFilter] = useState('All');

  useEffect(() => {
    const fetchMyAppointments = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await fetch(`${API_URL}/appointments/my`, { headers: { Authorization: `Bearer ${token}` } });
        if (res.status === 401) {
          logout();
          navigate('/');
          return;
        }
        const data = await res.json();
        if (!res.ok) setError('Unable to load your appointments. Please try again.');
        else setAppointments(data.data || []);
      } catch {
        setError('Unable to load your appointments. Please try again.');
      } finally {
        setLoading(false);
      }
    };
    if (token) fetchMyAppointments();
  }, [token, logout, navigate]);

  const cancelAppointment = async (id) => {
    try {
      const res = await fetch(`${API_URL}/appointments/${id}/cancel`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      setAppointments((items) => items.map((item) => item._id === id ? { ...item, status: 'cancelled' } : item));
    } catch (err) {
      setError(err.message || 'Unable to cancel appointment.');
    }
  };

  const filtered = appointments.filter((a) =>
    (statusFilter === 'All' || a.status === statusFilter) &&
    (visitTypeFilter === 'All' || a.visitType === visitTypeFilter)
  );

  return (
    <main className="container appointments-page">
      <h2>My Appointments</h2>
      <div className="filters">
        <div>
          <label>Status</label>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            {['All', 'booked', 'checked-in', 'in-consultation', 'completed', 'cancelled'].map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <label>Visit Type</label>
          <select value={visitTypeFilter} onChange={(e) => setVisitTypeFilter(e.target.value)}>
            {['All', 'in-person', 'video'].map((v) => <option key={v}>{v}</option>)}
          </select>
        </div>
      </div>
      {loading && <p>Loading appointments...</p>}
      {error && <p className="error">{error}</p>}
      {!loading && filtered.length === 0 && <p className="empty-state">No appointments match the filters.</p>}
      {filtered.map((a) => (
        <AppointmentCard
          key={a._id}
          appointmentNo={a.appointmentNo}
          doctorName={a.doctorId?.name || 'Unknown'}
          date={a.date}
          timeSlot={a.timeSlot}
          visitType={a.visitType}
          status={a.status}
          fee={a.fee}
          onCancel={() => cancelAppointment(a._id)}
        />
      ))}
    </main>
  );
};

export default MyAppointmentsPage;

