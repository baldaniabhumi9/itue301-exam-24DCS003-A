import { formatDate } from '../utils/formatDate.js';

const STATUS_COLOURS = {
  booked: 'status-booked',
  'checked-in': 'status-checked',
  'in-consultation': 'status-consultation',
  completed: 'status-completed',
  cancelled: 'status-cancelled',
};

export default function AppointmentCard({
  _id,
  id,
  appointmentNo,
  doctorName,
  doctorId,
  doctor,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
  cancelling = false,
}) {
  const doctorLabel = doctorName ?? doctorId?.name ?? doctor?.name ?? 'Your doctor';
  const appointmentId = _id ?? id ?? appointmentNo;

  return (
    <article className="appointment-card">
      <header className="card-header">
        <div className="appointment-reference">
          <span className="reference-icon">✳</span>
          <div><span className="meta-label">APPOINTMENT</span><strong>{appointmentNo ?? 'Confirmed'}</strong></div>
        </div>
        <span className={`pill ${STATUS_COLOURS[status] ?? 'status-cancelled'}`}>
          {status?.replaceAll('-', ' ') ?? 'pending'}
        </span>
      </header>

      <div className="doctor-line">
        <span className="doctor-avatar" aria-hidden="true">✚</span>
        <div>
          <h3>{doctorLabel}</h3>
          <p className="appointment-kind">{visitType === 'video' ? 'Video consultation' : 'In-person visit'}</p>
        </div>
        {visitType === 'video' && <span className="video-tag">VIDEO</span>}
      </div>

      <div className="appointment-details">
        <div><span className="detail-icon">▦</span><span>{formatDate(date)}</span></div>
        <div><span className="detail-icon">◷</span><span>{timeSlot}</span></div>
        <div><span className="detail-icon">₹</span><span>₹{fee}</span></div>
      </div>

      {status === 'booked' && (
        <button
          type="button"
          className="button button-soft-danger cancel-button"
          onClick={() => onCancel(appointmentId)}
          disabled={cancelling}
        >
          {cancelling ? 'Cancelling…' : 'Cancel visit'}
        </button>
      )}
    </article>
  );
}
