// Counts how often the website is opened, without a server of our own: GitHub counts the downloads of each release
// file, so the game fetches a tiny text file once per start. That download count is the number of opens.
// Nothing is stored on the device, and the request carries no cookies and no referrer.
// The file is attached to the release v0.11.0 for good: moving it would restart the count (and break the README badge).

export const OPENS_FILE = "https://github.com/HartmannLab/SpatialGame/releases/download/v0.11.0/opened.txt";

/** Only the public website counts: not the app, a file opened from disk, a local server or the review page. */
export function countsAsOpen(url: Pick<Location, "protocol" | "hostname" | "pathname" | "hash">): boolean {
  return url.protocol === "https:" && url.hostname === "hartmannlab.github.io" && url.pathname.startsWith("/SpatialGame") && url.hash !== "#review";
}

export function countOpen(): void {
  if (!countsAsOpen(location)) return;
  // The answer can't be read ("no-cors") and isn't needed; offline or blocked, the game goes on as usual.
  void fetch(OPENS_FILE, { mode: "no-cors", cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer", keepalive: true }).catch(() => {});
}
