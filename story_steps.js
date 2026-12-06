// Scroll progress scrubs each narrative beat over the same share of the scrolling distance.
function StorySteps(tl, rests) {
  const duration = tl.duration();
  const ends = rests.length ? rests : [duration];
  return (progress) => {
    const position = Math.min(Math.max(progress, 0), 1) * ends.length;
    const index = Math.min(Math.floor(position), ends.length - 1);
    const start = index ? ends[index - 1] : 0;
    tl.time(start + (ends[index] - start) * (position - index));
  };
}

const STORY_SCROLL_VH_PER_BEAT = 65;
