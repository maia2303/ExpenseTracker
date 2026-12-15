/** Pantalla para editar un gasto existente: datos de texto y comprobante. */
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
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
import { useTheme } from '../hooks/useTheme';
import {
  getReceiptThumbnail,
  RETRYABLE_UPLOAD_ERRORS,
  UPLOAD_ERROR_MESSAGES,
  UploadError,
  uploadReceipt,
} from '../services/cloudinary';

export default function EditExpenseScreen({ route, navigation }) {
  const { id } = route.params || {};
  const { expenses, updateExpense, cameraEnabled } = useExpenses();
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);

  const {
    receiptUri,
    isProcessingPhoto,
    pickFromCamera,
    pickFromGallery,
    clearReceipt,
  } = useReceiptPicker({
    cameraEnabled,
    onOpenAppSettings: () =>
      navigation.navigate('Principal', { screen: 'Configuración' }),
  });

  const expense = expenses.find((item) => item.id === id);

  // Los datos actuales del gasto son el valor inicial de cada campo
  const [nombre, setNombre] = useState(expense?.title ?? '');
  const [monto, setMonto] = useState(String(expense?.amount ?? ''));
  const [categoria, setCategoria] = useState(
    expense?.category ?? CATEGORIES[0].name
  );
  const [notas, setNotas] = useState(expense?.notes ?? '');
  const [isSaving, setIsSaving] = useState(false);

  if (!expense) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.scrollContent}>
          <Text style={styles.titulo}>Gasto no encontrado</Text>
          <TouchableOpacity
            style={styles.boton}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.textoBoton}>Volver</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const hasCurrentReceipt =
    typeof expense.receiptUrl === 'string' &&
    expense.receiptUrl.trim().length > 0;
  const isBusy = isSaving || isProcessingPhoto;

  // Si hay imagen nueva, primero se sube; los textos nunca se pierden si falla
  const guardarConImagen = async (changes) => {
    setIsSaving(true);

    try {
      const secureUrl = await uploadReceipt(receiptUri);
      updateExpense(expense.id, { ...changes, receiptUrl: secureUrl });
      setIsSaving(false);
      navigation.goBack();
    } catch (error) {
      // Error esperado y recuperable: log normal, sin pantalla roja
      if (__DEV__) {
        console.log('No se pudo subir el comprobante:', error?.code, error?.message);
      }
      setIsSaving(false);

      const code = error instanceof UploadError ? error.code : 'unknown';
      const buttons = [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Guardar sin cambiar la imagen',
          onPress: () => {
            updateExpense(expense.id, changes);
            navigation.goBack();
          },
        },
      ];

      if (RETRYABLE_UPLOAD_ERRORS.includes(code)) {
        buttons.push({
          text: 'Reintentar',
          onPress: () => guardarConImagen(changes),
        });
      }

      Alert.alert(
        'No se pudo subir el comprobante',
        UPLOAD_ERROR_MESSAGES[code] || 'Ocurrió un error inesperado.',
        buttons
      );
    }
  };

  const guardarCambios = () => {
    if (isBusy) {
      return;
    }

    const nombreLimpio = nombre.trim();
    const montoNumerico = Number(monto.trim().replace(',', '.'));

    if (!nombreLimpio) {
      Alert.alert('Campo incompleto', 'Por favor, ingresá el nombre del gasto.');
      return;
    }

    if (!Number.isFinite(montoNumerico) || montoNumerico <= 0) {
      Alert.alert('Monto inválido', 'El monto debe ser un número mayor a cero.');
      return;
    }

    const changes = {
      title: nombreLimpio,
      amount: montoNumerico,
      category: categoria,
      notes: notas,
    };

    if (!receiptUri) {
      updateExpense(expense.id, changes);
      navigation.goBack();
      return;
    }

    guardarConImagen(changes);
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
          <TouchableOpacity
            style={styles.navBackButton}
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
          >
            <Ionicons name="arrow-back-outline" size={20} color={theme.primary} />
            <Text style={styles.navBackText}>Cancelar</Text>
          </TouchableOpacity>

          <Text style={styles.titulo}>Editar gasto</Text>

          <Text style={styles.label}>Nombre del gasto *</Text>
          <TextInput
            style={styles.input}
            value={nombre}
            onChangeText={setNombre}
            placeholder="Ej. Supermercado"
            placeholderTextColor={theme.placeholder}
            editable={!isSaving}
          />

          <Text style={styles.label}>Monto *</Text>
          <TextInput
            style={styles.input}
            value={monto}
            onChangeText={setMonto}
            keyboardType="numeric"
            placeholder="Ej. 25000"
            placeholderTextColor={theme.placeholder}
            editable={!isSaving}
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
                  disabled={isSaving}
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
            value={notas}
            onChangeText={setNotas}
            multiline
            placeholder="Ej. Compra semanal de verduras"
            placeholderTextColor={theme.placeholder}
            editable={!isSaving}
          />

          <Text style={styles.label}>Comprobante</Text>

          {hasCurrentReceipt && !receiptUri && (
            <View style={styles.currentReceipt}>
              <Image
                source={{ uri: getReceiptThumbnail(expense.receiptUrl, 400) }}
                style={styles.currentReceiptImage}
                resizeMode="cover"
              />
              <Text style={styles.currentReceiptText}>
                Comprobante actual. Elegí otra imagen para reemplazarlo.
              </Text>
            </View>
          )}

          <ReceiptPickerSection
            receiptUri={receiptUri}
            isProcessingPhoto={isProcessingPhoto}
            disabled={isSaving}
            onPickCamera={pickFromCamera}
            onPickGallery={pickFromGallery}
            onRemove={clearReceipt}
          />

          <TouchableOpacity
            style={[styles.boton, isBusy && styles.botonDisabled]}
            onPress={guardarCambios}
            disabled={isBusy}
            activeOpacity={0.8}
          >
            {isSaving ? (
              <>
                <ActivityIndicator size="small" color="#FFFFFF" />
                <Text style={styles.textoBoton}>Subiendo comprobante...</Text>
              </>
            ) : (
              <>
                <Ionicons name="checkmark-outline" size={20} color="#FFFFFF" />
                <Text style={styles.textoBoton}>Guardar cambios</Text>
              </>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const makeStyles = (t) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: t.background,
    },
    keyboardView: {
      flex: 1,
    },
    scrollContent: {
      paddingHorizontal: 24,
      paddingVertical: 20,
    },
    navBackButton: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      gap: 6,
      paddingVertical: 6,
      marginBottom: 12,
    },
    navBackText: {
      fontSize: 15,
      fontWeight: '600',
      color: t.primary,
    },
    titulo: {
      marginBottom: 20,
      fontSize: 28,
      fontWeight: 'bold',
      color: t.text,
    },
    label: {
      marginBottom: 8,
      fontSize: 15,
      fontWeight: '600',
      color: t.text,
    },
    input: {
      marginBottom: 18,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: t.inputBorder,
      backgroundColor: t.card,
      padding: 14,
      fontSize: 16,
      color: t.text,
    },
    textArea: {
      minHeight: 90,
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
      borderColor: t.inputBorder,
      backgroundColor: t.card,
    },
    categoryChipText: {
      fontSize: 14,
      color: t.textSecondary,
      fontWeight: '500',
    },
    categoryChipTextSelected: {
      color: '#FFFFFF',
      fontWeight: '700',
    },
    currentReceipt: {
      marginBottom: 12,
      borderRadius: 12,
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: t.border,
      backgroundColor: t.card,
    },
    currentReceiptImage: {
      width: '100%',
      height: 160,
      backgroundColor: t.border,
    },
    currentReceiptText: {
      padding: 10,
      fontSize: 13,
      textAlign: 'center',
      color: t.textSecondary,
    },
    boton: {
      marginTop: 18,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      borderRadius: 12,
      backgroundColor: '#2980B9',
      padding: 16,
    },
    botonDisabled: {
      opacity: 0.7,
    },
    textoBoton: {
      fontSize: 16,
      fontWeight: 'bold',
      color: '#FFFFFF',
    },
  });