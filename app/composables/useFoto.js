// Foto de la tarjeta: se achica en el celular (menos datos) y se sube al bucket
// privado con una URL firmada que entrega la API.
export function useFoto() {
  const { $api, $supabase } = useNuxtApp();

  async function comprimir(archivo, maxLado = 1600, calidad = 0.82) {
    const bitmap = await createImageBitmap(archivo);
    const escala = Math.min(1, maxLado / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * escala);
    canvas.height = Math.round(bitmap.height * escala);
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close?.();
    return await new Promise((ok, mal) => canvas.toBlob((b) => (b ? ok(b) : mal(new Error('No se pudo procesar la foto'))), 'image/jpeg', calidad));
  }

  // -> ruta guardable en la venta ("tarjetas/<uuid>.jpg")
  async function subir(archivo) {
    const blob = await comprimir(archivo);
    const { datos } = await $api.enviar('POST', '/fotos/url-subida', { tipo: 'image/jpeg' });
    const { error } = await $supabase.storage.from(datos.bucket).uploadToSignedUrl(datos.objeto, datos.token, blob, { contentType: 'image/jpeg' });
    if (error) throw new Error('No se pudo subir la foto. Revisa tu señal e intenta de nuevo.');
    return datos.ruta;
  }

  return { comprimir, subir };
}
