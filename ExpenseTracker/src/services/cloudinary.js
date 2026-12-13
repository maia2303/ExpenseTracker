/** sube las fotos de los comprobantes a Cloudinary y devuelve la direccion web segura de la imagen. tambien construye direcciones para mostrar
 * versiones en miniatura. nevcesita el nombre de la cuenta y el preset de carga configurados en el archivo .env
 */

function postMultipartFormData(endpoint, formData) {
  // En Expo SDK 58 global.fetch usa expo/fetch, que no soporta { uri, type, name } en FormData;
  // XMLHttpRequest delega en RCTNetworking y procesa archivos locales nativamente.
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', endpoint);
    xhr.timeout = 30000;

    xhr.onload = () => {
      let data = null;
      try {
        data = xhr.responseText ? JSON.parse(xhr.responseText) : null;
      } catch {
        data = null;
      }

      resolve({
        ok: xhr.status >= 200 && xhr.status < 300,
        status: xhr.status,
        data,
      });
    };

    xhr.onerror = () => {
      reject(new Error('Error de red al subir el comprobante a Cloudinary.'));
    };

    xhr.ontimeout = () => {
      reject(new Error('Se agotó el tiempo de espera al subir el comprobante.'));
    };

    xhr.onabort = () => {
      reject(new Error('La subida del comprobante fue cancelada.'));
    };

    xhr.send(formData);
  });
}

export async function uploadReceipt(uri) {
  const cloudName = process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME?.trim();
  const uploadPreset = process.env.EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET?.trim();

  if (!cloudName || !uploadPreset) {
    throw new Error(
      'Faltan configurar EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME o EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET en el archivo .env.'
    );
  }

  if (typeof uri !== 'string' || !uri.trim()) {
    throw new Error('La URI de la imagen del comprobante no es válida.');
  }

  const formData = new FormData();
  formData.append('file', {
    uri,
    type: 'image/jpeg',
    name: 'receipt.jpg',
  });
  formData.append('upload_preset', uploadPreset);

  const endpoint = `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`;
  const { ok, status, data } = await postMultipartFormData(endpoint, formData);

  if (!ok) {
    const detail = data?.error?.message || 'Error desconocido';
    throw new Error(`Error al subir el comprobante a Cloudinary (${status}): ${detail}`);
  }

  if (!data?.secure_url) {
    throw new Error('Cloudinary respondió correctamente pero no devolvió secure_url.');
  }

  return data.secure_url;
}

export function getReceiptThumbnail(url, width = 200) {
  if (typeof url !== 'string' || !url.includes('/upload/')) {
    return url;
  }

  const safeWidth = Number(width) > 0 ? Math.round(Number(width)) : 200;
  return url.replace('/upload/', `/upload/w_${safeWidth},q_auto/`);
}
