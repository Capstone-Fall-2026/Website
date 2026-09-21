const lenis = new Lenis({ lerp: 0.1 });
function raf(time) { lenis.raf(time); requestAnimationFrame(raf); }
requestAnimationFrame(raf);

const visual = document.querySelector('.visual');
const obs = new IntersectionObserver(entries => {
  entries.forEach(e => {
    e.target.classList.toggle('active', e.isIntersecting);
    if (e.isIntersecting) visual.textContent = e.target.dataset.step;
  });
}, { threshold: 0.6 });

document.querySelectorAll('.step').forEach(el => obs.observe(el));
