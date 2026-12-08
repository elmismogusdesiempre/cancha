const scoring = (() => {
  function rules(court) {
    if (court.rules) return { ...court.rules };
    if (["Pádel", "Tenis"].includes(court.sport))
      return { type: "racket", sets: 2 };
    if (court.sport === "Bádminton")
      return { type: "badminton", target: 21, cap: 30, sets: 2 };
    if (/fútbol|futbol/i.test(court.sport))
      return { type: "football", periods: 2 };
    return { type: "points", increment: 1 };
  }
  function point(match, side) {
    if (!match?.active) throw new Error("El partido ya no está activo.");
    if (match.winner) throw new Error("El partido ya tiene ganador.");
    const index = side === "sa" ? 0 : 1;
    const other = 1 - index;
    const config = match.rules ?? { type: "points" };
    if (!["racket", "badminton"].includes(config.type)) {
      match[side] += config.increment ?? 1;
      return;
    }
    const points = (match.points ??= [0, 0]);
    const games = (match.games ??= [0, 0]);
    const sets = (match.sets ??= [0, 0]);
    points[index]++;
    const lead = points[index] - points[other];
    if (config.type === "badminton") {
      if (
        points[index] < config.target ||
        (lead < 2 && points[index] < config.cap)
      )
        return;
    } else {
      const tieBreak = games[0] === 6 && games[1] === 6;
      if (points[index] < (tieBreak ? 7 : 4) || lead < 2) return;
      games[index]++;
      match.points = [0, 0];
      if (!tieBreak && (games[index] < 6 || games[index] - games[other] < 2))
        return;
    }
    (match.completedSets ??= []).push(
      config.type === "racket" ? [...games] : [...points],
    );
    sets[index]++;
    match.sa = sets[0];
    match.sb = sets[1];
    match.points = [0, 0];
    match.games = [0, 0];
    if (sets[index] >= config.sets) match.winner = side;
  }
  function display(match, side) {
    const index = side === "sa" ? 0 : 1;
    const points = match.points ?? [0, 0];
    const games = match.games ?? [0, 0];
    if (match.rules?.type === "racket") {
      const tieBreak = games.every((game) => game === 6);
      const value = tieBreak
        ? points[index]
        : points.every((point) => point >= 3)
          ? points[index] > points[1 - index]
            ? "AD"
            : "40"
          : [0, 15, 30, 40][points[index]];
      return {
        value,
        detail: games[index] + " juegos · " + match[side] + " sets",
      };
    }
    if (match.rules?.type === "badminton")
      return { value: points[index], detail: match[side] + " juegos ganados" };
    return { value: match[side], detail: "" };
  }
  return { rules, point, display };
})();
