import { useState } from 'react';
import { Alert, Linking } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

const MAX_RECEIPT_WIDTH = 1200;
const RECEIPT_COMPRESS_QUALITY = 0.6;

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
