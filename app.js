const slides = [...document.querySelectorAll('.slide')];
const pageButtons = [...document.querySelectorAll('.page-nav button')];
const prevButton = document.querySelector('.page-turn--prev');
const nextButton = document.querySelector('.page-turn--next');
const prototypeHotspot = document.getElementById('prototype-hotspot');
const hashIndex = slides.findIndex((slide) => `#${slide.id}` === location.hash);
let current = hashIndex >= 0 ? hashIndex : 0;
let locked = false;

const showPage = (nextIndex) => {
  const bounded = Math.min(slides.length - 1, Math.max(0, nextIndex));
  if (bounded === current && slides[current].classList.contains('is-active')) return;

  const loadSlide = (index) => {
    const slide = slides[index];
    if (!slide) return;
    const img = slide.querySelector('img[data-src]');
    if (img) img.src = img.dataset.src;
    const frame = slide.querySelector('iframe[data-src]');
    if (frame) frame.src = frame.dataset.src;
  };
  loadSlide(bounded);
  loadSlide(bounded + 1);

  slides.forEach((slide, index) => {
    slide.classList.toggle('is-active', index === bounded);
    slide.classList.toggle('is-before', index < bounded);
  });

  pageButtons.forEach((button, index) => {
    if (index === bounded) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });

  current = bounded;
  document.body.classList.toggle('is-interactive-page', current === 7);
  prototypeHotspot.classList.toggle('is-visible', current === 0);
  prevButton.disabled = current === 0;
  nextButton.disabled = current === slides.length - 1;
  history.replaceState(null, '', `#p${current + 1}`);
  document.title = `ONE MORE SHOT - 第 ${current + 1} 页`;
};

const turn = (direction) => {
  if (locked) return;
  showPage(current + direction);
  locked = true;
  window.setTimeout(() => { locked = false; }, 520);
};

prevButton.addEventListener('click', () => turn(-1));
nextButton.addEventListener('click', () => turn(1));
document.querySelector('.prototype-link')?.addEventListener('click', () => {
  showPage(slides.findIndex((slide) => slide.id === 'p8'));
});
pageButtons.forEach((button) => {
  button.addEventListener('click', () => showPage(Number(button.dataset.page)));
});

document.addEventListener('keydown', (event) => {
  if (['ArrowRight', 'ArrowDown', 'PageDown', ' '].includes(event.key)) {
    event.preventDefault();
    turn(1);
  }
  if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(event.key)) {
    event.preventDefault();
    turn(-1);
  }
  if (event.key === 'Home') showPage(0);
  if (event.key === 'End') showPage(slides.length - 1);
});

let touchStartX = 0;
document.addEventListener('touchstart', (event) => {
  touchStartX = event.changedTouches[0].clientX;
}, { passive: true });

document.addEventListener('touchend', (event) => {
  const delta = event.changedTouches[0].clientX - touchStartX;
  if (Math.abs(delta) > 48) turn(delta < 0 ? 1 : -1);
}, { passive: true });

showPage(current);
