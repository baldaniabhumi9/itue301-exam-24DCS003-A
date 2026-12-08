import { formatDate } from '../utils/formatDate.js';

const STATUS_COLOURS = {
  booked: '#1d4ed8',            // blue
  'checked-in': '#0f766e',      // teal
  'in-consultation': '#c2410c', // orange
  completed: '#15803d',         // green
  cancelled: '#6b7280',         // grey
};

// Presentational only: receives data and onCancel, never calls the API
export default function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  return (
    <article className="card">
      <header className="card-header">
        <strong>{appointmentNo}</strong>
        <span className="pill" style={{ backgroundColor: STATUS_COLOURS[status] }}>
          {status}
        </span>
      </header>

      <h3>
        {doctorName}
        {visitType === 'video' && <span className="video-tag">VIDEO</span>}
      </h3>

      <p>Date: {formatDate(date)}</p>
      <p>Time slot: {timeSlot}</p>
      <p>Visit type: {visitType}</p>
      <p>Fee: ₹{fee}</p>

      {status === 'booked' && (
        <button type="button" className="danger" onClick={() => onCancel(appointmentNo)}>
          Cancel
        </button>
      )}
    </article>
  );
}
