// A host sprite that feels alive: an irregular idle sway (different for each character, with a random
// tempo and phase per instance) and blinks at random intervals.
import { sprite } from "../art/sprites";
import type { SpeakerT } from "../content/schema";
import { spriteId, type Mood } from "../story/characters";
import { h } from "./dom";

export interface Host {
  el: HTMLElement;
  setMood: (mood: Mood) => void;
}

export function hostSprite(speaker: SpeakerT, mood: Mood, scale: number): Host {
  const el = h("span", { class: `host idle-${speaker}` });
  el.style.animationDuration = `${(2.6 + Math.random() * 1.8).toFixed(2)}s`;
  el.style.animationDelay = `-${(Math.random() * 4).toFixed(2)}s`;
  let open = sprite(spriteId(speaker, mood), scale);
  let closed = sprite(`${spriteId(speaker, mood)}-blink`, scale);

  const render = () => {
    closed.style.display = "none";
    el.replaceChildren(open, closed);
  };
  render();

  const blinkOnce = (then: () => void) => {
    open.style.display = "none";
    closed.style.display = "";
    setTimeout(() => {
      open.style.display = "";
      closed.style.display = "none";
      then();
    }, 110);
  };
  const schedule = () => {
    setTimeout(() => {
      if (!el.isConnected) return; // screen changed: stop blinking
      // Now and then, a quick double blink.
      blinkOnce(() => (Math.random() < 0.2 ? setTimeout(() => blinkOnce(schedule), 140) : schedule()));
    }, 1800 + Math.random() * 4700);
  };
  schedule();

  return {
    el,
    setMood(m: Mood) {
      open = sprite(spriteId(speaker, m), scale);
      closed = sprite(`${spriteId(speaker, m)}-blink`, scale);
      render();
    },
  };
}
