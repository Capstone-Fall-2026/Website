// Story steps: shared by the restaurant maps. Scrolling chooses which beat of the story is showing; the beat's
// transition then plays through by itself and rests, so the map never stops halfway between two beats.
//   const step = StorySteps(tl, rests);   tl: the map's paused timeline; rests: the time each beat comes to rest
//   step(progress);                       progress: how far the page has scrolled through the map, 0 to 1
// Every beat gets an equal share of the scrolling.
function StorySteps(tl, rests) {
  const SPEED = 0.5;                  // seconds per unit of timeline (higher = slower transitions)
  const SHORTEST = 0.7, LONGEST = 2.4;
  const BACK = 0.6;                   // going back up plays faster: this share of the time
  const STICK = 0.15;                 // how far (in beats) you must scroll back past a boundary before it goes back
  const n = rests.length;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let beat = -1, tween = null;
  return (progress) => {
    const at = Math.min(Math.max(progress, 0), 1) * n;
    let next = Math.min(n - 1, Math.floor(at));
    if (next === beat - 1 && at > beat - STICK) next = beat;   // a tiny wobble at a boundary doesn't flip it back and forth
    if (next === beat) return;
    const jump = still || (beat < 0 && next > 0);   // loaded partway through: start there, without playing up to it
    const back = next < beat;
    beat = next;
    if (tween) tween.kill();
    if (jump) { tl.time(rests[beat]); return; }
    const seconds = gsap.utils.clamp(SHORTEST, LONGEST, Math.abs(rests[beat] - tl.time()) * SPEED) * (back ? BACK : 1);
    tween = gsap.to(tl, { time: rests[beat], duration: seconds, ease: 'sine.inOut' });
  };
}
