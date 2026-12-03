// Scroll progress directly scrubs the restaurant story timeline, so every scroll movement advances the scene.
function StorySteps(tl) {
  const duration = tl.duration();
  return (progress) => {
    tl.time(Math.min(Math.max(progress, 0), 1) * duration);
  };
}
