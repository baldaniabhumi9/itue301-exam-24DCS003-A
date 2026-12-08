import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchDoctorAppointments, updateAppointmentStatus } from '../api/appointments.js';
import { ApiError } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { formatDate } from '../utils/formatDate.js';

const NEXT_STATUS = {
  booked: { value: 'checked-in', label: 'Check in' },
  'checked-in': { value: 'in-consultation', label: 'Start consultation' },
  'in-consultation': { value: 'completed', label: 'Complete visit' },
};

export default function DoctorPanel() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  useEffect(() => {
    let active = true;

    async function loadAppointments() {
      setLoading(true);
      setError('');
      try {
        const result = await fetchDoctorAppointments(token);
        if (active) setAppointments(result);
      } catch (requestError) {
        if (!active) return;
        if (requestError instanceof ApiError && requestError.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        setError('Unable to load your patients. Please try again.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadAppointments();
    return () => {
      active = false;
    };
  }, [token, logout, navigate]);

  async function advanceAppointment(appointment) {
    const next = NEXT_STATUS[appointment.status];
    if (!next) return;

    const id = appointment._id ?? appointment.id;
    setUpdatingId(id);
    setActionError('');
    try {
      const updatedAppointment = await updateAppointmentStatus(id, next.value, token);
      setAppointments((current) => current.map((item) =>
        (item._id ?? item.id) === id ? { ...item, ...updatedAppointment } : item));
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setActionError(requestError.message || 'Unable to update this visit. Please try again.');
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <section className="doctor-panel page-section">
      <p className="eyebrow">PROVIDER SPACE</p>
      <h1>Your care team<span className="heading-period">.</span></h1>
      <p className="heading-copy">Welcome patients through each step of their visit.</p>

      {loading && <div className="state-panel" role="status"><span className="spinner" />Loading your appointments…</div>}
      {!loading && error && <div className="state-panel state-error" role="alert">{error}</div>}
      {!loading && actionError && <div className="state-panel state-error" role="alert">{actionError}</div>}
      {!loading && !error && appointments.length === 0 && (
        <div className="empty-state">
          <span className="empty-icon">✳</span>
          <h2>No patient visits yet</h2>
          <p>Appointments assigned to your doctor profile will appear here.</p>
        </div>
      )}
      {!loading && !error && appointments.length > 0 && (
        <div className="doctor-appointment-grid">
          {appointments.map((appointment) => {
            const id = appointment._id ?? appointment.id;
            const next = NEXT_STATUS[appointment.status];
            return (
              <article className="doctor-appointment-card" key={id}>
                <div className="doctor-appointment-heading">
                  <div>
                    <p className="eyebrow">PATIENT VISIT</p>
                    <h2>{appointment.patientId?.name || 'Patient'}</h2>
                  </div>
                  <span className="doctor-status">{appointment.status.replaceAll('-', ' ')}</span>
                </div>
                <p className="doctor-appointment-reference">{appointment.appointmentNo}</p>
                <dl>
                  <div><dt>Date</dt><dd>{formatDate(appointment.date)}</dd></div>
                  <div><dt>Time</dt><dd>{appointment.timeSlot}</dd></div>
                  <div><dt>Visit</dt><dd>{appointment.visitType === 'video' ? 'Video' : 'In person'}</dd></div>
                </dl>
                {next && (
                  <button
                    className="button button-primary"
                    type="button"
                    disabled={updatingId === id}
                    onClick={() => advanceAppointment(appointment)}
                  >
                    {updatingId === id ? 'Updating…' : next.label}
                  </button>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
