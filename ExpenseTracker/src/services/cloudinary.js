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
  const response = await fetch(endpoint, {
    method: 'POST',
    body: formData,
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const detail = data?.error?.message || response.statusText || 'Error desconocido';
    throw new Error(`Error al subir el comprobante a Cloudinary (${response.status}): ${detail}`);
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
