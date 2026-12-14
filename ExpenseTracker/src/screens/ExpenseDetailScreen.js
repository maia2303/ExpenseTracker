import React, { useState } from 'react';
import MapView, { Marker } from 'react-native-maps';

import {
  View,
  Text,
  TouchableOpacity,
  Alert,
  StyleSheet,
  ScrollView,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ReceiptImageModal from '../components/ReceiptImageModal';
import { useExpenses } from '../context/ExpensesContext';
import { getCategoryByName } from '../data/categories';
import { getReceiptThumbnail } from '../services/cloudinary';

const formatoMoneda = (monto) =>
  '$' + String(monto ?? 0).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

export default function ExpenseDetailScreen({ route, navigation }) {
  const { id } = route.params || {};
  const { expenses, removeExpense } = useExpenses();
  const [isReceiptModalVisible, setIsReceiptModalVisible] = useState(false);

  const expense = expenses.find((item) => item.id === id);

  if (!expense) {
    return (
      <SafeAreaView style={styles.emptyContainer}>
        <View style={styles.card}>
          <Text style={styles.emptyTitle}>Gasto no encontrado</Text>
          <Text style={styles.emptyText}>
            El gasto que estás buscando no existe o fue eliminado.
          </Text>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            activeOpacity={0.8}
          >
            <Text style={styles.backButtonText}>Volver al listado</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const location = expense.location;
  const hasLocation =
    Number.isFinite(location?.latitude) &&
    Number.isFinite(location?.longitude);

  const categoryInfo = getCategoryByName(expense.category);
  const hasReceipt =
    typeof expense.receiptUrl === 'string' && expense.receiptUrl.trim().length > 0;
  const receiptPreviewUrl = hasReceipt
    ? getReceiptThumbnail(expense.receiptUrl, 800)
    : null;

  const fechaFormateada = expense.createdAt
    ? new Date(expense.createdAt).toLocaleDateString('es-AR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      })
    : 'Sin fecha';

  const handleDelete = () => {
    Alert.alert(
      'Eliminar gasto',
      `¿Estás seguro de que querés eliminar "${expense.title}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () => {
            removeExpense(expense.id);
            navigation.goBack();
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <TouchableOpacity
          style={styles.navBackButton}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Text style={styles.navBackText}>← Volver a mis gastos</Text>
        </TouchableOpacity>

        <View style={styles.card}>
          <Text style={styles.eyebrow}>DETALLE DEL GASTO</Text>
          <Text style={styles.titulo}>{expense.title}</Text>
          <Text style={styles.monto}>{formatoMoneda(expense.amount)}</Text>
          {expense.hasPendingWrites === true && (
            <View style={styles.pendingBadge}>
              <Text style={styles.pendingText}>Pendiente de sincronizar</Text>
            </View>
          )}

          <View style={styles.divider} />

          <View style={styles.fieldRow}>
            <Text style={styles.fieldLabel}>Categoría</Text>
            <View
              style={[
                styles.categoryBadge,
                { backgroundColor: (categoryInfo.color || '#7F8C8D') + '20' },
              ]}
            >
              <Text
                style={[
                  styles.categoryText,
                  { color: categoryInfo.color || '#7F8C8D' },
                ]}
              >
                {categoryInfo.name || expense.category}
              </Text>
            </View>
          </View>

          <View style={styles.fieldRow}>
            <Text style={styles.fieldLabel}>Fecha</Text>
            <Text style={styles.fieldValue}>{fechaFormateada}</Text>
          </View>

         <View style={styles.notesSection}>
  <Text style={styles.fieldLabel}>Notas</Text>
  <Text style={styles.notesText}>
    {expense.notes && expense.notes.trim().length > 0
      ? expense.notes
      : 'Sin notas'}
  </Text>
</View>

          {hasLocation && (
            <View style={styles.mapSection}>
              <Text style={styles.fieldLabel}>Ubicación</Text>
              <View style={styles.mapFrame}>
                <MapView
                  style={styles.map}
                  initialRegion={{
                    latitude: location.latitude,
                    longitude: location.longitude,
                    latitudeDelta: 0.01,
                    longitudeDelta: 0.01,
                  }}
                >
                  <Marker
                    coordinate={{
                      latitude: location.latitude,
                      longitude: location.longitude,
                    }}
                    title="Ubicación del gasto"
                  />
                </MapView>
              </View>
              <Text style={styles.fieldValue}>
                {location.latitude.toFixed(5)}, {location.longitude.toFixed(5)}
              </Text>
            </View>
          )}

          {hasReceipt && (
            <View style={styles.receiptSection}>
              <Text style={styles.receiptLabel}>Comprobante</Text>
              <TouchableOpacity
                style={styles.receiptTouchable}
                onPress={() => setIsReceiptModalVisible(true)}
                activeOpacity={0.85}
              >
                <Image
                  source={{ uri: receiptPreviewUrl }}
                  style={styles.receiptImage}
                  resizeMode="cover"
                />
                <Text style={styles.receiptHint}>
                  Tocá el comprobante para verlo ampliado
                </Text>
              </TouchableOpacity>
            </View>
          )}

          <TouchableOpacity
            style={styles.deleteButton}
            onPress={handleDelete}
            activeOpacity={0.8}
          >
            <Text style={styles.deleteButtonText}>Eliminar gasto</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <ReceiptImageModal
        visible={isReceiptModalVisible}
        imageUrl={hasReceipt ? expense.receiptUrl : null}
        onClose={() => setIsReceiptModalVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  notesSection: {
  paddingVertical: 10,
  gap: 6,
},
notesText: {
  alignSelf: 'stretch',
  fontSize: 15,
  fontWeight: '600',
  lineHeight: 22,
  textAlign: 'center',
  color: '#2C3E50',
},
  scrollContent: {
    padding: 24,
  },
  navBackButton: {
    marginBottom: 16,
    paddingVertical: 6,
    alignSelf: 'flex-start',
  },
  navBackText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#2980B9',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: '#F8F9FA',
    padding: 24,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    color: '#7F8C8D',
    marginBottom: 8,
  },
  titulo: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#2C3E50',
    marginBottom: 8,
  },
  monto: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#2980B9',
    marginBottom: 12,
  },
  pendingBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    marginBottom: 4,
  },
  pendingText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#B45309',
  },
  divider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 16,
  },
  fieldRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
  },
  fieldLabel: {
    fontSize: 15,
    color: '#7F8C8D',
  },
  fieldValue: {
    fontSize: 15,
    fontWeight: '600',
    color: '#2C3E50',
  },
  categoryBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  categoryText: {
    fontSize: 13,
    fontWeight: '600',
  },
  receiptSection: {
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  receiptLabel: {
    fontSize: 15,
    color: '#7F8C8D',
    marginBottom: 10,
  },
  receiptTouchable: {
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8F9FA',
  },
  receiptImage: {
    width: '100%',
    height: 220,
    backgroundColor: '#E2E8F0',
  },
  receiptHint: {
    fontSize: 12,
    color: '#2980B9',
    fontWeight: '600',
    textAlign: 'center',
    paddingVertical: 8,
  },
  deleteButton: {
    marginTop: 24,
    padding: 15,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FECACA',
    backgroundColor: '#FEF2F2',
    alignItems: 'center',
  },
  deleteButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#DC2626',
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2C3E50',
    textAlign: 'center',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 15,
    color: '#7F8C8D',
    textAlign: 'center',
    marginBottom: 20,
  },
  backButton: {
    backgroundColor: '#2C3E50',
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  backButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  mapSection: {
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    gap: 10,
  },
  mapFrame: {
    height: 220,
    borderRadius: 12,
    overflow: 'hidden',
  },
  map: {
    flex: 1,
  },
});
