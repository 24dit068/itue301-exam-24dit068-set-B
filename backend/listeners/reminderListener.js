const appointmentEvents = require('../events/appointmentEvents');

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

appointmentEvents.on('appointment-booked', async (payload) => {
  try {
    const { appointmentNo, doctorName, date, timeSlot } = payload;
    console.log(`[REMINDER] start | ${new Date().toISOString()} | Appt: ${appointmentNo} | Dr: ${doctorName} | Date: ${new Date(date).toISOString().slice(0, 10)} | Slot: ${timeSlot}`);
    await delay(2000);
    console.log(`[REMINDER] done | ${new Date().toISOString()} | Appt: ${appointmentNo} | Slot: ${timeSlot}`);
  } catch (err) {
    console.error('[REMINDER] error:', err.message);
  }
});

