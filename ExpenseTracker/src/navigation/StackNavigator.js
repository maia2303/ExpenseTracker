import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import HomeScreen from '../screens/HomeScreen';
import TabNavigator from './TabNavigator';
import ExpenseDetailScreen from '../screens/ExpenseDetailScreen';
import EditExpenseScreen from '../screens/EditExpenseScreen';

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
      <Stack.Screen name="EditarGasto" component={EditExpenseScreen} />
    </Stack.Navigator>
  );
}