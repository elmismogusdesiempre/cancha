function shiftDate(value, days) {
  const d = new Date(value + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
function changeRole(value) {
  role = value;
  adminTab =
    value === "Entrenador"
      ? "Academia"
      : value === "Propietario"
        ? "Indicadores"
        : "Agenda";
  go(value === "Deportista" ? "home" : "admin");
}
function selectAgenda(value) {
  date = value;
  agendaView = "Día";
  render();
}
function agenda(bookings) {
  const toolbar = `<div class="row agenda-tools">
    <label>Fecha <input aria-label="Fecha de agenda" type="date" value="${date}" onchange="if(this.value){date=this.value;render()}"></label>
    ${["Día", "Semana", "Mes"].map((view) => `<button class="${agendaView === view ? "orange" : "soft"}" onclick="agendaView='${view}';render()">${view}</button>`).join("")}
    <button class="soft" onclick="maintenance()">Bloquear horario</button>
    <button class="soft" onclick="manualBooking()">Nueva reserva</button></div>`;
  if (agendaView !== "Día") {
    const monthly = agendaView === "Mes";
    const start = monthly
      ? date.slice(0, 8) + "01"
      : shiftDate(date, -((new Date(date + "T12:00:00Z").getUTCDay() + 6) % 7));
    const days = monthly
      ? new Date(Date.UTC(+date.slice(0, 4), +date.slice(5, 7), 0)).getUTCDate()
      : 7;
    return (
      toolbar +
      '<div class="calendar">' +
      Array.from({ length: days }, (_, i) => {
        const value = shiftDate(start, i);
        const count = state.bookings.filter(
          (b) => b.date === value && b.status !== "Cancelada",
        ).length;
        return `<button class="soft" onclick="selectAgenda('${value}')"><strong>${value.slice(8)}</strong><small>${count} reservas</small></button>`;
      }).join("") +
      "</div>"
    );
  }
  const slots = Array.from({ length: 30 }, (_, i) => 420 + i * 30);
  return (
    toolbar +
    `<div class="schedule" tabindex="0" aria-label="Agenda de canchas">
    <table><thead><tr><th>Cancha</th>${slots.map((slot) => `<th>${reservations.time(slot)}</th>`).join("")}</tr></thead><tbody>
    ${state.courts
      .map(
        (c) =>
          `<tr><th scope="row">${esc(c.name)}</th>${slots
            .map((slot) => {
              const b = reservations.conflict(
                state.bookings,
                c.id,
                date,
                slot,
                30,
              );
              const action = b
                ? b.status === "Bloqueada"
                  ? `removeBlock('${b.id}')`
                  : `ticket('${b.id}')`
                : `book(${c.id},${slot / 60})`;
              return `<td><button class="${b ? "busy" : "free"}" onclick="${action}" aria-label="${esc(c.name)} ${reservations.time(slot)} ${b ? esc(b.status) : "disponible"}">${b ? (b.status === "Bloqueada" ? "Bloqueo" : esc(b.name)) : "+"}</button></td>`;
            })
            .join("")}</tr>`,
      )
      .join("")}</tbody></table></div><div class="list">${bookings
      .filter((b) => b.status !== "Bloqueada")
      .map(entry)
      .join("")}</div>`
  );
}
function manualBooking() {
  modal.innerHTML = `<h2>Nueva reserva</h2><label>Cancha <select id="manual-court">${state.courts.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join("")}</select></label>
  <button class="orange" onclick="const id=+document.querySelector('#manual-court').value;modal.close();book(id)">Elegir horario</button>
  <button class="soft" onclick="modal.close()">Cerrar</button>`;
  modal.showModal();
}
function maintenance() {
  modal.innerHTML = `<h2>Bloqueo por mantenimiento</h2><form id="maintenance">
    <label>Cancha <select name="court">${state.courts.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join("")}</select></label>
    <label>Fecha <input name="date" type="date" value="${date}" required></label>
    <label>Hora <input name="time" type="time" min="07:00" max="21:30" step="1800" value="11:00" required></label>
    <label>Duración <select name="duration">${[30, 60, 90, 120].map((x) => `<option>${x}</option>`).join("")}</select></label>
    <button class="orange">Bloquear</button><button type="button" class="soft" onclick="modal.close()">Cerrar</button></form>`;
  modal.querySelector("form").onsubmit = (event) => {
    event.preventDefault();
    const f = new FormData(event.target);
    const [h, m] = f.get("time").split(":").map(Number);
    const minute = h * 60 + m,
      duration = +f.get("duration"),
      court = +f.get("court"),
      date = f.get("date");
    update(
      (data) => {
        reservations.validate(data, court, date, minute, duration);
        data.bookings.push({
          id: crypto.randomUUID().slice(0, 8),
          court,
          date,
          minute,
          duration,
          status: "Bloqueada",
          paid: 0,
        });
      },
      () => {
        modal.close();
        toast("Horario bloqueado");
      },
    );
  };
  modal.showModal();
}
function removeBlock(id) {
  if (!confirm("¿Quitar bloqueo de mantenimiento?")) return;
  update((data) => {
    const b = findBooking(data, id);
    if (b?.status === "Bloqueada") b.status = "Cancelada";
  });
}
function dashboards() {
  const days = Array.from({ length: 7 }, (_, i) => shiftDate(today(), i - 6));
  const bookings = state.bookings.filter(
    (b) =>
      days.includes(b.date) && !["Cancelada", "Bloqueada"].includes(b.status),
  );
  const sold = bookings.reduce((sum, b) => sum + reservations.duration(b), 0);
  const available = state.courts.length * 7 * 900;
  return `<h2>Últimos 7 días</h2><div class="grid">${[
    ["Cobros de reservas", money(bookings.reduce((sum, b) => sum + b.paid, 0))],
    ["Ocupación", Math.round((100 * sold) / available) + "%"],
    ["Horas sin vender", (available - sold) / 60],
  ]
    .map(
      ([label, value]) =>
        `<div class="card"><small>${label}</small><div class="big">${value}</div></div>`,
    )
    .join("")}</div>
  <h2>Ocupación por hora</h2><div class="schedule"><table><thead><tr><th>Día</th>${Array.from({ length: 15 }, (_, i) => `<th>${i + 7}:00</th>`).join("")}</tr></thead>
  <tbody>${days
    .map(
      (d) =>
        `<tr><th>${d.slice(5)}</th>${Array.from({ length: 15 }, (_, i) => {
          const count = state.courts.filter((c) =>
            reservations.conflict(bookings, c.id, d, (i + 7) * 60, 60),
          ).length;
          return `<td class="${count ? "busy" : "free"}">${count}/${state.courts.length}</td>`;
        }).join("")}</tr>`,
    )
    .join("")}</tbody></table></div>`;
}
function cash(bookings) {
  const movements = state.movements ?? [];
  return `<div class="row spread"><h2>Caja</h2><button class="soft" onclick="exportCash()">Exportar CSV</button></div>
    <div class="list">${bookings
      .filter((b) => b.status !== "Bloqueada")
      .map(
        (
          b,
        ) => `<div class="entry"><div><strong>${esc(b.name)}</strong><br>${money(b.paid)} pagados · ${money(bookingTotal(b) - b.paid)} pendientes</div>
    ${b.paid < bookingTotal(b) ? `<button onclick="pay('${b.id}')">Registrar pago</button>` : ""}</div>`,
      )
      .join("")}</div>
    <h3>Movimientos</h3><div class="list">${
      movements
        .slice()
        .reverse()
        .map(
          (m) =>
            `<div class="entry">${esc(m.date)} · ${esc(m.method)} · ${money(m.amount)}</div>`,
        )
        .join("") || "<p>Sin movimientos registrados.</p>"
    }</div>`;
}
function exportCash() {
  const rows = (state.movements ?? []).map((m) =>
    [m.date, m.booking, m.method, m.amount].join(","),
  );
  const url = URL.createObjectURL(
    new Blob([["Fecha,Reserva,Método,Importe", ...rows].join("\r\n")], {
      type: "text/csv;charset=utf-8",
    }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "cancha-caja.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
