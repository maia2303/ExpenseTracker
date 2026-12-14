/** permite cambiar para registrar un gasto, con categoria, notas y opciones para adjuntar comprobante y ubicacion. */
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import ReceiptPickerSection from '../components/ReceiptPickerSection';
import { useExpenses } from '../context/ExpensesContext';
import { CATEGORIES } from '../data/categories';
import { useReceiptPicker } from '../hooks/useReceiptPicker';
import { uploadReceipt, UploadError } from '../services/cloudinary';
import { useLocation } from '../hooks/useLocation';
export default function NewExpenseModal({ navigation }) {
  const { addExpense, cameraEnabled } = useExpenses();
  const {
    location,
    isGettingLocation,
    requestLocation,
    clearLocation,
  } = useLocation();
  const {
    receiptUri,
    isProcessingPhoto,
    pickFromCamera,
    pickFromGallery,
    clearReceipt,
  } = useReceiptPicker({
    cameraEnabled,
    onOpenAppSettings: () => navigation?.navigate?.('Configuración'),
  });

  const [nombre, setNombre] = useState('');
  const [monto, setMonto] = useState('');
  const [categoria, setCategoria] = useState(CATEGORIES[0].name);
  const [notas, setNotas] = useState('');
  const [isUploadingReceipt, setIsUploadingReceipt] = useState(false);

  const isBusy = isProcessingPhoto || isUploadingReceipt || isGettingLocation;

  const persistExpenseAndReset = (expenseData, receiptUrl = null) => {
    addExpense({
      ...expenseData,
      receiptUrl,
    });

    setNombre('');
    setMonto('');
    setNotas('');
    setCategoria(CATEGORIES[0].name);
    clearReceipt();
    clearLocation();

    if (navigation?.navigate) {
      navigation.navigate('Gastos');
    }
  };

    const subirYGuardarGasto = async (expenseData, localUri) => {
    setIsUploadingReceipt(true);

    try {
      const secureUrl = await uploadReceipt(localUri);
      setIsUploadingReceipt(false);
      persistExpenseAndReset(expenseData, secureUrl);
    } catch (error) {
      // Error esperado y recuperable: log normal, sin console.error (que dispara la pantalla roja)
      if (__DEV__) console.log('No se pudo subir el comprobante:', error?.code, error?.message);
      setIsUploadingReceipt(false);

      const code = error instanceof UploadError ? error.code : 'unknown';
      const messages = {
        network: 'No hay conexión a internet.',
        timeout: 'La subida tardó demasiado. Probá de nuevo con mejor señal.',
        config_missing: 'Falta configurar Cloudinary en el archivo .env.',
        config_invalid: 'La configuración de Cloudinary es incorrecta (revisá el cloud name y el preset).',
        too_large: 'La imagen es demasiado grande.',
        invalid_file: 'La imagen seleccionada no es válida.',
        server: 'Cloudinary tuvo un problema. Intentá más tarde.',
      };
      const canRetry = ['network', 'timeout', 'server'].includes(code);

      const buttons = [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Guardar sin comprobante',
          onPress: () => persistExpenseAndReset(expenseData, null),
        },
      ];

      if (canRetry) {
        buttons.push({
          text: 'Reintentar',
          onPress: () => subirYGuardarGasto(expenseData, localUri),
        });
      }

      Alert.alert(
        'No se pudo subir el comprobante',
        messages[code] || 'Ocurrió un error inesperado.',
        buttons
      );
    }
  };

  const guardarGasto = () => {
    if (isBusy) {
      return;
    }

    const nombreLimpio = nombre.trim();
    const montoLimpio = monto.trim().replace(',', '.');

    if (!nombreLimpio) {
      Alert.alert('Campo incompleto', 'Por favor, ingresa el nombre del gasto.');
      return;
    }

    if (!montoLimpio) {
      Alert.alert('Campo incompleto', 'Por favor, ingresa el monto del gasto.');
      return;
    }

    const montoNumerico = Number(montoLimpio);

    if (!Number.isFinite(montoNumerico) || montoNumerico <= 0) {
      Alert.alert('Monto inválido', 'El monto debe ser un número mayor a cero.');
      return;
    }

    if (!categoria.trim()) {
      Alert.alert('Campo incompleto', 'Por favor, selecciona una categoría.');
      return;
    }
    const expenseData = {
      title: nombreLimpio,
      amount: montoNumerico,
      category: categoria.trim(),
      notes: notas.trim(),
      ...(location ? { location } : {}),
    };

    if (!receiptUri) {
      persistExpenseAndReset(expenseData, null);
      return;
    }

    subirYGuardarGasto(expenseData, receiptUri);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.titulo}>Nuevo gasto</Text>
          <Text style={styles.subtitulo}>Completa los datos de tu gasto.</Text>

          <Text style={styles.label}>Nombre del gasto *</Text>
          <TextInput
            style={styles.input}
            placeholder="Ej. Supermercado"
            placeholderTextColor="#9CA3AF"
            value={nombre}
            onChangeText={setNombre}
            editable={!isUploadingReceipt}
          />

          <Text style={styles.label}>Monto *</Text>
          <TextInput
            style={styles.input}
            placeholder="Ej. 25000"
            placeholderTextColor="#9CA3AF"
            value={monto}
            onChangeText={setMonto}
            keyboardType="numeric"
            editable={!isUploadingReceipt}
          />

          <Text style={styles.label}>Categoría *</Text>
          <View style={styles.categoriesContainer}>
            {CATEGORIES.map((cat) => {
              const isSelected = categoria === cat.name;
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    styles.categoryChip,
                    isSelected && {
                      backgroundColor: cat.color,
                      borderColor: cat.color,
                    },
                  ]}
                  onPress={() => setCategoria(cat.name)}
                  disabled={isUploadingReceipt}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.categoryChipText,
                      isSelected && styles.categoryChipTextSelected,
                    ]}
                  >
                    {cat.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.label}>Notas (opcional)</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Ej. Compra semanal de verduras"
            placeholderTextColor="#9CA3AF"
            value={notas}
            onChangeText={setNotas}
            multiline
            numberOfLines={3}
            editable={!isUploadingReceipt}
          />

          <Text style={styles.label}>Comprobante (opcional)</Text>
          <ReceiptPickerSection
            receiptUri={receiptUri}
            isProcessingPhoto={isProcessingPhoto}
            disabled={isUploadingReceipt}
            onPickCamera={pickFromCamera}
            onPickGallery={pickFromGallery}
            onRemove={clearReceipt}
          />

                    <Text style={styles.label}>Ubicación (opcional)</Text>

          <TouchableOpacity
            style={[styles.categoryChip, styles.locationButton]}
            onPress={requestLocation}
            disabled={isGettingLocation || isUploadingReceipt}
          >
            <Ionicons name="location-outline" size={18} color="#2980B9" />
            <Text style={styles.categoryChipText}>
              {isGettingLocation
                ? 'Obteniendo ubicación...'
                : location
                  ? 'Actualizar ubicación'
                  : 'Adjuntar ubicación'}
            </Text>
          </TouchableOpacity>

          {location && (
            <View style={styles.categoriesContainer}>
              <Text style={styles.categoryChipText}>
                {location.latitude.toFixed(5)}, {location.longitude.toFixed(5)}
              </Text>
              <TouchableOpacity
                style={[styles.categoryChip, styles.locationButton]}
                onPress={clearLocation}
                disabled={isUploadingReceipt}
              >
                <Ionicons name="trash-outline" size={18} color="#DC2626" />
                <Text style={styles.categoryChipText}>Quitar ubicación</Text>
              </TouchableOpacity>
            </View>
          )}

          <TouchableOpacity
            style={[styles.boton, isBusy && styles.botonDisabled]}
            onPress={guardarGasto}
            disabled={isBusy}
            activeOpacity={0.8}
          >
            {isUploadingReceipt ? (
              <View style={styles.uploadingRow}>
                <ActivityIndicator size="small" color="#FFFFFF" />
                <Text style={styles.textoBoton}>Subiendo comprobante...</Text>
              </View>
            ) : (
              <Text style={styles.textoBoton}>Guardar</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}


const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingVertical: 20,
  },
  titulo: {
    marginBottom: 6,
    fontSize: 28,
    fontWeight: 'bold',
    color: '#2C3E50',
  },
  subtitulo: {
    marginBottom: 20,
    fontSize: 15,
    color: '#7F8C8D',
  },
  label: {
    marginBottom: 8,
    fontSize: 15,
    fontWeight: '600',
    color: '#2C3E50',
  },
  input: {
    marginBottom: 18,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    padding: 14,
    fontSize: 16,
    color: '#2C3E50',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  categoriesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 18,
  },
  categoryChip: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
  },
  categoryChipText: {
    fontSize: 14,
    color: '#475569',
    fontWeight: '500',
  },
  categoryChipTextSelected: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
   locationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    marginBottom: 14,
  },
  boton: {
    marginTop: 8,
    alignItems: 'center',
    borderRadius: 12,
    backgroundColor: '#2980B9',
    padding: 16,
  },
  botonDisabled: {
    opacity: 0.7,
  },
  uploadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  textoBoton: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
});
