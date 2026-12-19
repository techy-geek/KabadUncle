export function computeNetSettlement(items = [], minOrderValue = 150, doorstepFee = 50) {
  const grossAmount = items.reduce((sum, item) => {
    const line = Math.max(0, Number(item.lockedPrice || 0) * Number(item.quantity || 0) - Number(item.deductionAmount || 0));
    return sum + line;
  }, 0);

  const doorstepFeeApplied = grossAmount < minOrderValue ? doorstepFee : 0;
  const netAmount = grossAmount - doorstepFeeApplied;

  return {
    grossAmount: Number(grossAmount.toFixed(2)),
    doorstepFeeApplied,
    netAmount: Number(netAmount.toFixed(2)),
    requiresAdminQR: netAmount < 0,
  };
}

