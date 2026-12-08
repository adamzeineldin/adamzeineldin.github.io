/* Blog posts: play looping clips (video[data-autoplay]) only while they're on screen. */
(() => {
  const clips = document.querySelectorAll('video[data-autoplay]');
  if (!clips.length || !('IntersectionObserver' in window)) return;

  const observer = new IntersectionObserver(entries => {
    entries.forEach(({ target, isIntersecting }) => {
      if (isIntersecting) {
        target.play().catch(err => console.warn('Clip could not autoplay:', err));
      } else {
        target.pause();
      }
    });
  }, { threshold: 0.25 });

  clips.forEach(clip => observer.observe(clip));
})();
