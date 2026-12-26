export function buildDigitalReceipt(booking) {
  const items = booking.actualItems || [];
  const totalDeductions = Number(items.reduce((sum,item) => sum + (item.deductionAmount || 0),0)).toFixed(2);

  return {
    bookingCode: booking.bookingCode,
    status: booking.status,
    issuedAt: new Date().toISOString(),
    customerName: booking.customerName,
    address: booking.address,
    pincode: booking.pincode,
    slotDate: booking.slotDate,
    slotWindow: booking.slotWindow,
    items: booking.actualItems,
    grossAmount: booking.grossAmount,
    doorstepFeeApplied: booking.doorstepFeeApplied,
    netAmount: booking.netAmount,
    paymentMode: booking.paymentMode,
    paymentRefId: booking.paymentRefId,
    scaleProofPhoto: booking.scaleProofPhoto,
  };
}

