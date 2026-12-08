import { useState } from 'react';
import AppointmentCard from '../components/AppointmentCard.jsx';
import { getAppointments, cancelAppointment } from '../api/appointments.js';

export default function DoctorPanel() {
  const [appointments, setAppointments] = useState(getAppointments);

  return (
    <section>
      <h1>Doctor Panel</h1>
      <p className="notice">Sample appointments. Visit status updates are not built yet.</p>
      <div className="grid">
        {appointments.map((a) => (
          <AppointmentCard
            key={a.appointmentNo}
            {...a}
            onCancel={(no) => setAppointments(cancelAppointment(no))}
          />
        ))}
      </div>
    </section>
  );
}
