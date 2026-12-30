// Teclado del celular: mide cuánto tapa la pantalla (visualViewport) y lo deja en CSS:
//   --teclado   alto que tapa el teclado (0 si está cerrado)
//   --vv-alto   alto visible de la pantalla
// y la clase `teclado-abierto` en <html>. Así las hojas que suben desde abajo quedan encima del teclado,
// la barra de abajo se esconde mientras se escribe y la casilla donde se escribe se mueve a la vista.
export default defineNuxtPlugin(() => {
  const vv = window.visualViewport;
  const raiz = document.documentElement;
  const esCampo = (el) => el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable) && el.type !== 'checkbox' && el.type !== 'radio';

  // Alto de la pantalla sin teclado (en Android con `interactive-widget=resizes-content` la ventana entera se achica)
  let altoLibre = window.innerHeight;
  window.addEventListener('orientationchange', () => setTimeout(() => (altoLibre = window.innerHeight), 400));

  function medir() {
    if (!vv) return;
    if (!esCampo(document.activeElement)) altoLibre = Math.max(window.innerHeight, vv.height);
    // iPhone: la ventana no cambia y el teclado tapa la parte de abajo -> se sube la hoja ese alto
    const tapa = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
    raiz.style.setProperty('--teclado', `${tapa}px`);
    raiz.style.setProperty('--vv-alto', `${Math.round(vv.height)}px`);
    // Teclado abierto: se escribe en una casilla y se perdieron más de 150 px de alto
    raiz.classList.toggle('teclado-abierto', esCampo(document.activeElement) && altoLibre - vv.height > 150);
  }

  // La casilla enfocada al centro de lo que se ve, cuando el teclado ya terminó de subir
  function aLaVista(el) {
    if (!esCampo(el)) return;
    setTimeout(() => {
      if (document.activeElement === el) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }, 350);
  }

  vv?.addEventListener('resize', () => {
    medir();
    aLaVista(document.activeElement);
  });
  vv?.addEventListener('scroll', medir);
  document.addEventListener('focusin', (e) => aLaVista(e.target));
  document.addEventListener('focusout', () => setTimeout(medir, 100));
  medir();
});
