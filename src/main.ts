import "./styles.css";
import { showIntro, introSeen } from "./ui/intro";
import { showReview } from "./ui/review";
import { showTitle } from "./ui/screens";

function route(): void {
  if (location.hash === "#review") showReview();
  else if (!introSeen()) showIntro(showTitle);
  else showTitle();
}

window.addEventListener("hashchange", route);
route();
