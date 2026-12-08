export const TIME_SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];

// video = 80% of consultation fee, rounded to the nearest rupee
export function calculateFee(consultationFee, visitType) {
  return visitType === 'video' ? Math.round((consultationFee * 80) / 100) : consultationFee;
}
