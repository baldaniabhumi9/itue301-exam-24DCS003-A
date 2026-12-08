import { useState } from 'react';
import AppointmentCard from '../components/AppointmentCard.jsx';
import { getAppointments, cancelAppointment } from '../api/appointments.js';

export default function MyAppointmentsPage() {
  const [appointments, setAppointments] = useState(getAppointments);

  function handleCancel(appointmentNo) {
    setAppointments(cancelAppointment(appointmentNo));
  }

  return (
    <section>
      <h1>My Appointments</h1>
      {appointments.length === 0 && <p>No appointments yet.</p>}
      <div className="grid">
        {appointments.map((a) => (
          <AppointmentCard key={a.appointmentNo} {...a} onCancel={handleCancel} />
        ))}
      </div>
    </section>
  );
}
