export function calculateFee(consultationFee, visitType) {
  return visitType === 'video' ? Math.round((consultationFee * 80) / 100) : consultationFee;
}
