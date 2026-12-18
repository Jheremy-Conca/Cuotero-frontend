// Avisos cortos (toasts) en la parte de abajo
export function useAviso() {
  const avisos = useState('avisos', () => []);
  function mostrar(texto, tipo = 'ok', ms = 3500) {
    const id = Math.random().toString(36).slice(2);
    avisos.value = [...avisos.value, { id, texto, tipo }];
    setTimeout(() => (avisos.value = avisos.value.filter((a) => a.id !== id)), ms);
  }
  return { avisos, ok: (t) => mostrar(t, 'ok'), error: (t) => mostrar(t, 'error', 6000), info: (t) => mostrar(t, 'info') };
}
