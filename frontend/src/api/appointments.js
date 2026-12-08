import { apiRequest } from './client.js';

export async function fetchMyAppointments(token) {
  const result = await apiRequest('/appointments/my', { token });
  const appointments = Array.isArray(result) ? result : result.appointments;
  if (!Array.isArray(appointments)) {
    throw new Error('The server returned an invalid appointments list.');
  }
  return appointments;
}

export async function createAppointment(details, token) {
  const result = await apiRequest('/appointments', {
    method: 'POST',
    token,
    body: JSON.stringify(details),
  });
  return result.appointment ?? result;
}

export async function cancelAppointment(id, token) {
  const result = await apiRequest(`/appointments/${encodeURIComponent(id)}/cancel`, {
    method: 'PATCH',
    token,
  });
  return result.appointment ?? result;
}
