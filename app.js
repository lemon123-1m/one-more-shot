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
    if (!img) return;
    img.fetchPriority = index === bounded ? 'high' : 'low';
    if (!img.hasAttribute('srcset')) {
      const small = img.dataset.src;
      const full = small.replace('images/', 'hd/');
      img.sizes = '(min-aspect-ratio: 16/9) 177.78vh, 100vw';
      img.onerror = () => {
        img.onerror = null;
        img.removeAttribute('srcset');
        img.src = small;
      };
      img.srcset = window.matchMedia('(min-width: 1100px)').matches ? full + ' 5760w' : small + ' 1920w, ' + full + ' 5760w';
      img.src = small;
    }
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
  if (current === 11) {
    const demo = slides[current].querySelector('iframe');
    if (!demo.hasAttribute('src')) demo.src = demo.dataset.src;
    else demo.contentWindow.postMessage('show-demo', '*');
  }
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
document.querySelector('.prototype-link')?.addEventListener('click', () => showPage(slides.length - 1));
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
