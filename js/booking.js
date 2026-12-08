const reservations = (() => {
  const opens = 7 * 60;
  const closes = 22 * 60;
  const start = (booking) => booking.minute ?? booking.hour * 60;
  const duration = (booking) => booking.duration ?? 60;
  const time = (minute) =>
    String(Math.floor(minute / 60)).padStart(2, "0") +
    ":" +
    String(minute % 60).padStart(2, "0");
  const timestamp = (date, minute) =>
    Date.parse(date + "T" + time(minute) + ":00-05:00");
  function conflict(bookings, court, date, minute, length, exclude) {
    return bookings.find(
      (booking) =>
        booking.id !== exclude &&
        booking.court === court &&
        booking.date === date &&
        booking.status !== "Cancelada" &&
        start(booking) < minute + length &&
        minute < start(booking) + duration(booking),
    );
  }
  function price(court, date, minute, length) {
    let total = 0;
    const weekday = new Date(date + "T12:00:00-05:00").getUTCDay();
    for (let slot = minute; slot < minute + length; slot += 30) {
      const hour = slot / 60;
      const rule = court.rates?.find(
        (rate) =>
          rate.days.includes(weekday) && hour >= rate.from && hour < rate.to,
      );
      total += (rule?.price ?? court.price) / 2;
    }
    return Math.round(total);
  }
  function validate(data, court, date, minute, length, exclude) {
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isInteger(minute) ||
      minute % 30 ||
      ![30, 60, 90, 120].includes(length) ||
      minute < opens ||
      minute + length > closes
    ) {
      throw new Error("Selecciona un horario válido.");
    }
    if (!(timestamp(date, minute) > Date.now()))
      throw new Error("El horario seleccionado ya pasó.");
    if (conflict(data.bookings, court, date, minute, length, exclude))
      throw new Error("Ese horario ya está ocupado.");
  }
  function checkIn(data, code, demo, now = Date.now()) {
    const booking = data.bookings.find(
      (item) => item.id.toUpperCase() === code.toUpperCase(),
    );
    if (!booking || booking.status !== "Confirmada" || booking.checkedInAt) {
      throw new Error("Código inválido, usado o reserva sin confirmar.");
    }
    const court = data.courts.find((item) => item.id === booking.court);
    if (!court) throw new Error("La cancha de esta reserva no existe.");
    const begins = timestamp(booking.date, start(booking));
    const ends = begins + duration(booking) * 60000;
    const tolerance = (data.settings?.checkInMinutes ?? 15) * 60000;
    if (!demo && (now < begins - tolerance || now >= ends))
      throw new Error("La reserva está fuera del horario de acceso.");
    if (data.matches[court.id]?.active)
      throw new Error("Ya hay un partido activo en esta cancha.");
    booking.status = "En juego";
    booking.checkedInAt = now;
    return (data.matches[court.id] = {
      id: booking.id,
      a: booking.a,
      b: booking.b,
      sa: 0,
      sb: 0,
      start: now,
      deadline: demo ? now + duration(booking) * 60000 : ends,
      active: true,
      rules: scoring.rules(court),
      period: 1,
    });
  }
  return {
    opens,
    closes,
    start,
    duration,
    time,
    timestamp,
    conflict,
    price,
    validate,
    checkIn,
  };
})();
