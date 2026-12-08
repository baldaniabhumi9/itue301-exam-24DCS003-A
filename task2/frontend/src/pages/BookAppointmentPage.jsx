import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchDoctors } from '../api/doctors.js';
import { createAppointment } from '../api/appointments.js';
import { ApiError } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { calculateFee, TIME_SLOTS } from '../utils/fee.js';

export default function BookAppointmentPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isSample, setIsSample] = useState(false);

  // Controlled inputs
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState('');
  const [timeSlot, setTimeSlot] = useState('');
  const [visitType, setVisitType] = useState('in-person');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    fetchDoctors().then((result) => {
      if (!active) return;
      setDoctors(result.doctors);
      setIsSample(result.isSample);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  // Derived during render, NOT stored in state
  const selectedDoctor = doctors.find((d) => d._id === doctorId);
  const payableFee = selectedDoctor
    ? calculateFee(selectedDoctor.consultationFee, visitType)
    : null;

  const today = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD, local time

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setMessage('');
    setSubmitting(true);
    try {
      const created = await createAppointment({ doctorId, date, timeSlot, visitType }, token);
      setMessage(`Your appointment ${created.appointmentNo} is confirmed.`);
      setDoctorId('');
      setDate('');
      setTimeSlot('');
      setVisitType('in-person');
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(requestError.message || 'Unable to book this appointment. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <div className="route-loading" role="status"><span className="spinner" />Finding your care team…</div>;

  return (
    <section className="booking-layout">
      <div className="booking-intro">
        <p className="eyebrow">A BETTER WAY TO FEEL BETTER</p>
        <h1>Care that fits<br />your <span>life.</span></h1>
        <p className="heading-copy">Choose your doctor, pick a time, and we’ll take it from here. Your next step to feeling well starts right now.</p>
        <div className="trust-note"><span className="trust-check">✓</span><span>Thoughtful care, made simple.</span></div>
        <div className="booking-art" aria-hidden="true">
          <span className="art-sun" />
          <span className="art-arc" />
          <span className="art-cross">✚</span>
          <span className="art-leaf leaf-one" />
          <span className="art-leaf leaf-two" />
          <span className="art-dot dot-one" />
          <span className="art-dot dot-two" />
        </div>
      </div>

      <form className="booking-form" onSubmit={handleSubmit}>
        <div className="form-heading">
          <span className="form-step">01 <span>— START HERE</span></span>
          <h2>Make it a little easier</h2>
          <p>Tell us what works for you.</p>
        </div>
        {isSample && <p className="notice">Clearly labelled demo providers are available for local testing. Replace them with clinic profiles before launch.</p>}
        {doctors.length === 0 && (
          <p className="form-error" role="alert">
            No care providers are available yet. Ask the clinic administrator to add provider profiles.
          </p>
        )}
        <label>
          <span>Choose your doctor</span>
          <select value={doctorId} onChange={(e) => setDoctorId(e.target.value)} required>
            <option value="">{doctors.length ? 'Select a care provider' : 'No providers available'}</option>
            {doctors.map((d) => (
              <option key={d._id} value={d._id} disabled={!d.isAvailable}>
                {d.name} · {d.specialization} · ₹{d.consultationFee}
              </option>
            ))}
          </select>
        </label>

        <div className="form-row">
          <label>
            <span>Choose a date</span>
            <input type="date" value={date} min={today} onChange={(e) => setDate(e.target.value)} required />
          </label>
          <label>
            <span>Choose a time</span>
            <select value={timeSlot} onChange={(e) => setTimeSlot(e.target.value)} required>
              <option value="">Select a time</option>
              {TIME_SLOTS.map((slot) => <option key={slot} value={slot}>{slot}</option>)}
            </select>
          </label>
        </div>

        <fieldset className="visit-options">
          <legend>How would you like to meet?</legend>
          <label className={`visit-option ${visitType === 'in-person' ? 'selected' : ''}`}>
            <input type="radio" name="visitType" value="in-person" checked={visitType === 'in-person'} onChange={() => setVisitType('in-person')} />
            <span className="visit-symbol">⌂</span><span><strong>In person</strong><small>At the clinic</small></span>
          </label>
          <label className={`visit-option ${visitType === 'video' ? 'selected' : ''}`}>
            <input type="radio" name="visitType" value="video" checked={visitType === 'video'} onChange={() => setVisitType('video')} />
            <span className="visit-symbol">▣</span><span><strong>Video visit</strong><small>From anywhere</small></span>
          </label>
        </fieldset>

        <div className="fee-summary">
          <div><span>Your visit total</span><small>Clear pricing, no surprises</small></div>
          <strong>₹{payableFee ?? '—'}</strong>
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        {message && <p className="success" role="status">{message}</p>}
        <button className="button button-primary submit-button" type="submit" disabled={submitting || doctors.length === 0}>
          {submitting ? 'Confirming your visit…' : 'Confirm appointment'} <span aria-hidden="true">→</span>
        </button>
        <p className="form-footnote">By booking, you’re taking a good step for yourself.</p>
      </form>
    </section>
  );
}
