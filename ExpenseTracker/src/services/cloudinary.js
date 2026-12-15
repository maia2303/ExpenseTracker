/** sube las fotos de los comprobantes a Cloudinary y devuelve la direccion web segura de la imagen. tambien construye direcciones para mostrar
 * versiones en miniatura. nevcesita el nombre de la cuenta y el preset de carga configurados en el archivo .env
 */
// Error propio con un "code" para poder mostrar un mensaje claro según la causa
export class UploadError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'UploadError';
    this.code = code;
  }
}

function postMultipartFormData(endpoint, formData) {
  // XMLHttpRequest porque fetch en Expo no soporta { uri, type, name } en FormData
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
      resolve({ ok: xhr.status >= 200 && xhr.status < 300, status: xhr.status, data });
    };

    xhr.onerror = () => reject(new UploadError('network', 'Error de red.'));
    xhr.ontimeout = () => reject(new UploadError('timeout', 'Tiempo de espera agotado.'));
    xhr.onabort = () => reject(new UploadError('aborted', 'Subida cancelada.'));

    xhr.send(formData);
  });
}

export async function uploadReceipt(uri) {
  const cloudName = process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME?.trim();
  const uploadPreset = process.env.EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET?.trim();

  if (!cloudName || !uploadPreset) {
    throw new UploadError('config_missing', 'Faltan las variables de Cloudinary en el .env.');
  }

  if (typeof uri !== 'string' || !uri.trim()) {
    throw new UploadError('invalid_file', 'La imagen del comprobante no es válida.');
  }

  const formData = new FormData();
  formData.append('file', { uri, type: 'image/jpeg', name: 'receipt.jpg' });
  formData.append('upload_preset', uploadPreset);

  const endpoint = `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`;
  const { ok, status, data } = await postMultipartFormData(endpoint, formData);

  if (!ok) {
    const detail = data?.error?.message || 'Error desconocido';
    if (status === 413) throw new UploadError('too_large', detail);
    if (status >= 500) throw new UploadError('server', detail);
    // 400/401/403/404: cloud name o preset incorrectos, o formato no permitido
    throw new UploadError('config_invalid', detail);
  }

  if (!data?.secure_url) {
    throw new UploadError('server', 'Cloudinary no devolvió secure_url.');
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
// Mensajes para mostrar al usuario según el código de UploadError
export const UPLOAD_ERROR_MESSAGES = {
  network: 'No hay conexión a internet.',
  timeout: 'La subida tardó demasiado. Probá de nuevo con mejor señal.',
  config_missing: 'Falta configurar Cloudinary en el archivo .env.',
  config_invalid:
    'La configuración de Cloudinary es incorrecta (revisá el cloud name y el preset).',
  too_large: 'La imagen es demasiado grande.',
  invalid_file: 'La imagen seleccionada no es válida.',
  server: 'Cloudinary tuvo un problema. Intentá más tarde.',
};

// Errores donde tiene sentido ofrecer "Reintentar"
export const RETRYABLE_UPLOAD_ERRORS = ['network', 'timeout', 'server'];