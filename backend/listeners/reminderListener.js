import { appointmentEvents } from '../events/appointmentEvents.js';

function delay(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function sendReminder(appointment) {
  try {
    const timestamp = () => new Date().toISOString();
    console.log(
      `[REMINDER] start ${timestamp()} appointmentNo=${appointment.appointmentNo} doctor=${appointment.doctorName} date=${appointment.date} timeSlot=${appointment.timeSlot}`,
    );
    await delay(2000);
    console.log(`[REMINDER] done ${timestamp()} appointmentNo=${appointment.appointmentNo}`);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[REMINDER] error ${new Date().toISOString()} ${message}`);
  }
}

appointmentEvents.on('appointment-booked', (appointment) => {
  void sendReminder(appointment);
});
