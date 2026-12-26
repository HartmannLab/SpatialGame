import "./styles.css";
import faviconUrl from "./assets/favicon-64.png";
import touchIconUrl from "./assets/icon-192.png";
import { countOpen } from "./opens";
import { startBackdrop } from "./ui/backdrop";
import { showIntro, introSeen } from "./ui/intro";
import { showReview } from "./ui/review";
import { showTitle } from "./ui/screens";

function route(): void {
  if (location.hash === "#review") showReview();
  else if (!introSeen()) showIntro(showTitle);
  else showTitle();
}

// Icons are imported (not linked in index.html) so the single-file build inlines them as data URLs.
for (const [rel, href] of [["icon", faviconUrl], ["apple-touch-icon", touchIconUrl]]) {
  const link = document.createElement("link");
  link.rel = rel;
  link.href = href;
  document.head.append(link);
}

startBackdrop();
window.addEventListener("hashchange", route);
route();
countOpen();
