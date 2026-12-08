const { readFileSync } = require("node:fs");
const path = require("node:path");
const { runInNewContext } = require("node:vm");
const assert = require("node:assert/strict");
const test = require("node:test");

const source = ["booking", "scoring"]
  .map((name) =>
    readFileSync(path.join(__dirname, "../js", name + ".js"), "utf8"),
  )
  .join("\n");
const { reservations, scoring } = runInNewContext(
  source + "\n({reservations,scoring})",
);

test("detects partial overlaps and allows adjacent and cancelled reservations", () => {
  const booking = {
    id: "legacy",
    court: 1,
    date: "2030-02-03",
    hour: 10,
    status: "Confirmada",
  };
  assert.equal(
    reservations.conflict([booking], 1, booking.date, 630, 60),
    booking,
  );
  assert.equal(
    reservations.conflict([booking], 1, booking.date, 660, 60),
    undefined,
  );
  booking.status = "Cancelada";
  assert.equal(
    reservations.conflict([booking], 1, booking.date, 630, 60),
    undefined,
  );
});

test("prices each half-hour using Colombian day and rate rules", () => {
  const court = {
    price: 80000,
    rates: [{ days: [1], from: 17, to: 22, price: 100000 }],
  };
  assert.equal(reservations.price(court, "2030-02-04", 990, 90), 140000);
});

test("check-in respects tolerance, rejects replay and starts the court session", () => {
  const booking = {
    id: "TEST",
    court: 1,
    date: "2030-02-04",
    minute: 600,
    duration: 90,
    status: "Confirmada",
  };
  const data = {
    bookings: [booking],
    courts: [{ id: 1, sport: "Pádel" }],
    matches: {},
    settings: { checkInMinutes: 10 },
  };
  const start = reservations.timestamp(booking.date, booking.minute);
  assert.throws(
    () => reservations.checkIn(data, "TEST", false, start - 600001),
    /fuera/,
  );
  const match = reservations.checkIn(data, "test", false, start - 600000);
  assert.equal(match.deadline, start + 90 * 60000);
  assert.equal(booking.status, "En juego");
  assert.throws(() => reservations.checkIn(data, "TEST", true, start), /usado/);
});

test("tennis plays deuce, advantage and a 6–6 tiebreak", () => {
  const m = {
    active: true,
    sa: 0,
    sb: 0,
    rules: scoring.rules({ sport: "Tenis" }),
  };
  const points = (side, count) => {
    for (let i = 0; i < count; i++) scoring.point(m, side);
  };
  points("sa", 3);
  points("sb", 3);
  assert.equal(scoring.display(m, "sa").value, "40");
  points("sa", 1);
  assert.equal(scoring.display(m, "sa").value, "AD");
  points("sb", 1);
  points("sb", 2);
  assert.equal(m.games[1], 1);
  for (let i = 0; i < 5; i++) {
    points("sa", 4);
    points("sb", 4);
  }
  points("sa", 4);
  points("sa", 6);
  points("sb", 6);
  points("sa", 2);
  assert.equal(m.sa, 1);
  assert.equal(m.completedSets[0].join("-"), "7-6");
});

test("badminton wins by two or at the configured cap", () => {
  const m = {
    active: true,
    sa: 0,
    sb: 0,
    rules: scoring.rules({ sport: "Bádminton" }),
  };
  for (let i = 0; i < 29; i++) {
    scoring.point(m, "sa");
    scoring.point(m, "sb");
  }
  scoring.point(m, "sa");
  assert.equal(m.sa, 1);
  assert.equal(m.completedSets[0].join("-"), "30-29");
});
