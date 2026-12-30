// Registrar pago / seguimiento con reintento y cola sin señal.
export function useRegistrar() {
  const { $api } = useNuxtApp();
  const aviso = useAviso();
  const cola = useCola();

  // Devuelve los datos de la API, { encolado: true } o null si hubo error (ya avisado)
  // aviso: false = la pantalla muestra su propia confirmación (no se ve el aviso de "sin señal")
  async function enviar(metodo, ruta, body, { descripcion, encolar = true, exito, aviso: avisar = true } = {}) {
    try {
      const r = await $api.enviar(metodo, ruta, body, { encolar, descripcion });
      if (r.encolado) {
        cola.refrescar();
        if (avisar) aviso.info('Sin señal: quedó guardado y se enviará solo al volver la conexión.');
        return { encolado: true };
      }
      if (exito) aviso.ok(exito);
      return r.datos;
    } catch (e) {
      aviso.error(e.message);
      return null;
    }
  }
  return { enviar };
}
