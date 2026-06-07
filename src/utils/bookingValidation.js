/** No client-side validation — save anytime with any field values */
export function validateBookingForm() {
  return {
    valid: true,
    errors: { passenger: {}, route: {}, segments: [], bags: {}, pricing: {} },
    firstErrorTab: 'passenger',
    message: '',
  };
}

export function hasFieldError() {
  return false;
}

export function hasSegmentError() {
  return false;
}
