import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AppointmentCard from '../components/AppointmentCard.jsx';
import { cancelAppointment, fetchMyAppointments } from '../api/appointments.js';
import { ApiError } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function MyAppointmentsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [cancellingId, setCancellingId] = useState(null);

  useEffect(() => {
    let active = true;
    async function loadAppointments() {
      setLoading(true);
      setError('');
      try {
        const result = await fetchMyAppointments(token);
        if (active) setAppointments(result);
      } catch (requestError) {
        if (!active) return;
        if (requestError instanceof ApiError && requestError.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        setError('Unable to load your appointments. Please try again.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadAppointments();
    return () => {
      active = false;
    };
  }, [token, logout, navigate]);

  const visibleAppointments = useMemo(
    () => appointments.filter((appointment) =>
      (statusFilter === 'All' || appointment.status === statusFilter)
      && (typeFilter === 'All' || appointment.visitType === typeFilter)),
    [appointments, statusFilter, typeFilter],
  );

  async function handleCancel(id) {
    setCancellingId(id);
    setActionError('');
    try {
      const updatedAppointment = await cancelAppointment(id, token);
      setAppointments((current) => current.map((appointment) =>
        (appointment._id ?? appointment.id ?? appointment.appointmentNo) === id
          ? { ...appointment, ...updatedAppointment }
          : appointment));
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setActionError(requestError.message || 'Unable to cancel this appointment. Please try again.');
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <section className="page-section appointments-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">YOUR CARE, IN ONE PLACE</p>
          <h1>My appointments<span className="heading-period">.</span></h1>
          <p className="heading-copy">A little more peace of mind, one visit at a time.</p>
        </div>
        <Link className="button button-primary" to="/book">＋ Book a visit</Link>
      </div>

      <div className="filter-bar" aria-label="Filter appointments">
        <label>
          <span>Status</span>
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            {['All', 'booked', 'checked-in', 'in-consultation', 'completed', 'cancelled'].map((status) => (
              <option key={status} value={status}>{status === 'All' ? 'All statuses' : status.replaceAll('-', ' ')}</option>
            ))}
          </select>
        </label>
        <label>
          <span>Visit type</span>
          <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
            <option value="All">All visit types</option>
            <option value="in-person">In person</option>
            <option value="video">Video</option>
          </select>
        </label>
        <p className="filter-count">{visibleAppointments.length} {visibleAppointments.length === 1 ? 'visit' : 'visits'}</p>
      </div>

      {loading && <div className="state-panel" role="status"><span className="spinner" />Finding your appointments…</div>}
      {!loading && error && <div className="state-panel state-error" role="alert">{error}</div>}
      {!loading && actionError && <div className="state-panel state-error" role="alert">{actionError}</div>}
      {!loading && !error && appointments.length === 0 && (
        <div className="empty-state">
          <span className="empty-icon">✳</span>
          <h2>Your next visit starts here</h2>
          <p>You don’t have any appointments yet. Choose a doctor and find a time that works for you.</p>
          <Link className="button button-primary" to="/book">Find a doctor</Link>
        </div>
      )}
      {!loading && !error && appointments.length > 0 && visibleAppointments.length === 0 && (
        <div className="state-panel">No visits match these filters. Try another combination.</div>
      )}
      {!loading && !error && visibleAppointments.length > 0 && (
        <div className="grid">
          {visibleAppointments.map((appointment) => {
            const id = appointment._id ?? appointment.id ?? appointment.appointmentNo;
            return (
              <AppointmentCard
                key={id}
                {...appointment}
                onCancel={handleCancel}
                cancelling={cancellingId === id}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
