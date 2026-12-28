// Carga un GET de la API mostrando primero la copia guardada (rápido y sin señal).
export function useDatos(ruta, { inmediato = true } = {}) {
  const { $api } = useNuxtApp();
  const datos = ref(null);
  const cargando = ref(false);
  const error = ref(null);
  const desdeCache = ref(false);
  const guardadoEn = ref(null);

  let ultimaCarga = 0;
  async function recargar() {
    const r = toValue(ruta);
    if (!r) return;
    if (!datos.value) {
      const c = $api.enCache(r);
      // Se pinta la copia guardada al instante; el aviso de "datos guardados" solo
      // aparece si la carga falla (lo decide $api.get)
      if (c) datos.value = c.datos;
    }
    cargando.value = true;
    error.value = null;
    ultimaCarga = Date.now();
    try {
      const res = await $api.get(r);
      datos.value = res.datos;
      desdeCache.value = res.desdeCache;
      guardadoEn.value = res.guardadoEn;
    } catch (e) {
      error.value = e;
    } finally {
      cargando.value = false;
    }
  }

  if (inmediato) {
    if (isRef(ruta) || typeof ruta === 'function') {
      watch(() => toValue(ruta), () => {
        datos.value = null;
        recargar();
      }, { immediate: true });
    } else {
      onMounted(recargar);
    }
  }
  if (inmediato) {
    // Al volver a la app (estuvo en segundo plano más de un minuto) o al cambiar el día: datos frescos
    const hoy = useHoy();
    const { envios } = useCola();
    watch([hoy, envios], () => recargar());
    const alVolver = () => {
      if (document.visibilityState === 'visible' && Date.now() - ultimaCarga > 60_000) recargar();
    };
    onMounted(() => document.addEventListener('visibilitychange', alVolver));
    onBeforeUnmount(() => document.removeEventListener('visibilitychange', alVolver));
  }
  return { datos, cargando, error, desdeCache, guardadoEn, recargar };
}
