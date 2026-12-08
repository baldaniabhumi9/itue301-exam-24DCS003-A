// TEMPORARY sample doctors, used only while the backend is not running
const SAMPLE_DOCTORS = [
  { _id: 'd1', name: 'Dr. Asha Mehta', specialization: 'Cardiology', consultationFee: 500, isAvailable: true },
  { _id: 'd2', name: 'Dr. Rohan Shah', specialization: 'Dermatology', consultationFee: 400, isAvailable: true },
  { _id: 'd3', name: 'Dr. Neha Patel', specialization: 'Paediatrics', consultationFee: 350, isAvailable: true },
];

export async function fetchDoctors() {
  try {
    const res = await fetch('/api/v1/doctors');
    if (!res.ok) throw new Error('Request failed');
    const body = await res.json();
    return { doctors: Array.isArray(body) ? body : body.data, isSample: false };
  } catch {
    return { doctors: SAMPLE_DOCTORS, isSample: true };
  }
}
