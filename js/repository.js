const repository = (() => {
  // The default tenant retains the existing key so installed demos keep their data.
  const scope = Object.freeze({ organizationId: "demo", clubId: "norte" });
  const key = "cancha-demo-v1";
  const channel =
    typeof BroadcastChannel === "function" ? new BroadcastChannel(key) : null;
  function read() {
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      if (Array.isArray(saved?.courts) && Array.isArray(saved?.bookings))
        return saved;
    } catch {}
    return seed();
  }
  function write(data) {
    localStorage.setItem(key, JSON.stringify(data));
    channel?.postMessage("changed");
  }
  function subscribe(listener) {
    addEventListener("storage", (event) => {
      if (event.key === key || event.key === null) listener();
    });
    channel?.addEventListener("message", listener);
  }
  function update(change) {
    const run = () => {
      const data = read();
      change(data);
      write(data);
      return data;
    };
    return navigator.locks
      ? navigator.locks.request(key, run)
      : Promise.resolve().then(run);
  }
  return { scope, read, subscribe, update };
})();
