/** administra la seleccion y preparacion de la foto del comprobante de un gasto. permite fotografiar el comprobante con la camra. 
 * permite elegir una imagen de la galeria. solicita el permiso de la camara. redimensiona la imagen a un ancho maximo de 1200 pixeles. comprime la foto para reducir su tamaño. 
 * convierte la imagen a formato JPEG. guarda temporalmente la URL de la imagen optimizada. permite quitar la imagen seleccionada. muestra alerta si no hay permiso o si ucurre algun error.
 * Prepara el comprobante antes de enviarla o guardarla junto al gasto. Selector de comprobante. 
 */

import { useState } from 'react';
import { Alert, Linking } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

const MAX_RECEIPT_WIDTH = 1200;
const RECEIPT_COMPRESS_QUALITY = 0.6;

async function getFileSizeBytes(uri, knownSize) {
  if (typeof knownSize === 'number' && knownSize > 0) {
    return knownSize;
  }

  try {
    const response = await fetch(uri);
    const blob = await response.blob();
    if (typeof blob?.size === 'number' && blob.size > 0) {
      return blob.size;
    }
  } catch {
    // Fallback a XMLHttpRequest para URIs locales file:// si expo/fetch falla
  }

  try {
    const blob = await new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('GET', uri);
      xhr.responseType = 'blob';
      xhr.onload = () => resolve(xhr.response);
      xhr.onerror = () => reject(new Error('No se pudo leer el blob local.'));
      xhr.send();
    });

    if (typeof blob?.size === 'number' && blob.size > 0) {
      return blob.size;
    }
  } catch {
    return null;
  }

  return null;
}

async function logOptimizationStats(originalAsset, optimizedAsset) {
  try {
    const originalBytes = await getFileSizeBytes(
      originalAsset.uri,
      originalAsset.fileSize
    );
    const optimizedBytes = await getFileSizeBytes(optimizedAsset.uri);

    const originalKB =
      originalBytes !== null ? `${(originalBytes / 1024).toFixed(1)} KB` : 'N/D';
    const optimizedKB =
      optimizedBytes !== null ? `${(optimizedBytes / 1024).toFixed(1)} KB` : 'N/D';

    const originalDims =
      originalAsset.width && originalAsset.height
        ? `${originalAsset.width}x${originalAsset.height}`
        : '?x?';
    const optimizedDims =
      optimizedAsset.width && optimizedAsset.height
        ? `${optimizedAsset.width}x${optimizedAsset.height}`
        : '?x?';

    const reduction =
      originalBytes !== null && optimizedBytes !== null && originalBytes > 0
        ? `${(((originalBytes - optimizedBytes) / originalBytes) * 100).toFixed(1)}%`
        : 'N/D';

    console.log(
      `[Optimización comprobante] Original: ${originalKB} (${originalDims}) -> Optimizada: ${optimizedKB} (${optimizedDims}) | Reducción: ${reduction}`
    );
  } catch (error) {
    console.log('[Optimización comprobante] No se pudo medir el peso:', error?.message || error);
  }
}

async function optimizeReceiptImage(asset) {
  const context = ImageManipulator.manipulate(asset.uri);
  if (typeof asset.width === 'number' && asset.width > MAX_RECEIPT_WIDTH) {
    context.resize({ width: MAX_RECEIPT_WIDTH });
  }
  const renderedImage = await context.renderAsync();
  return renderedImage.saveAsync({
    compress: RECEIPT_COMPRESS_QUALITY,
    format: SaveFormat.JPEG,
  });
}

/**
 * Encapsula la captura desde cámara, selección de galería, permisos just-in-time
 * y optimización local del comprobante antes de subirlo.
 */
export function useReceiptPicker({
  cameraEnabled = true,
  onOpenAppSettings,
} = {}) {
  const [receiptUri, setReceiptUri] = useState(null);
  const [isProcessingPhoto, setIsProcessingPhoto] = useState(false);

  const processSelectedAsset = async (result) => {
    if (result?.canceled || !result?.assets?.length) {
      return;
    }

    const selectedAsset = result.assets[0];
    if (!selectedAsset?.uri) {
      return;
    }

    setIsProcessingPhoto(true);
    try {
      const optimized = await optimizeReceiptImage(selectedAsset);
      await logOptimizationStats(selectedAsset, optimized);
      setReceiptUri(optimized.uri);
    } catch (error) {
      console.error('Error al optimizar la imagen del comprobante:', error);
      Alert.alert(
        'Error al procesar imagen',
        'No se pudo optimizar la imagen seleccionada. Podés intentar nuevamente o guardar el gasto sin comprobante.'
      );
    } finally {
      setIsProcessingPhoto(false);
    }
  };

  const pickFromGallery = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 1,
      });
      await processSelectedAsset(result);
    } catch (error) {
      console.error('Error al abrir la galería:', error);
      Alert.alert(
        'No se pudo abrir la galería',
        'Ocurrió un problema al acceder a tus fotos. Podés continuar guardando el gasto sin comprobante.'
      );
    }
  };

  const openCamera = async () => {
    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        quality: 1,
      });
      await processSelectedAsset(result);
    } catch (error) {
      console.error('Error al abrir la cámara:', error);
      Alert.alert(
        'No se pudo abrir la cámara',
        'Podés elegir una imagen desde tu galería o guardar el gasto sin comprobante.',
        [
          { text: 'Elegir de la galería', onPress: pickFromGallery },
          { text: 'Cerrar', style: 'cancel' },
        ]
      );
    }
  };

  const showDeniedPermissionAlert = (canAskAgain) => {
    const actions = [
      {
        text: 'Elegir de la galería',
        onPress: pickFromGallery,
      },
    ];

    if (canAskAgain === false) {
      actions.push({
        text: 'Abrir ajustes',
        onPress: () => {
          Linking.openSettings().catch((err) => {
            console.error('No se pudieron abrir los ajustes del sistema:', err);
          });
        },
      });
    }

    actions.push({
      text: 'Continuar sin foto',
      style: 'cancel',
    });

    Alert.alert(
      'Permiso de cámara denegado',
      canAskAgain === false
        ? 'El acceso a la cámara está deshabilitado en los ajustes del teléfono. Podés habilitarlo desde Ajustes, elegir una foto de la galería o guardar el gasto sin comprobante.'
        : 'Sin acceso a la cámara no podemos sacar la foto ahora. Podés elegir una imagen de la galería o guardar el gasto sin comprobante.',
      actions
    );
  };

  const pickFromCamera = async () => {
    if (!cameraEnabled) {
      const actions = [
        {
          text: 'Elegir de la galería',
          onPress: pickFromGallery,
        },
      ];

      if (typeof onOpenAppSettings === 'function') {
        actions.push({
          text: 'Ir a Configuración',
          onPress: onOpenAppSettings,
        });
      }

      actions.push({
        text: 'Continuar sin foto',
        style: 'cancel',
      });

      Alert.alert(
        'Acceso a la cámara deshabilitado',
        'El permiso de cámara fue revocado desde la configuración de la aplicación. Podés habilitarlo nuevamente en Configuración, elegir una foto de la galería o guardar el gasto sin comprobante.',
        actions
      );
      return;
    }

    try {
      const currentPermission = await ImagePicker.getCameraPermissionsAsync();
      if (currentPermission.granted) {
        await openCamera();
        return;
      }

      if (currentPermission.canAskAgain === false) {
        showDeniedPermissionAlert(false);
        return;
      }

      Alert.alert(
        'Uso de la cámara',
        'Necesitamos permiso para acceder a la cámara y fotografiar el comprobante o ticket de tu gasto.',
        [
          { text: 'Ahora no', style: 'cancel' },
          {
            text: 'Continuar',
            onPress: async () => {
              try {
                const permission = await ImagePicker.requestCameraPermissionsAsync();
                if (permission.status !== 'granted') {
                  showDeniedPermissionAlert(permission.canAskAgain);
                  return;
                }
                await openCamera();
              } catch (error) {
                console.error('Error al solicitar permiso de cámara:', error);
                Alert.alert(
                  'Error de permisos',
                  'No se pudo verificar el permiso de cámara. Podés usar la galería o guardar sin foto.'
                );
              }
            },
          },
        ]
      );
    } catch (error) {
      console.error('Error al verificar permiso de cámara:', error);
      Alert.alert(
        'Error de cámara',
        'No se pudo consultar el permiso de cámara. Podés elegir una foto de la galería o guardar sin comprobante.'
      );
    }
  };

  const clearReceipt = () => {
    setReceiptUri(null);
  };

  return {
    receiptUri,
    isProcessingPhoto,
    pickFromCamera,
    pickFromGallery,
    clearReceipt,
  };
}
