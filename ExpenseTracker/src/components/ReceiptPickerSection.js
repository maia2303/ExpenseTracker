/** muestra botones para fototografiar o elegir un comprobante; si ya hay uno, muestra una vista previa y opciones para cambiarla o quitarla. seccionSeleccion */

import React, { useMemo } from 'react';
import { useTheme } from '../hooks/useTheme';
import {
  ActivityIndicator,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

/**
 * Sección del formulario para adjuntar, previsualizar, cambiar o quitar un comprobante.
 */
export default function ReceiptPickerSection({
  receiptUri,
  isProcessingPhoto,
  disabled = false,
  onPickCamera,
  onPickGallery,
  onRemove,
}) {

   const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);

  if (isProcessingPhoto) {
    return (
      <View style={styles.loadingBox}>
        <ActivityIndicator size="small" color="#2980B9" />
        <Text style={styles.loadingText}>Optimizando comprobante...</Text>
      </View>
    );
  }

  if (receiptUri) {
    return (
      <View style={styles.previewCard}>
        <Image
          source={{ uri: receiptUri }}
          style={styles.previewImage}
          resizeMode="cover"
        />
        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={[styles.secondaryButton, disabled && styles.buttonDisabled]}
            onPress={onPickCamera}
            disabled={disabled}
            activeOpacity={0.75}
          >
            <Text style={styles.secondaryText}>Volver a tomar</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.secondaryButton, disabled && styles.buttonDisabled]}
            onPress={onPickGallery}
            disabled={disabled}
            activeOpacity={0.75}
          >
            <Text style={styles.secondaryText}>Galería</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.removeButton, disabled && styles.buttonDisabled]}
            onPress={onRemove}
            disabled={disabled}
            activeOpacity={0.75}
          >
            <Text style={styles.removeText}>Quitar</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.buttonsRow}>
      <TouchableOpacity
        style={[styles.pickerButton, disabled && styles.buttonDisabled]}
        onPress={onPickCamera}
        disabled={disabled}
        activeOpacity={0.75}
      >
        <Text style={styles.pickerText}>Fotografiar comprobante</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.pickerButton, disabled && styles.buttonDisabled]}
        onPress={onPickGallery}
        disabled={disabled}
        activeOpacity={0.75}
      >
        <Text style={styles.pickerText}>Elegir de la galería</Text>
      </TouchableOpacity>
    </View>
  );
}

const makeStyles = (t) =>
 StyleSheet.create({
  buttonsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 18,
  },
  pickerButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    paddingVertical: 14,
    paddingHorizontal: 10,
  },
  pickerText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2980B9',
    textAlign: 'center',
  },
  loadingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 18,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    padding: 16,
  },
  loadingText: {
    fontSize: 14,
    color: '#475569',
    fontWeight: '500',
  },
  previewCard: {
    marginBottom: 18,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    padding: 12,
  },
  previewImage: {
    width: '100%',
    height: 190,
    borderRadius: 8,
    backgroundColor: '#E2E8F0',
    marginBottom: 10,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  secondaryButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8F9FA',
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  secondaryText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#2C3E50',
  },
  removeButton: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FECACA',
    backgroundColor: '#FEF2F2',
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  removeText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#DC2626',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
});
