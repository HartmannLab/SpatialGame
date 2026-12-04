import "./styles.css";
import { showReview } from "./ui/review";
import { showTitle } from "./ui/screens";

function route(): void {
  if (location.hash === "#review") showReview();
  else showTitle();
}

window.addEventListener("hashchange", route);
route();
