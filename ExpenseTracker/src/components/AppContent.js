import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import {
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
} from '@react-navigation/native';
import { useExpenses } from '../context/ExpensesContext';
import { useTheme } from '../hooks/useTheme';
import StackNavigator from '../navigation/StackNavigator';

export default function AppContent() {
  const { isLoaded, settingsLoaded } = useExpenses();
  const theme = useTheme();

  // Esperamos también a los ajustes para no mostrar el tema claro antes de aplicar el oscuro
  if (!isLoaded || !settingsLoaded) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: theme.background,
        }}
      >
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  const base = theme.dark ? DarkTheme : DefaultTheme;
  const navigationTheme = {
    ...base,
    colors: {
      ...base.colors,
      background: theme.background,
      card: theme.card,
      text: theme.text,
      border: theme.border,
      primary: theme.primary,
    },
  };

  return (
    <NavigationContainer theme={navigationTheme}>
      <StatusBar style={theme.dark ? 'light' : 'dark'} />
      <StackNavigator />
    </NavigationContainer>
  );
}