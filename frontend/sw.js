// Service worker της εφαρμογής. Δεν κρατάει τίποτα σε cache ώστε ο χρήστης να
// βλέπει πάντα την τελευταία έκδοση. Εδώ φτάνουν και οι ειδοποιήσεις push.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

// Στις συσκευές Apple (iPhone/iPad και Safari σε Mac) κάθε push πρέπει να δείχνει ειδοποίηση·
// αλλιώς θεωρείται «σιωπηλό» και μετά από λίγα τέτοια το Safari μπορεί να κόψει τις ειδοποιήσεις.
const UA = (self.navigator && self.navigator.userAgent) || "";
const MUST_SHOW = /iPhone|iPad|iPod|Macintosh/i.test(UA) && !/Chrome|Chromium|CriOS|Edg|Firefox|FxiOS|Android/i.test(UA);

// Το κείμενο έρχεται από το backend και είναι πάντα ουδέτερο (π.χ. «Έχεις νέο μήνυμα»).
self.addEventListener("push", (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) { data = {}; }
  const target = { open: data.open || "home", board: data.board || null };
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    // Αν ο χρήστης έχει ήδη ανοιχτή και μπροστά την εφαρμογή, δεν χρειάζεται ειδοποίηση.
    const visible = windows.find((c) => c.visibilityState === "visible" && c.focused);
    if (visible) visible.postMessage({ type: "push", ...target });
    // Για μηνύματα ο server δεν στέλνει καν ειδοποίηση όταν βλέπεις ήδη το συγκεκριμένο τσατ,
    // οπότε εδώ εμφανίζεται πάντα (π.χ. όταν είσαι σε άλλη οθόνη της εφαρμογής).
    if (visible && data.tag !== "test" && data.tag !== "messages" && !MUST_SHOW) return;
    await self.registration.showNotification(data.title || "Mentor", {
      body: data.body || "Έχεις κάτι νέο",
      tag: data.tag || "mentor",
      renotify: true,
      icon: "assets/app-icon-192.png",
      badge: "assets/app-icon-192.png",
      lang: "el",
      data: target,
    });
  })());
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = event.notification.data || { open: "home" };
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    if (windows.length) {
      const client = windows[0];
      await client.focus().catch(() => {});
      client.postMessage({ type: "open", ...target });
      return;
    }
    const params = new URLSearchParams({ open: target.open });
    if (target.board) params.set("board", target.board);
    await self.clients.openWindow(`./index.html?${params}`);
  })());
});

// Ο browser άλλαξε μόνος του τη συνδρομή: η εφαρμογή θα τη στείλει ξανά στο backend στο επόμενο άνοιγμα.
self.addEventListener("pushsubscriptionchange", () => {});
