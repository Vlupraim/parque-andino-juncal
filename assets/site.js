// Transición entre páginas: un velo crema con el logo, el pájaro aleteando y un infinito que se dibuja.
// Las páginas se precargan al acercar el mouse (o al tocarlas), así el cambio es casi inmediato.
(() => {
  const KEY = 'paj-veil', reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const veil = document.createElement('div');
  veil.className = 'page-veil';
  veil.setAttribute('aria-hidden', 'true');
  veil.innerHTML = `<div class="veil-logo"></div>
    <svg class="veil-infinity" viewBox="0 0 100 40"><path class="track" d="M50 20C38 6 20 6 20 20s18 14 30 0 30-14 30 0-18 14-30 0Z"/><path class="run" d="M50 20C38 6 20 6 20 20s18 14 30 0 30-14 30 0-18 14-30 0Z" pathLength="100"/></svg>`;
  document.body.append(veil);
  const bird = AveJuncal.logo(veil.querySelector('.veil-logo'));
  let stopFlap = null;

  function cover() {
    veil.classList.add('is-on');
    if (!reduced) stopFlap = bird.hover(12);
  }
  function uncover() {
    veil.classList.remove('is-on');
    document.documentElement.classList.remove('veil-arrive');
    setTimeout(() => { stopFlap?.(); stopFlap = null; }, 600);
  }

  // Llegada: si venimos de otra página del sitio, el velo ya cubre la pantalla y se levanta al cargar.
  if (document.documentElement.classList.contains('veil-arrive')) {
    cover();
    sessionStorage.removeItem(KEY);
    const ready = () => setTimeout(uncover, 420);
    document.readyState === 'complete' ? ready() : addEventListener('load', ready, { once: true });
  }
  addEventListener('pageshow', e => { if (e.persisted) uncover(); });

  const samePage = path => path.replace(/index\.html$/, '') === location.pathname.replace(/index\.html$/, '');
  const internal = a => a && a.href && a.origin === location.origin && !a.target && !a.hasAttribute('download')
    && !(samePage(a.pathname) && a.hash);
  window.irA = href => {
    const url = new URL(href, location.href);
    if (url.origin !== location.origin) return void (location.href = url.href);
    try { sessionStorage.setItem(KEY, '1'); } catch {}
    cover();
    setTimeout(() => { location.href = url.href; }, reduced ? 0 : 380);
  };
  document.addEventListener('click', e => {
    const a = e.target.closest('a');
    if (!internal(a) || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    window.irA(a.href);
  });

  const fetched = new Set();
  function prefetch(a) {
    if (!internal(a)) return;
    const url = a.href.split('#')[0];
    if (fetched.has(url) || url === location.href.split('#')[0]) return;
    fetched.add(url);
    const link = Object.assign(document.createElement('link'), { rel: 'prefetch', href: url });
    document.head.append(link);
  }
  ['pointerover', 'focusin', 'touchstart'].forEach(type =>
    document.addEventListener(type, e => prefetch(e.target.closest?.('a')), { passive: true }));
  // En reposo, también se precargan las páginas del menú.
  const prefetchMenu = () => document.querySelectorAll('#mainNav a').forEach(prefetch);
  window.requestIdleCallback ? requestIdleCallback(prefetchMenu, { timeout: 2500 }) : setTimeout(prefetchMenu, 2500);
})();

// Barra: misma histéresis que MZ (se separa a 72px, vuelve bajo 24px).
(() => {
  const nav = document.getElementById('mainNav'), hero = document.querySelector('.hero');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let detached = scrollY > 72, frame = null;
  nav.classList.toggle('nav-detached', detached);
  function update() {
    frame = null;
    nav.classList.toggle('on-light', !hero || hero.getBoundingClientRect().bottom < nav.getBoundingClientRect().bottom);
    const next = detached ? scrollY > 24 : scrollY > 72;
    if (next === detached) return;
    detached = next;
    nav.classList.toggle('nav-detached', detached);
    nav.classList.toggle('nav-releasing', detached && !motion.matches);
  }
  addEventListener('scroll', () => { if (frame === null) frame = requestAnimationFrame(update); }, { passive: true });
  nav.addEventListener('animationend', e => { if (e.animationName === 'nav-release') nav.classList.remove('nav-releasing'); });
  update();
})();

// Menú en celulares: se arma con los mismos enlaces de la barra; los grupos se abren de a uno.
(() => {
  const nav = document.getElementById('mainNav'), toggle = nav.querySelector('.menu-toggle');
  if (!toggle) return;
  const menu = document.createElement('div');
  menu.className = 'mobile-menu';
  menu.id = 'mobileMenu';
  let i = 0;
  for (const item of nav.querySelectorAll('.nav-links > *')) {
    if (item.matches('details')) {
      const group = document.createElement('details');
      group.className = 'mm-group';
      group.name = 'mm';
      group.innerHTML = `<summary>${item.querySelector('summary').textContent}</summary><div class="mm-sub">${
        [...item.querySelectorAll('.nav-dropdown-panel a')].map(a => `<a href="${a.getAttribute('href')}">${a.textContent}</a>`).join('')}</div>`;
      group.style.setProperty('--i', i++);
      menu.append(group);
    } else {
      const link = Object.assign(document.createElement('a'), { className: 'mm-link', href: item.getAttribute('href'), textContent: item.textContent });
      link.style.setProperty('--i', i++);
      menu.append(link);
    }
  }
  const cta = nav.querySelector('.nav-cta');
  menu.insertAdjacentHTML('beforeend', `<a class="button dark mm-cta" href="${cta.getAttribute('href')}" style="--i:${i++}">${cta.textContent.trim()}</a>
    <p class="mm-foot" style="--i:${i}"><a href="mailto:info@parqueandinojuncal.cl">info@parqueandinojuncal.cl</a></p>`);
  nav.after(menu);

  function setOpen(open) {
    if (open) document.documentElement.style.setProperty('--bar-bottom', nav.getBoundingClientRect().bottom + 'px');
    menu.classList.toggle('is-open', open);
    nav.classList.toggle('menu-open', open);
    document.body.classList.toggle('menu-locked', open);
    toggle.setAttribute('aria-expanded', open);
    toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  }
  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', e => { if (e.target.closest('a')) setOpen(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape') setOpen(false); });
  document.addEventListener('click', e => { if (!menu.contains(e.target) && !nav.contains(e.target)) setOpen(false); });
  matchMedia('(min-width: 901px)').addEventListener('change', e => { if (e.matches) setOpen(false); });
})();

// Menús: se abren al pasar el mouse y nunca hay dos abiertos a la vez. El teclado y el toque siguen usando clic.
(() => {
  const menus = [...document.querySelectorAll('.nav-dropdown')];
  const hover = matchMedia('(hover: hover) and (pointer: fine)');
  let closing = null;
  const closeOthers = keep => menus.forEach(m => { if (m !== keep) m.open = false; });
  menus.forEach(menu => {
    menu.addEventListener('toggle', () => { if (menu.open) closeOthers(menu); });
    menu.addEventListener('pointerenter', () => {
      if (!hover.matches) return;
      clearTimeout(closing);
      menu.open = true;
    });
    menu.addEventListener('pointerleave', () => {
      if (!hover.matches) return;
      closing = setTimeout(() => { menu.open = false; }, 160);
    });
    // Con mouse, el clic no cierra un menú que ya abrió el hover (detail 0 = Enter o Espacio).
    menu.querySelector('summary').addEventListener('click', e => { if (hover.matches && e.detail > 0) e.preventDefault(); });
  });
  addEventListener('keydown', e => { if (e.key === 'Escape') closeOthers(null); });
  addEventListener('click', e => { if (!e.target.closest('.nav-dropdown')) closeOthers(null); });
})();

// Botón magnético: dentro de un radio alrededor del botón, este se desplaza levemente hacia el cursor y el texto un poco más.
// Topes bajos (6 px el botón, 2 px extra el texto) para que siga siendo fácil de apretar.
(() => {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const reach = 20, pull = .12, labelPull = .05, maxPull = 6, maxLabel = 2;
  const clamp = (v, max) => Math.max(-max, Math.min(max, v));
  for (const el of document.querySelectorAll('[data-magnetic]')) {
    const label = el.querySelector('.magnetic-label');
    let active = false, offset = [0, 0];
    addEventListener('pointermove', e => {
      // Posición de reposo: el rectángulo actual menos el desplazamiento aplicado.
      const b = el.getBoundingClientRect();
      const r = { left: b.left - offset[0], right: b.right - offset[0], top: b.top - offset[1], bottom: b.bottom - offset[1] };
      const inside = e.clientX > r.left - reach && e.clientX < r.right + reach && e.clientY > r.top - reach && e.clientY < r.bottom + reach;
      if (!inside) {
        if (active) { active = false; offset = [0, 0]; el.classList.remove('is-pulled'); el.style.transform = label.style.transform = ''; }
        return;
      }
      active = true;
      el.classList.add('is-pulled');
      const dx = e.clientX - (r.left + r.right) / 2, dy = e.clientY - (r.top + r.bottom) / 2;
      offset = [clamp(dx * pull, maxPull), clamp(dy * pull, maxPull)];
      el.style.transform = `translate(${offset[0]}px, ${offset[1]}px)`;
      label.style.transform = `translate(${clamp(dx * labelPull, maxLabel)}px, ${clamp(dy * labelPull, maxLabel)}px)`;
    }, { passive: true });
  }
})();

const clp = n => '$' + Math.round(n).toLocaleString('es-CL');

// Cifras que cuentan desde cero (data-count, con data-prefix / data-suffix opcionales).
function countUp(el) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const target = Number(el.dataset.count), prefix = el.dataset.prefix || '', suffix = el.dataset.suffix || '';
  const start = performance.now(), duration = 1600;
  (function step(now) {
    const t = Math.min(1, (now - start) / duration), eased = 1 - (1 - t) ** 3;
    el.textContent = prefix + Math.round(target * eased).toLocaleString('es-CL') + suffix;
    if (t < 1) requestAnimationFrame(step);
  })(start);
}

// Aparición al hacer scroll: una sola vez por elemento.
(() => {
  const seen = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('is-in');
    entry.target.querySelectorAll('[data-count]').forEach(countUp);
    seen.unobserve(entry.target);
  }), { threshold: .2, rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('[data-reveal]').forEach(el => seen.observe(el));
})();

// Conservación: el botón abre y cierra las cifras; cuentan cada vez que se abren.
(() => {
  const button = document.querySelector('.glass-btn[aria-controls="figures"]'), panel = document.getElementById('figures');
  if (!button) return;
  button.addEventListener('click', () => {
    const open = button.getAttribute('aria-expanded') !== 'true';
    button.setAttribute('aria-expanded', open);
    panel.hidden = !open;
    if (open) panel.querySelectorAll('[data-count]').forEach(countUp);
  });
})();

// Noticias: carrusel circular. La actual al centro y dos a cada lado, más chicas y hacia atrás.
// Clic en una lateral la trae al centro; clic en la del centro abre la noticia. Avanza solo mientras se ve.
// Los datos vienen de assets/noticias-data.js (noticias reales y prensa del sitio original).
(() => {
  const track = document.getElementById('newsStack');
  if (!track || !window.NOTICIAS) return;
  const items = window.NOTICIAS;
  const info = document.getElementById('newsCurrent'), count = document.getElementById('newsCount');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let current = 0, visible = false, hovering = false, timer = null;

  const cards = items.map((n, i) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'news-card';
    card.style.backgroundImage = `url('${n.foto}')`;
    card.style.backgroundPosition = n.pos || 'center';
    card.innerHTML = `<span>${n.fecha}</span>`;
    card.addEventListener('click', () => (i === current ? window.irA(n.href) : go(i)));
    track.append(card);
    return card;
  });

  function layout() {
    const total = items.length;
    cards.forEach((card, i) => {
      // Distancia circular al centro: -4..3 con 8 noticias.
      const k = ((i - current + total + Math.floor(total / 2)) % total) - Math.floor(total / 2);
      const d = Math.abs(k), shown = d <= 2;
      card.style.transform = `translate(-50%, -50%) translateX(${k * 58}%) scale(${1 - d * .17}) rotateY(${-Math.sign(k) * Math.min(d, 2) * 9}deg)`;
      card.style.zIndex = 10 - d;
      card.style.opacity = shown ? 1 : 0;
      card.style.filter = `brightness(${1 - Math.min(d, 2) * .2}) saturate(${d ? .85 : 1})`;
      card.style.pointerEvents = shown ? 'auto' : 'none';
      card.tabIndex = shown ? 0 : -1;
      card.setAttribute('aria-label', i === current ? `Abrir: ${items[i].titulo}` : `Ver noticia: ${items[i].titulo}`);
      card.classList.toggle('is-current', i === current);
    });
    const n = items[current];
    info.innerHTML = `<time>${n.fecha}</time><h3>${n.titulo}</h3><p>${n.resumen}</p><a class="text-link" href="${n.href}">Leer más →</a>`;
    info.classList.remove('swap'); void info.offsetWidth; info.classList.add('swap');
    count.textContent = `${String(current + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
  }
  function go(i) {
    current = (i + items.length) % items.length;
    layout();
    schedule();
  }
  function schedule() {
    clearTimeout(timer);
    if (visible && !hovering && !reduced) timer = setTimeout(() => go(current + 1), 4800);
  }

  document.getElementById('newsNext').addEventListener('click', () => go(current + 1));
  document.getElementById('newsPrev').addEventListener('click', () => go(current - 1));
  const carousel = track.closest('.news-carousel');
  carousel.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { hovering = true; schedule(); } });
  carousel.addEventListener('pointerleave', () => { hovering = false; schedule(); });
  carousel.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') go(current + 1);
    if (e.key === 'ArrowLeft') go(current - 1);
  });
  // Deslizar con el dedo en pantallas táctiles.
  let startX = null;
  track.addEventListener('touchstart', e => { startX = e.touches[0].clientX; }, { passive: true });
  track.addEventListener('touchend', e => {
    if (startX === null) return;
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 40) go(current + (dx < 0 ? 1 : -1));
    startX = null;
  });
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule(); }, { threshold: .35 }).observe(track);
  layout();
})();

// Parallax suave de la foto de conservación (solo mientras la sección está en pantalla).
(() => {
  const section = document.querySelector('.conservation'), photo = section?.querySelector('.conservation-photo');
  if (!photo || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let frame = null;
  function update() {
    frame = null;
    const r = section.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    const progress = (innerHeight - r.top) / (innerHeight + r.height) - .5;
    photo.style.transform = `translateY(${progress * -14}%)`;
  }
  addEventListener('scroll', () => { if (frame === null) frame = requestAnimationFrame(update); }, { passive: true });
  update();
})();

// Actividades: el panel bajo el mouse (o con foco) se expande. Si nadie interactúa, avanzan solas cada 6 s mientras se ven.
(() => {
  const gallery = document.querySelector('.act-gallery');
  if (!gallery) return;
  const panels = [...gallery.querySelectorAll('.act')];
  const cycle = 6000, auto = !matchMedia('(prefers-reduced-motion: reduce)').matches && matchMedia('(min-width: 901px)').matches;
  let current = 0, timer = null, visible = false, paused = false;
  gallery.style.setProperty('--cycle', cycle + 'ms');
  function open(i) {
    current = i;
    panels.forEach((p, k) => {
      p.classList.toggle('is-open', k === i);
      const bar = p.querySelector('.act-progress');
      bar.classList.remove('run'); void bar.offsetWidth;
      if (k === i && auto && visible && !paused) bar.classList.add('run');
    });
  }
  function schedule() {
    clearTimeout(timer);
    if (!auto || !visible || paused) return;
    timer = setTimeout(() => { open((current + 1) % panels.length); schedule(); }, cycle);
  }
  panels.forEach((panel, i) => {
    panel.addEventListener('pointerenter', () => { if (matchMedia('(hover: hover)').matches) open(i); });
    panel.addEventListener('focus', () => open(i));
    panel.addEventListener('click', () => open(i));
  });
  gallery.addEventListener('pointerenter', () => { paused = true; schedule(); open(current); });
  gallery.addEventListener('pointerleave', () => { paused = false; open(current); schedule(); });
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; open(current); schedule(); }, { threshold: .4 }).observe(gallery);
})();

// Logo: cada 12–17 s el pájaro despega cuadro a cuadro, sale de la pantalla, vuelve y se posa.
(() => {
  const brand = document.querySelector('.brand');
  const bird = AveJuncal.logo(document.getElementById('navLogo'));
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let flying = false, timer = null;
  async function fly() {
    if (flying || document.hidden) return schedule();
    flying = true;
    await bird.play();
    flying = false;
    schedule();
  }
  function schedule(delay = 12000 + Math.random() * 5000) { clearTimeout(timer); timer = setTimeout(fly, delay); }
  brand.addEventListener('mouseenter', () => { if (!flying) { clearTimeout(timer); fly(); } });
  schedule(3000);
})();

// Hero: ritmo de MZ (6,5 s fija + 1,8 s de fundido, zoom 33 s), con pausa y leyenda. Las páginas interiores tienen una sola foto.
(() => {
  const hero = document.querySelector('.hero');
  const photos = hero ? [...hero.querySelectorAll('.hero-photo')] : [];
  if (photos.length < 2) return;
  const controls = hero.querySelector('.hero-controls'), dots = hero.querySelector('.hero-dots'), caption = document.getElementById('caption');
  const toggle = hero.querySelector('.hero-motion-toggle');
  const hold = 6500, fade = 1800;
  controls.style.setProperty('--slide', hold + fade + 'ms');
  // Un segmento por foto: el activo se llena mientras dura; al hacer clic se muestra esa foto y queda fija.
  photos.forEach((photo, i) => {
    const b = Object.assign(document.createElement('button'), { type: 'button' });
    b.setAttribute('aria-label', `Ver foto ${i + 1}: ${photo.dataset.caption}`);
    b.addEventListener('click', () => {
      if (i !== index) show(i);
      setPaused(true);
    });
    dots.append(b);
  });
  let index = 0, paused = false, timer = null;
  const zooms = photos.map(p => p.animate([{ transform: 'scale(1.005)' }, { transform: 'scale(1.025)' }],
    { duration: 33000, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' }));
  function mark() {
    [...dots.children].forEach((d, i) => {
      d.classList.remove('on');
      d.setAttribute('aria-current', i === index);
    });
    void dots.offsetWidth; // reinicia la barra de progreso del segmento activo
    dots.children[index].classList.add('on');
  }
  function show(next) {
    photos[index].animate([{ opacity: 1 }, { opacity: 0 }], { duration: fade, easing: 'ease-in-out', fill: 'forwards' });
    photos[next].animate([{ opacity: 0 }, { opacity: 1 }], { duration: fade, easing: 'ease-in-out', fill: 'forwards' });
    index = next;
    caption.textContent = photos[index].dataset.caption;
    mark();
  }
  function schedule() { clearTimeout(timer); if (!paused) timer = setTimeout(() => { show((index + 1) % photos.length); schedule(); }, hold + fade); }
  function setPaused(value) {
    paused = value;
    controls.classList.toggle('is-paused', paused);
    toggle.setAttribute('aria-pressed', paused);
    toggle.setAttribute('aria-label', paused ? 'Reanudar fotos' : 'Pausar fotos');
    zooms.forEach(a => paused ? a.pause() : a.play());
    if (!paused) mark();
    schedule();
  }
  mark();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { zooms.forEach(a => a.cancel()); setPaused(true); return; }
  toggle.addEventListener('click', () => setPaused(!paused));
  schedule();
})();

// El hero se reacomoda cuando aparece la tarjeta de estado (la misma señal de su animación de entrada).
(() => {
  const hero = document.querySelector('.hero:not(.hero--page)'), card = document.querySelector('.status-card');
  if (!hero || !card) return;
  const settle = () => card.classList.contains('is-in') && (hero.classList.add('is-settled'), watch.disconnect());
  const watch = new MutationObserver(settle);
  watch.observe(card, { attributes: true, attributeFilter: ['class'] });
  settle();
})();

// Mapa del parque: apertura progresiva y ampliación sin cargar la imagen grande en la portada.
(() => {
  const section = document.querySelector('.park-map');
  const dialog = section?.querySelector('.park-map-dialog');
  if (typeof dialog?.showModal !== 'function') return;
  const viewport = dialog.querySelector('.park-map-scroll');
  const image = viewport.querySelector('img');
  const controls = [...dialog.querySelectorAll('[data-map-zoom]')];
  const proportions = Number(image.getAttribute('width')) / Number(image.getAttribute('height'));
  const levels = [1, 1.6, 2.2, 3];
  let level = 0;
  let opener;

  function resizeMap() {
    viewport.classList.toggle('is-zoomed', level > 0);
    const fitWidth = Math.min(viewport.clientWidth, viewport.clientHeight * proportions, 768);
    image.style.setProperty('--map-width', fitWidth * levels[level] + 'px');
    controls[0].setAttribute('aria-disabled', String(level === 0));
    controls[1].setAttribute('aria-disabled', String(level === levels.length - 1));
  }

  for (const link of section.querySelectorAll('[data-map-open]')) {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = link;
      if (!image.hasAttribute('src')) image.src = link.href;
      level = 0;
      dialog.showModal();
      resizeMap();
      viewport.scrollTo(0, 0);
    });
  }

  for (const button of controls) {
    button.addEventListener('click', () => {
      if (button.getAttribute('aria-disabled') === 'true') return;
      const oldWidth = image.offsetWidth;
      const oldHeight = image.offsetHeight;
      const centerX = viewport.scrollLeft + Math.min(oldWidth, viewport.clientWidth) / 2;
      const centerY = viewport.scrollTop + Math.min(oldHeight, viewport.clientHeight) / 2;
      level += Number(button.dataset.mapZoom);
      resizeMap();
      viewport.scrollTo(
        centerX * image.offsetWidth / oldWidth - viewport.clientWidth / 2,
        centerY * image.offsetHeight / oldHeight - viewport.clientHeight / 2
      );
    });
  }
  addEventListener('resize', () => { if (dialog.open) resizeMap(); });
  dialog.addEventListener('close', () => opener?.focus({ preventScroll: true }));
})();
