/** centraliza los gastos y algunos ajustes de la aplicacion. 
 * gastos: escucha los cambios en firebase y Firestore y mantiene actualizada la lista. tambien ofrece funciones para agregar y eliminar gastos.
 * ajustes: carga y guarda en el dispositivo las preferencias de notificaciones, modo oscuro y camara mediante AsyncsStorage. 
 * acceso compartido: expenseProvider pone esos datos a disposicion de sus componentes hijos; useExpenses permite consultarlos desde la pantalla. 
 * contexto de gasto. 
 */

import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
    updateDoc,

} from 'firebase/firestore';
import { db } from '../services/firebase';

// Los gastos viven en Firestore; los ajustes siguen en AsyncStorage (Capa 1)
const EXPENSES_COLLECTION = 'expenses';
const SETTINGS_KEY = '@expensetracker/settings';

const ExpensesContext = createContext(null);

const DEFAULT_SETTINGS = {
  notificationsEnabled: false,
  darkModeEnabled: false,
  cameraEnabled: true,
};

const isValidSettings = (data) =>
  data !== null &&
  typeof data === 'object' &&
  typeof data.notificationsEnabled === 'boolean' &&
  typeof data.darkModeEnabled === 'boolean' &&
  (data.cameraEnabled === undefined || typeof data.cameraEnabled === 'boolean');

export function ExpensesProvider({ children }) {
  const [expenses, setExpenses] = useState([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [darkModeEnabled, setDarkModeEnabled] = useState(false);
  const [cameraEnabled, setCameraEnabled] = useState(true);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [canPersistSettings, setCanPersistSettings] = useState(false);

  // US #5: escuchar la colección de gastos en tiempo real desde Firestore
  useEffect(() => {
    const expensesQuery = query(
      collection(db, EXPENSES_COLLECTION),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(
      expensesQuery,
      (snapshot) => {
        const list = snapshot.docs.map((document) => {
          // 'estimate' evita que createdAt sea null mientras la escritura está pendiente
          const data = document.data({ serverTimestamps: 'estimate' });
          return {
            id: document.id,
            title: data.title,
            amount: data.amount,
            category: data.category,
            notes: data.notes,
            receiptUrl: data.receiptUrl ?? null,
            createdAt: data.createdAt?.toDate
              ? data.createdAt.toDate().toISOString()
              : null,
            // Para la US #6: true si el gasto todavía no se sincronizó con el servidor
            hasPendingWrites: document.metadata.hasPendingWrites,
            location: data.location ?? null, //los gastos anteriores no tienen ubicación, así que se guarda null si no se pasa
          };
        });

        setExpenses(list);
        setIsLoaded(true); // el primer snapshot marca que los datos ya están disponibles
      },
      (error) => {
        console.error('Error al escuchar los gastos en Firestore:', error);
        setIsLoaded(true);
      }
    );

    return () => unsubscribe();
  }, []);

  // Ajustes: hidratación desde AsyncStorage
  useEffect(() => {
    let isMounted = true;

    const hydrateSettings = async () => {
      let storedSettings;

      try {
        storedSettings = await AsyncStorage.getItem(SETTINGS_KEY);
      } catch (error) {
        console.error('Error al leer los ajustes:', error);
        if (isMounted) {
          setSettingsLoaded(true);
        }
        return;
      }

      let loadedSettings = DEFAULT_SETTINGS;

      try {
        if (storedSettings !== null) {
          const parsedSettings = JSON.parse(storedSettings);

          if (!isValidSettings(parsedSettings)) {
            throw new Error('Los ajustes guardados no tienen un formato válido.');
          }

          loadedSettings = parsedSettings;
        }
      } catch (error) {
        console.error('Ajustes guardados dañados, se usan los valores por defecto:', error);
      }

      if (isMounted) {
        setNotificationsEnabled(loadedSettings.notificationsEnabled);
        setDarkModeEnabled(loadedSettings.darkModeEnabled);
        setCameraEnabled(
          typeof loadedSettings.cameraEnabled === 'boolean'
            ? loadedSettings.cameraEnabled
            : true
        );
        setCanPersistSettings(true);
        setSettingsLoaded(true);
      }
    };

    hydrateSettings();

    return () => {
      isMounted = false;
    };
  }, []);

  // Ajustes: guardado cada vez que cambian (solo después de hidratar)
  useEffect(() => {
    if (!settingsLoaded || !canPersistSettings) {
      return;
    }

    const persistSettings = async () => {
      try {
        await AsyncStorage.setItem(
          SETTINGS_KEY,
          JSON.stringify({ notificationsEnabled, darkModeEnabled, cameraEnabled })
        );
      } catch (error) {
        console.error('Error al guardar los ajustes:', error);
      }
    };

    persistSettings();
  }, [notificationsEnabled, darkModeEnabled, cameraEnabled, settingsLoaded, canPersistSettings]);

  // Sin await a propósito: sin conexión la promesa no se resuelve hasta que el
  // servidor confirma, y onSnapshot ya muestra el gasto al instante (Optimistic UI)
  const addExpense = (data) => {
    const receiptUrl =
      typeof data.receiptUrl === 'string' && data.receiptUrl.trim()
        ? data.receiptUrl.trim()
        : null;

    const newExpense = {
      title: String(data.title || '').trim(),
      amount: Number(data.amount),
      category: data.category || 'Otros',
      notes: String(data.notes || '').trim(),
      receiptUrl,
      createdAt: serverTimestamp(),
      location: data.location ?? null, //los gastos anteriores no tienen ubicación, así que se guarda null si no se pasa
    };

    addDoc(collection(db, EXPENSES_COLLECTION), newExpense).catch((error) => {
      console.error('Error al guardar el gasto en Firestore:', error);
    });
  };

  const removeExpense = (id) => {
    deleteDoc(doc(db, EXPENSES_COLLECTION, id)).catch((error) => {
      console.error('Error al eliminar el gasto en Firestore:', error);
    });
  };

    // Actualiza solo los campos que llegan en "changes"; el id del gasto no cambia.
  // Sin await, igual que addExpense: offline, Firestore guarda el cambio y lo sincroniza después.
  const updateExpense = (id, changes) => {
    const data = {};

    if (changes.title !== undefined) data.title = String(changes.title).trim();
    if (changes.amount !== undefined) data.amount = Number(changes.amount);
    if (changes.category !== undefined) data.category = changes.category;
    if (changes.notes !== undefined) data.notes = String(changes.notes).trim();
    if (changes.receiptUrl !== undefined) data.receiptUrl = changes.receiptUrl;

    if (Object.keys(data).length === 0) {
      return;
    }

    updateDoc(doc(db, EXPENSES_COLLECTION, id), data).catch((error) => {
      console.error('Error al actualizar el gasto en Firestore:', error);
    });
  };

  return (
    <ExpensesContext.Provider
      value={{
        notificationsEnabled,
        setNotificationsEnabled,
        darkModeEnabled,
        setDarkModeEnabled,
        cameraEnabled,
        setCameraEnabled,
        settingsLoaded,
        expenses,
        isLoaded,
        addExpense,
        removeExpense,
        updateExpense,
      }}
    >
      {children}
    </ExpensesContext.Provider>
  );
}

export function useExpenses() {
  const context = useContext(ExpensesContext);
  if (!context) {
    throw new Error('useExpenses debe utilizarse dentro de un ExpensesProvider');
  }
  return context;
}