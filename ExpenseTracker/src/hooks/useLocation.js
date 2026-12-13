// el archivo useLocation es un hook personalizado para obtener la ubicacion actual del dispositivo.
/** comprueba si el gps o los servicios de ubicacion estan activos. solicita permiso para acceder a la ubicacion. 
 * si el usario rechaza el permiso, ofrece abrir la configuracion. obtiene coordenadas con expo-LOCATION. guarda la latitud y la longitud en el estado location. 
 * iindica mediante isgettinglocation si esta buscamdo la ubicacion. permite pedir nuevamente la ubicacion con requestLocation. permite borrar la ubicacion asociada a clearLocation. 
   si no se puede obtener la ubicacion, muestra una alerta y permite continuar sin ella. */

import { useState } from 'react';
import { Alert, Linking } from 'react-native';
import * as Location from 'expo-location';

export function useLocation() {
  const [location, setLocation] = useState(null);
  const [isGettingLocation, setIsGettingLocation] = useState(false);

  const readCurrentLocation = async () => {
    setIsGettingLocation(true);

    try {
      const servicesEnabled = await Location.hasServicesEnabledAsync();

      if (!servicesEnabled) {
        Alert.alert(
          'Ubicación desactivada',
          'Activá la ubicación del teléfono o guardá el gasto sin ubicación.'
        );
        return;
      }

      let permission = await Location.getForegroundPermissionsAsync();

      if (!permission.granted && permission.canAskAgain) {
        permission = await Location.requestForegroundPermissionsAsync();
      }

      if (!permission.granted) {
        const buttons = [];

        if (permission.canAskAgain === false) {
          buttons.push({
            text: 'Abrir ajustes',
            onPress: () =>
              Linking.openSettings().catch((error) => {
                console.error('No se pudieron abrir los ajustes:', error);
              }),
          });
        }

        buttons.push({
          text: 'Continuar sin ubicación',
          style: 'cancel',
        });

        Alert.alert(
          'Permiso de ubicación no concedido',
          'Podés habilitarlo en los ajustes o guardar el gasto sin ubicación.',
          buttons
        );
        return;
      }

      const currentPosition = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      setLocation({
        latitude: currentPosition.coords.latitude,
        longitude: currentPosition.coords.longitude,
      });
    } catch (error) {
      console.error('No se pudo obtener la ubicación:', error);
      Alert.alert(
        'No se pudo obtener la ubicación',
        'Podés intentarlo nuevamente o guardar el gasto sin ubicación.'
      );
    } finally {
      setIsGettingLocation(false);
    }
  };

  const requestLocation = async () => {
    try {
      const currentPermission = await Location.getForegroundPermissionsAsync();
      if (currentPermission.granted) {
        await readCurrentLocation();
        return;
      }
    } catch (error) {
      console.error('No se pudo consultar el permiso de ubicación:', error);
    }

    Alert.alert(
      'Adjuntar ubicación',
      'ExpenseTracker usará tu ubicación actual solo para asociarla a este gasto.',
      [
        { text: 'Ahora no', style: 'cancel' },
        { text: 'Continuar', onPress: readCurrentLocation },
      ]
    );
  };

  const clearLocation = () => setLocation(null);

  return {
    location,
    isGettingLocation,
    requestLocation,
    clearLocation,
  };
}