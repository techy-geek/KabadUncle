export function buildDigitalReceipt(booking) {
  return {
    bookingCode: booking.bookingCode,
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

