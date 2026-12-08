if ("serviceWorker" in navigator) {
  navigator.serviceWorker
    .register("/sw.js")
    .then((registration) => {
      function offerUpdate() {
        if (
          !registration.waiting ||
          !navigator.serviceWorker.controller ||
          document.querySelector("#pwa-update")
        )
          return;
        const button = document.createElement("button");
        button.id = "pwa-update";
        button.textContent = "Actualizar CANCHA.";
        button.onclick = () => {
          navigator.serviceWorker.addEventListener(
            "controllerchange",
            () => location.reload(),
            { once: true },
          );
          registration.waiting?.postMessage("ACTIVATE_UPDATE");
        };
        document.body.append(button);
      }
      offerUpdate();
      registration.addEventListener("updatefound", () =>
        registration.installing?.addEventListener("statechange", offerUpdate),
      );
    })
    .catch((error) => console.warn("PWA:", error.message));
}
