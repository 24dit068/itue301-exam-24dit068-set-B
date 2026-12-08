const STATUS_COLOR_MAP = {
  booked: '#2563eb',
  'checked-in': '#0d9488',
  'in-consultation': '#ea580c',
  completed: '#16a34a',
  cancelled: '#6b7280',
};

const formatDateDDMMYYYY = (dateValue) => {
  if (!dateValue) return '';
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return String(dateValue);
  const day = String(d.getUTCDate()).padStart(2, '0');
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${day}/${month}/${d.getUTCFullYear()}`;
};

const AppointmentCard = ({ appointmentNo, doctorName, date, timeSlot, visitType, status, fee, onCancel }) => {
  const badgeColor = STATUS_COLOR_MAP[status] || '#475569';
  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div><strong>#{appointmentNo}</strong>{visitType === 'video' && <span className="video-tag">VIDEO</span>}</div>
        <span className="badge" style={{ backgroundColor: badgeColor }}>{status}</span>
      </div>
      <p style={{ marginTop: 10 }}><strong>Doctor:</strong> {doctorName}</p>
      <p><strong>Date:</strong> {formatDateDDMMYYYY(date)} | <strong>Time Slot:</strong> {timeSlot}</p>
      <p><strong>Visit Type:</strong> {visitType} | <strong>Fee:</strong> ₹{fee}</p>
      {onCancel && !['completed', 'cancelled'].includes(status) && (
        <button type="button" className="cancel-button" onClick={onCancel}>Cancel Appointment</button>
      )}
    </div>
  );
};

export default AppointmentCard;

