export function calculateSettlement(items = [], zone = { minOrderValue: 150, doorstepFee: 50 }) {
  let grossAmount = 0;

  const computedItems = items.map((item) => {
    const baseTotal = Number(item.lockedPrice || 0) * Number(item.quantity || 0);
    const deduction = Math.max(0, Number(item.deductionAmount || 0));
    const lineTotal = Math.max(0, baseTotal - deduction);
    grossAmount += lineTotal;

    return {
      ...item,
      lineTotal: Number(lineTotal.toFixed(2)),
    };
  });

  grossAmount = Number(grossAmount.toFixed(2));
  const doorstepFeeApplied = grossAmount < zone.minOrderValue ? Number(zone.doorstepFee) : 0;
  const netAmount = Number((grossAmount - doorstepFeeApplied).toFixed(2));

  return {
    computedItems,
    grossAmount,
    doorstepFeeApplied,
    netAmount,
    requiresCustomerPayment: netAmount < 0,
  };
}
