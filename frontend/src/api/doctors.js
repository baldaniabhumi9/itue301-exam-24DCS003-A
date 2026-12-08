import { apiRequest } from './client.js';

const SAMPLE_DOCTORS = [
  { _id: 'd1', name: 'Dr. Asha Mehta', specialization: 'Cardiology', consultationFee: 500, isAvailable: true },
  { _id: 'd2', name: 'Dr. Rohan Shah', specialization: 'Dermatology', consultationFee: 400, isAvailable: true },
  { _id: 'd3', name: 'Dr. Neha Patel', specialization: 'Paediatrics', consultationFee: 350, isAvailable: true },
];

export async function fetchDoctors() {
  try {
    const result = await apiRequest('/doctors');
    const doctors = Array.isArray(result) ? result : result.doctors;
    if (!Array.isArray(doctors)) throw new Error('The server returned an invalid doctors list.');
    return { doctors, isSample: doctors.length > 0 && doctors.every((doctor) => doctor.isDemo) };
  } catch {
    return { doctors: SAMPLE_DOCTORS, isSample: true };
  }
}
