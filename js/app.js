const money = (value) => "$" + Number(value).toLocaleString("es-CO");
const today = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Bogota",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format();
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
let state = repository.read();
let page = location.pathname.startsWith("/marcador") ? "score" : "home";
let filter = "Todos",
  adminTab = "Agenda",
  date = today(),
  role = "Deportista",
  agendaView = "Día";
const app = document.querySelector("#app"),
  modal = document.querySelector("#modal");
async function update(change, done) {
  try {
    state = await repository.update(change);
    done?.();
    render();
  } catch (error) {
    toast(error.message);
  }
}
const bookingTotal = (b) => b.total ?? court(b.court).price;
const bookingTime = (b) => reservations.time(reservations.start(b));
const findBooking = (data, id) =>
  data.bookings.find((booking) => booking.id === id);
repository.subscribe(() => {
  state = repository.read();
  render();
});
let toastTimer;
function toast(message) {
  clearTimeout(toastTimer);
  const global = document.querySelector("#toast");
  global.style.display = "none";
  modal.querySelector(".dialog-status")?.remove();
  if (modal.open) {
    const status = document.createElement("p");
    status.className = "dialog-status";
    status.setAttribute("role", "alert");
    status.textContent = message;
    modal.append(status);
    status.scrollIntoView({ block: "nearest" });
    return;
  }
  global.textContent = message;
  global.style.display = "block";
  toastTimer = setTimeout(() => (global.style.display = "none"), 3000);
}
function go(p) {
  page = p;
  render();
  scrollTo(0, 0);
}
function court(id) {
  return state.courts.find((c) => c.id === Number(id));
}
function art(court) {
  const football = scoring.rules(court).type === "football";
  const lines = football
    ? '<path d="M150 12V138 M20 42H60V108H20 M280 42H240V108H280"/><circle cx="150" cy="75" r="26"/>'
    : '<path d="M20 28H280 M20 122H280 M150 12V138 M70 28V122 M230 28V122 M70 75H230"/>';
  return (
    '<svg viewBox="0 0 300 150" aria-hidden="true" fill="none" stroke="white" stroke-width="2"><rect x="20" y="12" width="260" height="126"/>' +
    lines +
    "</svg>"
  );
}
function header() {
  const tabs =
    role === "Deportista"
      ? [
          ["home", "Explorar"],
          ["mine", "Mis reservas"],
          ["community", "Comunidad"],
        ]
      : [
          [
            "admin",
            role === "Entrenador" ? "Panel de entrenamiento" : "Administración",
          ],
          ...(role === "Operador" ? [["access", "Validar acceso"]] : []),
        ];
  return `<header><div class="topbar"><a class="brand" href="/">CANCHA<b>.</b></a>
    <nav aria-label="Principal">${tabs.map(([id, label]) => `<button aria-current="${page === id ? "page" : "false"}" onclick="go('${id}')">${label}</button>`).join("")}</nav>
    <select class="role" aria-label="Perfil de demostración" onchange="changeRole(this.value)">
    ${["Deportista", "Operador", "Propietario", "Entrenador"].map((value) => `<option ${value === role ? "selected" : ""}>${value}</option>`).join("")}</select>
    </div></header>`;
}
function card(c) {
  return `<article class="card court"><div class="art" style="background:${c.color}">${art(c)}</div><div>
    <span class="tag">${esc(c.sport)}</span><h3>${esc(c.name)}</h3><p class="muted">Hasta ${c.capacity} jugadores</p>
    <div class="row spread"><strong>${money(c.price)}<small> / h</small></strong><button onclick="book(${c.id})">Reservar <span aria-hidden="true">↗</span></button></div></div></article>`;
}
function home() {
  return `<section class="hero"><div class="hero-copy"><span class="tag">Club Norte · Bogotá</span>
    <h1>Reserva<br>tu cancha<b>.</b></h1><p>Pádel, fútbol, tenis y más.</p><a class="cta orange" href="#courts">Ver canchas <span aria-hidden="true">↓</span></a></div>
    <div class="hero-photo" role="img" aria-label="Cancha de pádel al aire libre"></div></section>
    <section id="courts"><div class="row spread section-title"><h2>Canchas del club</h2><small>Tarifas por hora en COP</small></div>
    <div class="row tabs filters">${["Todos", ...new Set(state.courts.map((c) => c.sport))].map((sport, index) => `<button class="soft" aria-pressed="${filter === sport}" onclick="filterSport(${index})">${esc(sport)}</button>`).join("")}</div>
    <div class="grid courts">${state.courts
      .filter((c) => filter === "Todos" || c.sport === filter)
      .map(card)
      .join("")}</div></section>
    <section class="community-strip row spread"><div><h2>Partidos abiertos</h2><p>Encuentra un partido con plazas disponibles.</p></div><button onclick="go('community')">Ver partidos ↗</button></section>`;
}
function filterSport(index) {
  filter = ["Todos", ...new Set(state.courts.map((c) => c.sport))][index];
  render();
}
function book(id, h = 11, existingId = "") {
  const c = court(id);
  const existing = findBooking(state, existingId);
  const editing = Boolean(existing);
  modal.innerHTML = `<h2>${editing ? "Reprogramar" : "Reservar"} · ${esc(c.name)}</h2>
    <form id="booking">
      <div id="slot-step"><p class="tag">1 / Horario</p>
      <div class="form-grid"><label>Fecha <input name="date" type="date" min="${today()}" value="${existing?.date ?? date}" required></label>
      <label>Duración <select name="duration">${[30, 60, 90, 120]
        .filter((n) => !editing || n === reservations.duration(existing))
        .map((n) => `<option ${n === 60 ? "selected" : ""}>${n}</option>`)
        .join("")}</select></label></div>
      <div id="slots" class="slots" aria-label="Horas disponibles"></div>
      <p id="quote" aria-live="polite"></p><button type="button" id="next" class="orange">Continuar</button></div>
      <div id="details-step" hidden><p class="tag">2 / Confirmación</p><p id="summary"></p>
      ${
        editing
          ? ""
          : `<label>Tu nombre <input name="name" maxlength="60" placeholder="Nombre del organizador" disabled required></label>
      ${role === "Operador" || role === "Propietario" ? '<label>Repetición <select name="repeat"><option value="1">Una sola reserva</option><option value="4">Cada semana · 4 reservas</option></select></label>' : ""}
      <label>Pago simulado por reserva <select name="pay"><option value="0">Pagar en el club</option><option value="0.5">Anticipo 50%</option><option value="1">Pago completo</option></select></label>
      <details><summary>Equipos y jugadores</summary><label>Equipo local <input name="a" maxlength="60"></label>
      <label>Equipo visitante <input name="b" maxlength="60"></label>
      <label>Invitados <input name="friends" placeholder="Nombres separados por comas"></label>
      <label>Nivel <select name="level"><option>Todos los niveles</option><option>Principiante</option><option>Intermedio</option><option>Avanzado</option></select></label>
      <label><input type="checkbox" name="open"> Publicar plazas disponibles</label></details>`
      }
      <button class="orange">${editing ? "Guardar cambio" : "Confirmar reserva"}</button>
      <button class="soft" type="button" id="back">Volver al horario</button></div>
      <button type="button" class="soft" onclick="modal.close()">Cerrar</button>
    </form>`;
  const form = modal.querySelector("form");
  const controls = form.elements;
  const first = modal.querySelector("#slot-step");
  const second = modal.querySelector("#details-step");
  const next = modal.querySelector("#next");
  let selected = existing ? reservations.start(existing) : h * 60;
  const total = () =>
    reservations.price(
      c,
      controls.date.value,
      selected,
      +controls.duration.value,
    );
  function slots() {
    const availability = [];
    const latest = repository.read();
    for (
      let minute = reservations.opens;
      minute < reservations.closes;
      minute += 30
    ) {
      try {
        reservations.validate(
          latest,
          id,
          controls.date.value,
          minute,
          +controls.duration.value,
          existingId,
        );
        availability.push(minute);
      } catch {}
    }
    if (!availability.includes(selected)) selected = availability[0];
    modal.querySelector("#slots").innerHTML =
      availability
        .map(
          (minute) =>
            `<button type="button" class="soft" aria-pressed="${minute === selected}" data-minute="${minute}">${reservations.time(minute)}</button>`,
        )
        .join("") || "<p>Sin horarios disponibles.</p>";
    next.disabled = selected === undefined;
    modal.querySelector("#quote").textContent =
      selected === undefined ? "" : money(total()) + " en total";
  }
  modal.querySelector("#slots").onclick = (event) => {
    if (event.target.dataset.minute) {
      selected = +event.target.dataset.minute;
      slots();
    }
  };
  controls.date.onchange = controls.duration.onchange = slots;
  next.onclick = () => {
    first.hidden = true;
    second.hidden = false;
    if (controls.name) controls.name.disabled = false;
    modal.querySelector("#summary").textContent =
      controls.date.value +
      " · " +
      reservations.time(selected) +
      " · " +
      money(total());
    (controls.name ?? second.querySelector("button")).focus();
  };
  modal.querySelector("#back").onclick = () => {
    second.hidden = true;
    first.hidden = false;
    if (controls.name) controls.name.disabled = true;
    slots();
  };
  form.onsubmit = (event) => {
    event.preventDefault();
    if (second.hidden) return next.click();
    const values = new FormData(form);
    update(
      (data) => {
        const d = values.get("date"),
          length = +values.get("duration");
        reservations.validate(data, id, d, selected, length, existingId);
        const currentCourt = data.courts.find((item) => item.id === id);
        const cost = reservations.price(currentCourt, d, selected, length);
        const schedule = {
          date: d,
          minute: selected,
          hour: Math.floor(selected / 60),
          duration: length,
          total: cost,
        };
        if (editing) {
          const booking = findBooking(data, existingId);
          if (!["Confirmada", "Pendiente"].includes(booking?.status))
            throw new Error("Esta reserva ya no se puede reprogramar.");
          if (booking.paid > cost)
            throw new Error(
              "La nueva tarifa es inferior al importe ya registrado.",
            );
          Object.assign(booking, schedule);
          return;
        }
        const name = values.get("name").trim();
        if (!name) throw new Error("Escribe el nombre del organizador.");
        const friends = values
          .get("friends")
          .split(",")
          .map((name) => name.trim())
          .filter(Boolean);
        if (friends.length >= c.capacity)
          throw new Error("La lista supera la capacidad de la cancha.");
        const repetitions = +(values.get("repeat") ?? 1);
        const occurrences = Array.from({ length: repetitions }, (_, index) => {
          const occurrenceDate = shiftDate(d, index * 7);
          try {
            reservations.validate(data, id, occurrenceDate, selected, length);
          } catch (error) {
            throw new Error(occurrenceDate + " · " + error.message);
          }
          const total = reservations.price(
            currentCourt,
            occurrenceDate,
            selected,
            length,
          );
          return {
            ...schedule,
            date: occurrenceDate,
            total,
            id: crypto.randomUUID(),
            court: id,
            name,
            a: values.get("a").trim() || name,
            b: values.get("b").trim() || "Visitantes",
            friends: friends.join(", "),
            level: values.get("level"),
            paid: Math.round(total * +values.get("pay")),
            status: "Confirmada",
            open: values.has("open"),
          };
        });
        data.bookings.push(...occurrences);
        for (const booking of occurrences) {
          if (booking.paid)
            (data.movements ??= []).push({
              date: today(),
              booking: booking.id,
              method: "Simulado",
              amount: booking.paid,
            });
        }
      },
      () => {
        modal.close();
        if (role === "Deportista") page = "mine";
        toast(editing ? "Reserva reprogramada" : "Reserva confirmada");
      },
    );
  };
  slots();
  modal.showModal();
}
function entry(b) {
  const c = court(b.court);
  const actions = [];
  if (b.status === "Confirmada")
    actions.push(`<button onclick="ticket('${b.id}')">QR / acceso</button>`);
  if (["Confirmada", "Pendiente"].includes(b.status)) {
    actions.push(`<button class="soft" onclick="share('${b.id}')">Invitar</button>
      <button class="soft" onclick="book(${c.id},11,'${b.id}')">Reprogramar</button>
      <button class="soft" onclick="cancel('${b.id}')">Cancelar</button>`);
    if (b.status === "Pendiente" && role !== "Deportista")
      actions.push(
        `<button class="orange" onclick="confirmBooking('${b.id}')">Confirmar</button>`,
      );
  }
  return `<div class="entry"><div><span class="pill">${esc(b.status)}</span><h3>${esc(c.name)} · ${bookingTime(b)}</h3>
    <small>${esc(b.date)} · ${esc(b.a)} vs ${esc(b.b)} · ${money(b.paid)} pagados</small>
    ${b.result ? `<p>Resultado ${b.result.local} – ${b.result.visitor}</p>` : ""}</div><div class="row">${actions.join("")}</div></div>`;
}
function confirmBooking(id) {
  update((data) => {
    const b = findBooking(data, id);
    if (b?.status !== "Pendiente")
      throw new Error("La reserva ya no está pendiente.");
    b.status = "Confirmada";
  });
}
function share(id) {
  const b = findBooking(state, id);
  const message =
    "¿Jugamos? " + court(b.court).name + " · " + b.date + " " + bookingTime(b);
  window.open(
    "https://wa.me/?text=" + encodeURIComponent(message),
    "_blank",
    "noopener",
  );
}
function cancel(id) {
  if (!confirm("¿Cancelar reserva?")) return;
  update(
    (data) => {
      const booking = findBooking(data, id);
      if (!["Confirmada", "Pendiente"].includes(booking?.status))
        throw new Error("Esta reserva ya no se puede cancelar.");
      booking.status = "Cancelada";
    },
    () => toast("Reserva cancelada"),
  );
}
function ticket(id) {
  const b = findBooking(state, id);
  const url = location.origin + "/?checkin=" + encodeURIComponent(id);
  modal.innerHTML = `<h2>Tu acceso</h2><p>${esc(court(b.court).name)} · ${esc(b.date)} · ${bookingTime(b)}</p>
    <div id="qr"></div><p class="big">${esc(id)}</p>
    <p>Envía el código al operador para registrar tu llegada.</p>
    <button class="orange" onclick="start('${id}', true)">Simular escaneo / iniciar</button>
    <button class="soft" onclick="modal.close()">Cerrar</button>`;
  modal.showModal();
  new QRCode(modal.querySelector("#qr"), {
    text: url,
    width: 180,
    height: 180,
  });
}
function start(code, demo = false) {
  code = code.trim();
  try {
    code = new URL(code).searchParams.get("checkin") ?? "";
  } catch {}
  return update(
    (data) => reservations.checkIn(data, code, demo),
    () => {
      if (modal.open) modal.close();
      toast("Acceso confirmado · marcador activado");
    },
  );
}
function access() {
  return `<h2>Validar acceso</h2><form class="card" id="access" onsubmit="event.preventDefault();start(this.code.value,this.demo.checked)">
    <label>Código de reserva <input name="code" required placeholder="Código o enlace QR"></label>
    <label><input name="demo" type="checkbox"> Modo DEMO</label>
    <div class="row"><button class="orange">Validar acceso</button>
    <button type="button" class="soft" onclick="scan()">Usar cámara</button></div>
    <p id="camera-status" role="status"></p><video id="camera" playsinline muted hidden></video>
    </form>`;
}
async function scan() {
  const form = document.querySelector("#access");
  const video = form.querySelector("video");
  const status = form.querySelector("#camera-status");
  const trigger = form.querySelector("button[type=button]");
  trigger.disabled = true;
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: "environment" } },
    });
    video.srcObject = stream;
    video.hidden = false;
    await video.play();
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d", { willReadFrequently: true });
    const deadline = Date.now() + 60000;
    status.textContent = "Apunta la cámara al código QR.";
    while (form.isConnected && Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 120));
      if (!video.videoWidth) continue;
      canvas.width = Math.min(video.videoWidth, 640);
      canvas.height = Math.round(
        (video.videoHeight * canvas.width) / video.videoWidth,
      );
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      const frame = context.getImageData(0, 0, canvas.width, canvas.height);
      const result = jsQR(frame.data, frame.width, frame.height);
      if (!result) continue;
      form.elements.code.value = result.data;
      status.textContent = "Código leído. Pulsa Validar acceso.";
      return;
    }
    status.textContent = "Tiempo de escaneo agotado.";
  } catch {
    status.textContent =
      "Cámara no disponible. Puedes ingresar el código manualmente.";
  } finally {
    stream?.getTracks().forEach((track) => track.stop());
    video.hidden = true;
    trigger.disabled = false;
  }
}
function players(b) {
  return [b.name, ...(b.friends ?? "").split(",")]
    .map((n) => n.trim())
    .filter(Boolean);
}
function community() {
  const open = state.bookings.filter(
    (b) =>
      b.open &&
      b.status === "Confirmada" &&
      players(b).length < court(b.court).capacity,
  );
  return `<h1>Partidos abiertos</h1><div class="list">${
    open
      .map((b) => {
        const c = court(b.court),
          count = players(b).length;
        return `<div class="entry"><div><h3>${esc(b.a)}</h3><p>${esc(c.name)} · ${esc(b.date)} ${bookingTime(b)}</p>
      <small>${esc(b.level ?? "Todos los niveles")} · ${count} de ${c.capacity} · ${money(Math.ceil(bookingTotal(b) / c.capacity))} por plaza al completar</small></div>
      <button onclick="join('${b.id}')">Unirme</button></div>`;
      })
      .join("") || "<p>No hay plazas disponibles.</p>"
  }</div>`;
}
function join(id) {
  modal.innerHTML =
    '<h2>Unirme al partido</h2><form><label>Nombre <input name="player" required maxlength="60"></label><button class="orange">Confirmar asistencia</button><button type="button" class="soft" onclick="modal.close()">Cerrar</button></form>';
  modal.querySelector("form").onsubmit = (event) => {
    event.preventDefault();
    const name = new FormData(event.target).get("player").trim();
    update(
      (data) => {
        const b = findBooking(data, id);
        const c = data.courts.find((c) => c.id === b?.court);
        if (
          !c ||
          !b.open ||
          b.status !== "Confirmada" ||
          players(b).length >= c.capacity
        )
          throw new Error("Ya no hay plazas disponibles.");
        if (
          !name ||
          name.includes(",") ||
          players(b).some(
            (player) => player.toLowerCase() === name.toLowerCase(),
          )
        )
          throw new Error("Ingresa un nombre distinto que no contenga comas.");
        b.friends = [b.friends, name].filter(Boolean).join(", ");
      },
      () => {
        modal.close();
        toast("Asistencia confirmada");
      },
    );
  };
  modal.showModal();
}
function admin() {
  const tabs =
    role === "Entrenador"
      ? ["Academia", "Agenda"]
      : role === "Propietario"
        ? [
            "Indicadores",
            "Agenda",
            "Caja",
            "Clientes",
            "Canchas",
            "Inventario",
            "Membresías",
            "Academia",
            "Torneos",
          ]
        : [
            "Agenda",
            "Caja",
            "Clientes",
            "Marcadores",
            "Inventario",
            "Membresías",
            "Academia",
            "Torneos",
          ];
  const bookings = state.bookings.filter(
    (b) => b.date === date && b.status !== "Cancelada",
  );
  return `<div class="row spread"><div><span class="tag">Club Norte</span><h1>${role === "Entrenador" ? "Entrenamiento" : "Administración"}</h1></div>
  ${role === "Propietario" ? `<button class="soft" onclick="resetDemo()">Restablecer demo</button>` : `<a class="cta soft" href="/marcador?court=1" target="_blank" rel="noopener">Abrir pantalla ↗</a>`}</div>
  <div class="row tabs">${tabs.map((t) => `<button class="${t === adminTab ? "active" : "soft"}" onclick="adminTab='${t}';render()">${t}</button>`).join("")}</div>${adminContent(bookings)}`;
}
function resetDemo() {
  if (
    confirm(
      "¿Restablecer los datos de demostración y borrar los cambios locales?",
    )
  ) {
    update(
      (data) => {
        Object.keys(data).forEach((key) => delete data[key]);
        Object.assign(data, seed());
      },
      () => toast("Datos de demostración restablecidos"),
    );
  }
}
function adminContent(bs) {
  if (adminTab === "Agenda") return agenda(bs);
  if (adminTab === "Indicadores") return dashboards();
  if (adminTab === "Caja") return cash(bs);
  if (adminTab === "Marcadores")
    return `<div class="grid">${state.courts
      .map((c) => {
        const m = state.matches[c.id];
        const description = m?.active
          ? esc(m.a) +
            " " +
            scoring.display(m, "sa").value +
            " : " +
            scoring.display(m, "sb").value +
            " " +
            esc(m.b)
          : "Esperando partido";
        return `<div class="card"><h3>${esc(c.name)}</h3><p>${description}</p>
    <a href="/marcador?court=${c.id}" target="_blank" rel="noopener">Abrir pantalla ↗</a>
    ${
      m?.active
        ? `<div class="row"><button ${m.winner ? "disabled" : ""} onclick="point(${c.id},'sa')">+ Local</button>
      <button ${m.winner ? "disabled" : ""} onclick="point(${c.id},'sb')">+ Visitante</button>
      ${m.period < m.rules?.periods ? `<button class="soft" onclick="nextPeriod(${c.id})">Siguiente periodo</button>` : ""}
      <button class="orange" onclick="finish(${c.id})">Finalizar</button></div>`
        : ""
    }</div>`;
      })
      .join("")}</div>`;
  if (adminTab === "Clientes") {
    const customers = [
      ...new Set(state.bookings.map((b) => b.name).filter(Boolean)),
    ];
    return `<div class="list">${customers
      .map((name) => {
        const bookings = state.bookings.filter(
          (b) => b.name === name && b.status !== "Cancelada",
        );
        const visits = bookings.filter((b) => b.status === "Finalizada");
        const last = visits
          .map((b) => b.date)
          .sort()
          .at(-1);
        return `<div class="entry"><strong>${esc(name)}</strong><span>${visits.length} visitas · ${money(bookings.reduce((n, b) => n + b.paid, 0))} · ${last ? "Última visita " + last : "Sin visitas completadas"}</span></div>`;
      })
      .join("")}</div>`;
  }
  if (adminTab === "Canchas")
    return `<div class="grid">${state.courts
      .map(
        (c) => `<div class="card"><h3>${esc(c.name)}</h3>
    <label>Tarifa por hora <input type="number" min="0" value="${c.price}" onchange="rate(${c.id},this.value)"></label></div>`,
      )
      .join("")}
    <div class="card"><label>Tolerancia de acceso (minutos)<input type="number" min="0" max="60" value="${state.settings?.checkInMinutes ?? 15}" onchange="setTolerance(this.value)"></label></div></div>`;
  const key = {
    Inventario: "sales",
    Membresías: "members",
    Academia: "classes",
    Torneos: "tournaments",
  }[adminTab];
  return `<div class="row spread"><h2>${adminTab}</h2><button onclick="addItem('${key}')">Agregar</button></div>
    <div class="list">${state[key].map((value) => `<div class="entry">${esc(value)}</div>`).join("")}</div>`;
}
function addItem(key) {
  const value = prompt("Nombre o descripción")?.trim();
  if (value) update((data) => data[key].push(value));
}
function rate(id, value) {
  if (value !== "" && Number.isInteger(+value) && +value >= 0)
    update((data) => {
      data.courts.find((c) => c.id === id).price = +value;
    });
}
function setTolerance(value) {
  if (value !== "" && Number.isInteger(+value) && +value >= 0 && +value <= 60) {
    update((data) => {
      (data.settings ??= {}).checkInMinutes = +value;
    });
  }
}
function pay(id) {
  const b = findBooking(state, id);
  modal.innerHTML = `<h2>Registrar pago</h2><form>
    <label>Importe <input name="amount" type="number" min="1" max="${bookingTotal(b) - b.paid}" value="${bookingTotal(b) - b.paid}" required></label>
    <label>Método <select name="method"><option>Efectivo</option><option>Tarjeta</option><option>Transferencia</option></select></label>
    <button class="orange">Registrar</button><button class="soft" type="button" onclick="modal.close()">Cerrar</button></form>`;
  modal.querySelector("form").onsubmit = (event) => {
    event.preventDefault();
    const form = new FormData(event.target),
      amount = +form.get("amount");
    update(
      (data) => {
        const booking = findBooking(data, id);
        const total =
          booking.total ??
          data.courts.find((c) => c.id === booking.court).price;
        if (
          booking.status === "Cancelada" ||
          !Number.isInteger(amount) ||
          amount <= 0 ||
          booking.paid + amount > total
        )
          throw new Error("Verifica el saldo pendiente.");
        booking.paid += amount;
        (data.movements ??= []).push({
          date: today(),
          booking: id,
          method: form.get("method"),
          amount,
        });
      },
      () => {
        modal.close();
        toast("Pago registrado");
      },
    );
  };
  modal.showModal();
}
function point(id, side) {
  update((data) => scoring.point(data.matches[id], side));
}
function nextPeriod(id) {
  update((data) => {
    const m = data.matches[id];
    if (m?.active && m.period < m.rules?.periods) m.period++;
  });
}
function finish(id) {
  update((data) => {
    const m = data.matches[id];
    if (!m?.active) throw new Error("El partido ya finalizó.");
    const b = findBooking(data, m.id);
    m.active = false;
    m.endedAt = Date.now();
    b.status = "Finalizada";
    b.result = { local: m.sa, visitor: m.sb, sets: m.completedSets ?? [] };
    (data.matchHistory ??= []).push({ ...m, court: id });
  });
}
function scoreCourtId() {
  const club = location.pathname.split("/")[2];
  if (club && club !== repository.scope.clubId) return NaN;
  return Number(
    location.pathname.split("/")[3] ??
      new URLSearchParams(location.search).get("court") ??
      1,
  );
}
function score() {
  const c = court(scoreCourtId());
  if (!c)
    return '<section class="score"><h1>Cancha no encontrada</h1></section>';
  const m = state.matches[c.id];
  const next = state.bookings
    .filter(
      (b) =>
        b.court === c.id &&
        b.status === "Confirmada" &&
        reservations.timestamp(b.date, reservations.start(b)) > Date.now(),
    )
    .sort(
      (a, b) =>
        reservations.timestamp(a.date, reservations.start(a)) -
        reservations.timestamp(b.date, reservations.start(b)),
    )[0];
  const team = (name, side) => {
    const points = m.active
      ? scoring.display(m, side)
      : { value: m[side], detail: "" };
    return `<div><h1>${esc(name)}</h1><div class="number">${points.value}</div><p>${points.detail}</p></div>`;
  };
  const resultVisible =
    m && (m.active || !m.endedAt || Date.now() - m.endedAt < 120000);
  return `<section class="score"><span class="tag">Club Norte · ${esc(c.name)} · ${esc(c.sport)}</span>
    ${
      resultVisible
        ? `<p class="tag">${m.active ? "En vivo" : "Resultado final"} ${m.active && m.rules?.periods ? " · Periodo " + m.period : ""}</p>
    <div class="scoregrid">${team(m.a, "sa")}${team(m.b, "sb")}</div>${m.active ? '<div id="clock" class="clock"></div><p id="remaining"></p>' : ""}`
        : "<h1>Marcador en espera</h1><p>La pantalla se activa al validar el acceso.</p>"
    }
    ${next && !m?.active ? `<p>Próxima reserva · ${esc(next.date)} ${bookingTime(next)}</p>` : ""}
    <button class="soft" onclick="document.documentElement.requestFullscreen?.()">Pantalla completa</button></section>`;
}
function tick() {
  if (page !== "score") return;
  const el = document.querySelector("#clock");
  const m = state.matches[scoreCourtId()];
  if (!el || !m?.active) {
    if (
      m?.endedAt &&
      Date.now() - m.endedAt >= 120000 &&
      document.querySelector(".scoregrid")
    )
      render();
    return;
  }
  const seconds = Math.max(0, Math.floor((Date.now() - m.start) / 1000));
  const format = (n) =>
    String(Math.floor(n / 60)).padStart(2, "0") +
    ":" +
    String(n % 60).padStart(2, "0");
  el.textContent = format(seconds);
  if (!m.deadline) return;
  const remaining = Math.max(0, Math.ceil((m.deadline - Date.now()) / 1000));
  const output = document.querySelector("#remaining");
  output.textContent = remaining
    ? format(remaining) + " restantes"
    : "Tiempo de reserva finalizado";
  output.classList.toggle("ending", remaining <= 300);
}
function render() {
  app.innerHTML =
    page === "score"
      ? score()
      : header() +
        "<main>" +
        (page === "home"
          ? home()
          : page === "mine"
            ? '<h2>Mis reservas</h2><div class="list">' +
              state.bookings
                .filter((b) => b.status !== "Bloqueada" && b.name)
                .map(entry)
                .join("") +
              "</div>"
            : page === "community"
              ? community()
              : page === "access"
                ? access()
                : admin()) +
        "</main>";
  tick();
}
render();
setInterval(tick, 1000);
const check = new URLSearchParams(location.search).get("checkin");
if (check && page !== "score") {
  page = "access";
  role = "Operador";
  render();
  document.querySelector("#access input[name=code]").value = check;
}
