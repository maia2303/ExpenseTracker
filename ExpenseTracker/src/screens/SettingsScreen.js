/** muestra los datos de un gasto, su comprobante y ubicacion y permite eliminarlo 
 * PantallaDetalleelGasto.*/ 
import React, { useCallback, useEffect, useState,useMemo } from 'react';
import {
  ActivityIndicator,
  Alert,
  AppState,
  Linking,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import { useExpenses } from '../context/ExpensesContext';

const PERMISSION_LABELS = {
  granted: 'Concedido en el sistema',
  denied: 'Denegado en el sistema',
  undetermined: 'Sin solicitar todavía',
};

export default function SettingsScreen() {
  const {
    notificationsEnabled,
    setNotificationsEnabled,
    darkModeEnabled,
    setDarkModeEnabled,
    cameraEnabled,
    setCameraEnabled,
    settingsLoaded,
  } = useExpenses();

    const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  

  const [osCameraStatus, setOsCameraStatus] = useState('undetermined');

  const refreshOsCameraStatus = useCallback(async () => {
    try {
      const permission = await ImagePicker.getCameraPermissionsAsync();
      setOsCameraStatus(permission.status || 'undetermined');
    } catch (error) {
      console.error('Error al consultar el estado de la cámara:', error);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      refreshOsCameraStatus();
    }, [refreshOsCameraStatus])
  );

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        refreshOsCameraStatus();
      }
    });

    return () => {
      subscription.remove();
    };
  }, [refreshOsCameraStatus]);

  const abrirAjustesDelSistema = () => {
    Linking.openSettings().catch((error) => {
      console.error('No se pudieron abrir los ajustes del sistema:', error);
      Alert.alert(
        'No se pudo abrir Ajustes',
        'Abrí manualmente la configuración del teléfono para administrar el permiso de cámara.'
      );
    });
  };

  const handleToggleCamera = (nextValue) => {
    setCameraEnabled(nextValue);

    if (!nextValue && osCameraStatus === 'granted') {
      Alert.alert(
        'Permiso de cámara revocado en la app',
        'La aplicación ya no abrirá la cámara hasta que vuelvas a habilitarla acá. Si además querés revocar el permiso nativo del teléfono, podés hacerlo desde los Ajustes del sistema.',
        [
          { text: 'Listo', style: 'cancel' },
          { text: 'Abrir ajustes', onPress: abrirAjustesDelSistema },
        ]
      );
    }
  };

  if (!settingsLoaded) {
    return (
      <SafeAreaView style={styles.loading}>
        <ActivityIndicator size="large" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.titulo}>Configuración</Text>

      <View style={styles.settingRow}>
        <Text style={styles.label}>Notificaciones</Text>
        <Switch
          value={notificationsEnabled}
          onValueChange={setNotificationsEnabled}
          accessibilityLabel="Activar notificaciones"
        />
      </View>

      <View style={styles.settingRow}>
        <Text style={styles.label}>Modo oscuro</Text>
        <Switch
          value={darkModeEnabled}
          onValueChange={setDarkModeEnabled}
          accessibilityLabel="Activar modo oscuro"
        />
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>PERMISOS DEL DISPOSITIVO</Text>
      </View>

      <View style={styles.settingRow}>
        <View style={styles.settingTextColumn}>
          <Text style={styles.label}>Acceso a la cámara</Text>
          <Text style={styles.helperText}>
            {cameraEnabled
              ? 'Habilitado para fotografiar comprobantes'
              : 'Revocado en la aplicación'}
          </Text>
        </View>
        <Switch
          value={cameraEnabled}
          onValueChange={handleToggleCamera}
          accessibilityLabel="Habilitar o revocar acceso a la cámara"
        />
      </View>

      <View style={styles.permissionCard}>
        <Text style={styles.permissionTitle}>Permiso del sistema operativo</Text>
        <Text style={styles.permissionStatus}>
          Estado: {PERMISSION_LABELS[osCameraStatus] || osCameraStatus}
        </Text>
        <Text style={styles.permissionDescription}>
          Android e iOS requieren que la revocación definitiva del permiso nativo
          se realice desde los Ajustes del teléfono.
        </Text>
        <TouchableOpacity
          style={styles.systemSettingsButton}
          onPress={abrirAjustesDelSistema}
          activeOpacity={0.8}
        >
          <Text style={styles.systemSettingsButtonText}>
            {osCameraStatus === 'granted'
              ? 'Revocar en Ajustes del teléfono'
              : 'Abrir Ajustes del teléfono'}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}
const makeStyles = (t) =>
  StyleSheet.create({
    loading: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: t.background,
    },
    container: {
      flex: 1,
      backgroundColor: t.background,
      padding: 24,
    },
    titulo: {
      fontSize: 28,
      fontWeight: 'bold',
      color: t.text,
      marginBottom: 20,
    },
    settingRow: {
      minHeight: 64,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: t.border,
      paddingVertical: 8,
    },
    settingTextColumn: {
      flex: 1,
      paddingRight: 12,
    },
    label: {
      fontSize: 16,
      color: t.text,
      fontWeight: '500',
    },
    helperText: {
      marginTop: 2,
      fontSize: 13,
      color: t.textSecondary,
    },
    sectionHeader: {
      marginTop: 28,
      marginBottom: 8,
    },
    sectionTitle: {
      fontSize: 12,
      fontWeight: '700',
      letterSpacing: 1,
      color: t.textSecondary,
    },
    permissionCard: {
      marginTop: 16,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: t.border,
      backgroundColor: t.card,
      padding: 16,
    },
    permissionTitle: {
      fontSize: 15,
      fontWeight: '600',
      color: t.text,
      marginBottom: 4,
    },
    permissionStatus: {
      fontSize: 14,
      fontWeight: '600',
      color: t.primary,
      marginBottom: 6,
    },
    permissionDescription: {
      fontSize: 13,
      color: t.textSecondary,
      lineHeight: 18,
      marginBottom: 12,
    },
    systemSettingsButton: {
      alignItems: 'center',
      borderRadius: 10,
      borderWidth: 1,
      borderColor: t.dangerBorder,
      backgroundColor: t.dangerBg,
      paddingVertical: 12,
      paddingHorizontal: 14,
    },
    systemSettingsButtonText: {
      fontSize: 14,
      fontWeight: '600',
      color: t.danger,
    },
  });