# ExpenseTracker (React Native + Expo)

Aplicación móvil de registro y consulta de gastos personales construida con **React Native** y **Expo**, desarrollada de forma incremental desde el Sprint 1 hasta el Sprint 3 y sincronizada en tiempo real con su contraparte **PWA** a través de **Cloud Firestore**.

## Evolución del proyecto (Sprints 1 a 3)

- **Sprint 1 — Estructura y navegación base:** creación del proyecto con Expo, pantallas iniciales (`HomeScreen`, `ExpensesScreen`, `ExpenseDetailScreen`, `SettingsScreen`, `NewExpenseModal`), listado de gastos y navegación con `StackNavigator` y `TabNavigator`.
- **Sprint 3 — Estado global, persistencia por capas y Cloud Firestore:**
  - Centralización del estado en `ExpensesContext` (`ExpensesProvider` y hook `useExpenses()`), desacoplando todas las pantallas de la capa de almacenamiento.
  - Alta real de gastos con validación y eliminación con confirmación nativa (`Alert.alert()`), reemplazando los datos simulados (`INITIAL_EXPENSES`).
  - **Capa 1 (almacenamiento local con `AsyncStorage`):** persistencia de ajustes del dispositivo (`notificationsEnabled` y `darkModeEnabled`) bajo la clave `@expensetracker/settings`, con hidratación protegida mediante banderas (`settingsLoaded` / `canPersistSettings`).
  - **Capa remota (Cloud Firestore):** conexión mediante `src/services/firebase.js` y variables de entorno `EXPO_PUBLIC_*` hacia la colección compartida `expenses`, lectura en tiempo real con `onSnapshot()`, Optimistic UI al crear gastos (`addDoc` sin `await` bloqueante), `serverTimestamps: 'estimate'` y visibilidad de escrituras pendientes con `hasPendingWrites` (*"Pendiente de sincronizar"*).
  - Pruebas de comportamiento offline (US #6), comparativa React Native vs. PWA y evidencia en video de sincronización en tiempo real.

## Documentación de persistencia y evidencias

Toda la explicación técnica de la arquitectura por capas, la hidratación, la conexión a Cloud Firestore, las 4 pruebas offline con capturas, la tabla comparativa React Native vs. PWA y el video de sincronización en tiempo real se encuentra en:

👉 **[Documentación de persistencia (`ExpenseTracker/PERSISTENCIA.md`)](./ExpenseTracker/PERSISTENCIA.md)**

La documentación de las capacidades del dispositivo y sus pruebas está en:

👉 **[Cámara, comprobantes y geolocalización (`ExpenseTracker/DISPOSITIVOS.md`)](./ExpenseTracker/DISPOSITIVOS.md)**

## Estructura del proyecto

```text
ExpenseTracker/
├── App.js
├── DISPOSITIVOS.md
├── PERSISTENCIA.md
├── Evidencias/
├── .env.example
└── src/
    ├── components/
    │   └── ExpenseItem.js
    ├── context/
    │   └── ExpensesContext.js
    ├── data/
    │   └── categories.js
    ├── navigation/
    │   ├── StackNavigator.js
    │   └── TabNavigator.js
    ├── screens/
    │   ├── HomeScreen.js
    │   ├── ExpensesScreen.js
    │   ├── ExpenseDetailScreen.js
    │   ├── NewExpenseModal.js
    │   └── SettingsScreen.js
    └── services/
        └── firebase.js
```

## Cómo ejecutar el proyecto

1. Ingresar a la carpeta de la aplicación e instalar las dependencias:
   ```bash
   cd ExpenseTracker
   npm install
   ```
2. Configurar las variables de entorno de Firebase copiando `ExpenseTracker/.env.example` a `ExpenseTracker/.env` y completando las credenciales `EXPO_PUBLIC_FIREBASE_*` (el archivo `.env` está ignorado por Git).
3. Iniciar el servidor de desarrollo de Expo:
   ```bash
   npx expo start
   ```
4. Escanear el código QR desde **Expo Go** en Android o iOS.
