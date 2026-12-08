import { useEffect, useState } from 'react';
import { fetchDoctors } from '../api/doctors.js';
import { addAppointment } from '../api/appointments.js';
import { calculateFee, TIME_SLOTS } from '../utils/fee.js';

export default function BookAppointmentPage() {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isSample, setIsSample] = useState(false);

  // Controlled inputs
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState('');
  const [timeSlot, setTimeSlot] = useState('');
  const [visitType, setVisitType] = useState('in-person');
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetchDoctors().then((result) => {
      setDoctors(result.doctors);
      setIsSample(result.isSample);
      setLoading(false);
    });
  }, []);

  // Derived during render, NOT stored in state
  const selectedDoctor = doctors.find((d) => d._id === doctorId);
  const payableFee = selectedDoctor
    ? calculateFee(selectedDoctor.consultationFee, visitType)
    : null;

  const today = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD, local time

  function handleSubmit(e) {
    e.preventDefault();
    const created = addAppointment({
      doctorName: selectedDoctor.name,
      date,
      timeSlot,
      visitType,
      fee: payableFee,
    });
    setMessage(`Appointment ${created.appointmentNo} booked.`);
    setDoctorId('');
    setDate('');
    setTimeSlot('');
    setVisitType('in-person');
  }

  if (loading) return <p>Loading doctors...</p>;

  return (
    <form className="form" onSubmit={handleSubmit}>
      <h1>Book Appointment</h1>
      {isSample && <p className="notice">Showing sample doctors (backend not connected).</p>}

      <label>
        Doctor
        <select value={doctorId} onChange={(e) => setDoctorId(e.target.value)} required>
          <option value="">Select a doctor</option>
          {doctors.map((d) => (
            <option key={d._id} value={d._id} disabled={!d.isAvailable}>
              {d.name} - {d.specialization} (₹{d.consultationFee})
            </option>
          ))}
        </select>
      </label>

      <label>
        Date
        <input type="date" value={date} min={today} onChange={(e) => setDate(e.target.value)} required />
      </label>

      <label>
        Time slot
        <select value={timeSlot} onChange={(e) => setTimeSlot(e.target.value)} required>
          <option value="">Select a time slot</option>
          {TIME_SLOTS.map((slot) => (
            <option key={slot} value={slot}>{slot}</option>
          ))}
        </select>
      </label>

      <label>
        Visit type
        <select value={visitType} onChange={(e) => setVisitType(e.target.value)}>
          <option value="in-person">in-person</option>
          <option value="video">video</option>
        </select>
      </label>

      <p className="fee">Payable fee: ₹{payableFee ?? '___'}</p>

      <button type="submit">Book</button>
      {message && <p className="success">{message}</p>}
    </form>
  );
}
