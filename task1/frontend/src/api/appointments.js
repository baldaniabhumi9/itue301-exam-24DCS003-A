// TEMPORARY in-memory store until the backend is built. Resets on page refresh.
let appointments = [
  { appointmentNo: 'APT-1001', doctorName: 'Dr. Asha Mehta', date: '2026-12-15', timeSlot: '09:30', visitType: 'video', status: 'booked', fee: 400 },
  { appointmentNo: 'APT-1002', doctorName: 'Dr. Rohan Shah', date: '2026-12-02', timeSlot: '11:00', visitType: 'in-person', status: 'completed', fee: 400 },
];
let nextNumber = 1003;

export function getAppointments() {
  return appointments;
}

export function addAppointment(details) {
  const created = { ...details, appointmentNo: `APT-${nextNumber++}`, status: 'booked' };
  appointments = [...appointments, created];
  return created;
}

export function cancelAppointment(appointmentNo) {
  appointments = appointments.map((a) =>
    a.appointmentNo === appointmentNo ? { ...a, status: 'cancelled' } : a
  );
  return appointments;
}
