(() => {
  const pages = new Map([
    ["", "home"], ["index.html", "home"], ["admin.html", "admin"],
    ["admin-gallery.html", "admin-gallery"], ["favorites.html", "favorites"], ["login.html", "login"],
  ]);
  const page = pages.get(location.pathname.split("/").pop());
  if (!page) return;

  const reported = new Set();
  function report(event) {
    if (reported.has(event)) return;
    reported.add(event);
    // Exception messages and page URLs can contain identifiers or credentials.
    void fetch("/api/telemetry", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event, page }),
      keepalive: true,
    }).catch(() => {});
  }

  window.addEventListener("error", () => report("browser_error"));
  window.addEventListener("unhandledrejection", () => report("unhandled_rejection"));
})();
