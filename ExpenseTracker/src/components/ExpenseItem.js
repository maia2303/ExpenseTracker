/** muestra un gasto en una tarjeta; titulo, monto, categoria, comprobante en miniatura y si esta pendiente de sincronizar. Tarjeta de gasto. */

import React, { useMemo } from 'react';
import { Image, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { getCategoryByName } from '../data/categories';
import { getReceiptThumbnail } from '../services/cloudinary';
import { useTheme } from '../hooks/useTheme';

// Formatea 25000 a $25.000
export const formatearMonto = (monto) =>
  '$' + String(monto ?? 0).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

export default function ExpenseItem({
  title,
  amount,
  category,
  receiptUrl = null,
  hasPendingWrites = false,
  onPress,
}) {

   const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);

  const categoryInfo = getCategoryByName(category);
  const hasReceipt =
    typeof receiptUrl === 'string' && receiptUrl.trim().length > 0;
  const thumbnailUrl = hasReceipt ? getReceiptThumbnail(receiptUrl, 200) : null;

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={onPress}
      activeOpacity={0.75}
    >
      <View style={styles.leftColumn}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        <View style={styles.badgesRow}>
          {categoryInfo && (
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
                {categoryInfo.name}
              </Text>
            </View>
          )}
          {hasPendingWrites === true && (
            <View style={styles.pendingBadge}>
              <Text style={styles.pendingText}>Pendiente de sincronizar</Text>
            </View>
          )}
        </View>
      </View>

      <View style={styles.rightColumn}>
        {hasReceipt && thumbnailUrl && (
          <Image
            source={{ uri: thumbnailUrl }}
            style={styles.receiptThumbnail}
            resizeMode="cover"
            accessibilityLabel="Miniatura del comprobante"
          />
        )}
        <Text style={styles.amount}>{formatearMonto(amount)}</Text>
      </View>
    </TouchableOpacity>
  );
}

const makeStyles = (t) =>  
  StyleSheet.create({
  card: {
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
    padding: 16,
  },
  leftColumn: {
    flex: 1,
    paddingRight: 12,
    alignItems: 'flex-start',
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2C3E50',
    marginBottom: 6,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  categoryBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 8,
  },
  categoryText: {
    fontSize: 12,
    fontWeight: '600',
  },
  pendingBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  pendingText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#B45309',
  },
  rightColumn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  receiptThumbnail: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: '#E2E8F0',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  amount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2980B9',
  },
});
