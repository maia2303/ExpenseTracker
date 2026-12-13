import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import HomeScreen from '../screens/HomeScreen';
import TabNavigator from './TabNavigator';
import ExpenseDetailScreen from '../screens/ExpenseDetailScreen';

const Stack = createNativeStackNavigator();

export default function StackNavigator() {
  return (
    <Stack.Navigator
      initialRouteName="Bienvenida"
      screenOptions={{ headerShown: false }}
    >
      <Stack.Screen name="Bienvenida" component={HomeScreen} />
      <Stack.Screen name="Principal" component={TabNavigator} />
      <Stack.Screen
        name="DetalleGasto"
        component={ExpenseDetailScreen}
        options={{
          headerShown: false,
        }}
      />
    </Stack.Navigator>
  );
}

/** la carpeta navigation/ contiene la configuracion de como se mueve el usuario entre pantallas.
 * stackNavigator. dfine la navegacion principal como una pila de pantallas. empieza en  bienvenida y permite ir al principal o al detalleGasto. 
 * una pila permite abrir una pantalla encima de otros y volver la anterior.
 */
