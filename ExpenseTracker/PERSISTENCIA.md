# Persistencia y sincronización en ExpenseTracker (React Native)

Este documento describe cómo evolucionó la persistencia de **ExpenseTracker** (versión móvil en React Native + Expo) durante el Sprint 3: desde el almacenamiento local inicial con `AsyncStorage` hasta la arquitectura actual por capas con **AsyncStorage** para ajustes locales y **Cloud Firestore** para los gastos compartidos en tiempo real con la PWA.

---

## 1. Arquitectura por capas

Siguiendo la arquitectura de persistencia por capas, la aplicación separa los datos según su naturaleza y alcance:

| Capa | Tecnología | Clave / Colección | Qué se guarda | Alcance |
| --- | --- | --- | --- | --- |
| **Capa 1 (Local)** | `AsyncStorage` | `@expensetracker/settings` | Preferencias del dispositivo: `notificationsEnabled` y `darkModeEnabled` | Solo este dispositivo |
| **Capa remota (Nube)** | Cloud Firestore | Colección `expenses` | Gastos reales: `title`, `amount`, `category`, `notes`, `createdAt` (con `id` asignado por `doc.id`) | Compartido en tiempo real entre React Native y la PWA |

### ¿Por qué esta separación?

- **Ajustes locales en Capa 1 (`AsyncStorage`):** las preferencias de interfaz y del teléfono (notificaciones y modo oscuro) son livianas, específicas de cada dispositivo y no necesitan sincronizarse entre la app móvil y la computadora. Guardarlas en `AsyncStorage` evita tráfico de red innecesario y las mantiene disponibles sin conexión.
- **Gastos en Capa remota (Cloud Firestore):** los gastos son la información principal de la persona usuaria. Guardarlos en Firestore garantiza que sobrevivan al cierre de la app, al reinicio del teléfono y al cambio de dispositivo, y permite que la app móvil y la PWA lean y escriban sobre exactamente la misma colección (`expenses`) dentro del mismo proyecto de Firebase.
- **Desacoplamiento mediante Context:** ninguna pantalla accede directamente a `AsyncStorage` ni a Firestore. Todo pasa por `ExpensesProvider` y el hook `useExpenses()` en `src/context/ExpensesContext.js`. Gracias a esto, las pantallas no tuvieron que cambiar al migrar los gastos de estado en memoria → `AsyncStorage` → Cloud Firestore.

> **Nota sobre el modelo de datos:** el color y el ícono de cada categoría no se guardan en Firestore; se resuelven en la app a partir de `src/data/categories.js`. Los datos de ejemplo (`INITIAL_EXPENSES`) dejaron de ser la fuente de datos.

---

## 2. Hidratación y banderas (`isLoaded` y `settingsLoaded`)

### Cómo se evita sobrescribir datos al montar

En React Native el estado inicial de un componente arranca vacío antes de recibir datos del almacenamiento local o de la nube. Para evitar inconsistencias y pérdida de información se usan dos banderas en `ExpensesContext.js`:

- **`isLoaded` (gastos desde Firestore):** arranca en `false` y pasa a `true` cuando `onSnapshot()` entrega el primer snapshot de la colección `expenses` (o en el callback de error). Mientras `isLoaded` es `false`, `App.js` (`AppContent`) renderiza un `ActivityIndicator` en lugar de montar la navegación con una lista vacía engañosa.
- **`settingsLoaded` y `canPersistSettings` (ajustes en `AsyncStorage`):**
  1. Un primer `useEffect` de montaje lee `@expensetracker/settings` con `await AsyncStorage.getItem(...)`, parsea el JSON y valida la estructura con `isValidSettings`. Recién al finalizar marca `settingsLoaded = true` y `canPersistSettings = true`. Mientras `settingsLoaded` es `false`, `SettingsScreen.js` muestra un `ActivityIndicator`.
  2. Un segundo `useEffect` persiste `{ notificationsEnabled, darkModeEnabled }` con `await AsyncStorage.setItem(...)` cada vez que cambian, **solo si `settingsLoaded && canPersistSettings` son `true`**. Así se bloquea cualquier escritura antes de terminar la hidratación.
  3. Todas las operaciones con `AsyncStorage` usan `await` y manejan errores con `try/catch`, distinguiendo dos fallos:
     - **JSON dañado o formato inválido** (`JSON.parse` falla o no pasa `isValidSettings`): la app no se rompe, arranca con `DEFAULT_SETTINGS` y habilita `canPersistSettings = true` para que el próximo guardado reemplace el valor dañado.
     - **Error al leer `AsyncStorage`** (`getItem` lanza excepción): `canPersistSettings` queda en `false` y no se escribe nada en esa sesión, evitando pisar datos existentes.

### Prueba intencional del guard de hidratación (`isLoaded`, US #3)

Durante la etapa de persistencia local de gastos en la US #3 se probó a propósito qué ocurre si el efecto de guardado no espera a la bandera de hidratación:

> Para probar el problema sin arriesgar los gastos reales, usé temporalmente la clave `@expensetracker/expenses-race-test`. Primero ejecuté la app con el guard de `isLoaded`; luego quité el guard y retrasé la lectura dos segundos. Al iniciar, el efecto de guardado escribió el arreglo vacío antes de leer los datos y el listado de prueba quedó vacío.
>
> Después restauré la clave real, el guard y quité la espera temporal. La prueba demostró que, sin la bandera de hidratación, el primer render sobrescribe y destruye los datos guardados antes de que termine la lectura asíncrona.

Este mismo principio sigue vigente en la versión actual para los ajustes locales con `settingsLoaded` y `canPersistSettings`.

### Por qué `AsyncStorage` no puede leerse de forma síncrona dentro de `useState(() => ...)`

| Aspecto | React Native (`AsyncStorage`) | PWA (`localStorage`) |
| --- | --- | --- |
| **Naturaleza de la API** | **Asíncrona** (`getItem` devuelve una `Promise`) | **Síncrona** (`getItem` devuelve el `string` o `null` en el acto) |
| **Inicialización en `useState`** | No se puede leer dentro de `useState(() => ...)` | Sí se puede leer directo en `useState(() => leerDatos())` |
| **Consecuencia en el primer render** | El primer render ocurre antes de tener los datos; requiere `useEffect`, bandera (`isLoaded`/`settingsLoaded`) e indicador de carga (`ActivityIndicator`) | Los datos ya están disponibles desde el primer render sin pasar por un estado vacío inicial |

En React, la función inicializadora de `useState(() => ...)` debe retornar el valor inicial de manera **síncrona**. Si se intentara llamar a `AsyncStorage.getItem()` adentro (o marcar la función como `async`), `useState` recibiría una `Promise` en lugar de los datos reales, porque la lectura en disco del puente nativo todavía no terminó. Por eso en React Native la hidratación debe ejecutarse en un `useEffect` de montaje con `async/await` y coordinarse con banderas de carga.

---

## 3. Conexión a Cloud Firestore y tiempo real

### Configuración (`src/services/firebase.js`)

- La configuración de Firebase no está escrita en el código fuente: se lee mediante variables de entorno con prefijo `EXPO_PUBLIC_` (`EXPO_PUBLIC_FIREBASE_API_KEY`, `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN`, `EXPO_PUBLIC_FIREBASE_PROJECT_ID`, `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET`, `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` y `EXPO_PUBLIC_FIREBASE_APP_ID`).
- El archivo `.env` está ignorado por Git en `ExpenseTracker/.gitignore` y el repositorio incluye `.env.example` con las claves vacías como referencia.
- La app se inicializa evitando duplicados con `getApps().length ? getApp() : initializeApp(firebaseConfig)` y obtiene la instancia de Firestore mediante:

```js
export const db = getFirestore(app);
```

En React Native, el SDK web de Firebase no dispone de `IndexedDB`, por lo que `getFirestore(app)` trabaja con **caché en memoria** (RAM) mientras el proceso de la aplicación está abierto.

### Lectura en tiempo real, Optimistic UI y Sync Queue (`src/context/ExpensesContext.js`)

- **Suscripción en tiempo real (`onSnapshot`):** al montarse `ExpensesProvider`, se suscribe a `query(collection(db, 'expenses'), orderBy('createdAt', 'desc'))`. Cada vez que cambia un documento (desde esta app o desde la PWA), `onSnapshot()` actualiza `expenses` automáticamente sin recargar. Al desmontarse el Provider, se ejecuta `unsubscribe()`.
- **Manejo de `serverTimestamp()` pendiente:** al crear un gasto se envía `createdAt: serverTimestamp()`. Mientras la escritura no fue confirmada por el servidor (por ejemplo, offline), el timestamp real del servidor todavía es `null`. Por eso se leen los documentos con `document.data({ serverTimestamps: 'estimate' })`, lo que permite que Firestore estime una fecha provisoria local y evite errores de ordenamiento o visualización.
- **Alta con Optimistic UI (`addDoc` sin `await` bloqueante):** sin conexión, la promesa de `addDoc()` no se resuelve hasta que vuelve la red y el servidor confirma la escritura. En `ExpensesContext.js`, `addExpense()` ejecuta `addDoc(...)` sin bloquear con `await` (capturando errores con `.catch()`), y `NewExpenseModal.js` limpia el formulario y navega de inmediato al listado (`Gastos`). Gracias a la caché local de Firestore, `onSnapshot()` refleja el nuevo gasto al instante en pantalla.
- **Baja (`deleteDoc`):** desde `ExpenseDetailScreen.js`, tras confirmar mediante `Alert.alert()`, se invoca `removeExpense(id)` que ejecuta `deleteDoc(doc(db, 'expenses', id))` y vuelve al listado. El cambio también se refleja de inmediato en la PWA.
- **Visibilidad de la Sync Queue (`hasPendingWrites`):** cada documento del snapshot expone `document.metadata.hasPendingWrites`. Cuando vale `true`, significa que la escritura está en la cola de sincronización local de Firestore esperando confirmación del servidor. Tanto `ExpenseItem.js` como `ExpenseDetailScreen.js` muestran la etiqueta **"Pendiente de sincronizar"** mientras esa bandera está activa.

---

## 4. Resultados de las pruebas offline (US #6)

Se ejecutaron las 4 pruebas sin conexión en la app React Native corriendo en **Expo Go** (dispositivo Android), utilizando el modo avión sin Wi-Fi para cortar completamente la red.

### Resumen de resultados

| # | Prueba | Escenario en React Native | Resultado obtenido |
| --- | --- | --- | --- |
| **1** | Sin conexión, crear un gasto. ¿Aparece en el listado? | Modo avión sin Wi-Fi | **Sí.** "Gas" ($136.000) apareció al instante con la etiqueta **"Pendiente de sincronizar"**. |
| **2** | Volver a conectar. ¿Aparece en Firestore y en la PWA? | Desactivar modo avión / reconectar Wi-Fi | **Sí.** Desapareció el badge y el gasto quedó sincronizado en Firestore y visible en la PWA. |
| **3** | Sin conexión, crear un gasto, cerrar la app y volver a abrirla con conexión. ¿Se conservó? | Modo avión → cerrar desde el selector de apps → reabrir con Wi-Fi | **No.** "Luz" ($350.000) no se conservó al cerrar el proceso. |
| **4** | Sin conexión, abrir la app desde cero. ¿Se ven los gastos? | Abrir la app en modo avión sin Wi-Fi | **No.** Quedó en el `ActivityIndicator` sin poder cargar el listado. |

---

### Prueba 1: Alta offline

Con el teléfono en modo avión (sin Wi-Fi ni datos móviles), se creó el gasto **"Gas"** por **$136.000** (categoría *Servicios*). El formulario se cerró sin trabarse (Optimistic UI) y el gasto apareció de inmediato al principio del listado con el badge **"Pendiente de sincronizar"** (`document.metadata.hasPendingWrites === true`).

![Prueba 1 - Gasto Gas creado offline con etiqueta Pendiente de sincronizar](./Evidencias/prueba1-rn-offline.jpeg)

---

### Prueba 2: Reconexión y sincronización

Al desactivar el modo avión y reconectar el Wi-Fi, Firestore vació automáticamente su Sync Queue: el gasto **"Gas" ($136.000)** se sincronizó con el servidor, la etiqueta **"Pendiente de sincronizar"** desapareció (`hasPendingWrites === false`) y el registro quedó guardado en Firestore y visible en la PWA.

![Prueba 2 - Gasto Gas sincronizado tras reconectar Wi-Fi](./Evidencias/prueba2-rn-online.jpeg)

Como verificación cruzada, en la PWA también se comprobó la llegada del gasto **"Gas" ($136.000)** sincronizado desde React Native (además del comportamiento offline propio de la PWA desde DevTools → Network → Offline):

![Verificación en la PWA con el gasto Gas sincronizado y modo offline en DevTools](./Evidencias/pwaOffline.png)

---

### Prueba 3: Alta offline + cierre completo y reapertura con conexión

En modo avión sin Wi-Fi se creó el gasto **"Luz"** por **$350.000** (categoría *Servicios*), que apareció en el listado con **"Pendiente de sincronizar"**. Luego se cerró completamente la app desde el selector de apps, se restauró la conexión Wi-Fi y se volvió a abrir. Al reabrirla, **el gasto "Luz" no se conservó**: solo aparecieron los gastos que ya habían llegado a Firestore (`Gas`, `Limpieza`, `Ropa` y `Supermercado`).

**Antes de cerrar la app (modo avión):**

![Prueba 3a - Gasto Luz creado offline antes de cerrar la app](./Evidencias/prueba3a-rn-antes-cerrar.jpeg)

**Después de cerrar desde el selector de apps y reabrir con conexión:**

![Prueba 3b - App reabierta con conexión sin el gasto Luz](./Evidencias/prueba3b-rn-reabierta.jpeg)

#### ¿Por qué la Prueba 3 da distinto en React Native que en la PWA?

La diferencia está en **dónde guarda Firestore su caché local y su cola de escrituras pendientes (Sync Queue)** en cada plataforma:

- En **React Native**, usamos el SDK web de Firebase con `getFirestore(app)`. Como el entorno de React Native no tiene `IndexedDB`, Firestore solo puede usar una **caché en memoria RAM**. Mientras la app permanece abierta, el gasto "Luz" vive en esa memoria y se muestra en pantalla esperando red; pero en el momento en que cerramos la app desde el selector de apps, el sistema operativo destruye el proceso y libera la RAM. Como esa escritura nunca llegó a enviarse al servidor, se pierde para siempre y al volver a abrir la app Firestore trae únicamente lo que ya existía en la nube.
- En la **PWA**, en cambio, el navegador sí ofrece `IndexedDB` y Firestore se inicializa con `initializeFirestore(app, { localCache: persistentLocalCache({}) })`. Gracias a eso, tanto la caché de documentos como las escrituras pendientes se escriben en disco dentro de IndexedDB. Por eso, al cerrar la pestaña o la PWA instalada después de cargar un gasto offline (por ejemplo, **"internet"** en la prueba de la PWA), esa operación sobrevive al cierre y, apenas vuelve a abrirse con conexión, Firestore la recupera de IndexedDB y la sincroniza automáticamente con la nube.

---

### Prueba 4: Arranque desde cero sin conexión

Con la app completamente cerrada, se activó el modo avión sin Wi-Fi y se abrió la aplicación desde cero. La pantalla quedó indefinidamente en el **`ActivityIndicator`** (`isLoaded === false`): al arrancar un proceso nuevo en React Native, la caché en memoria de Firestore empieza vacía y, al no haber red, `onSnapshot()` no recibe ningún snapshot inicial del servidor ni tiene datos persistidos en disco para emitir.

![Prueba 4 - Arranque desde cero offline mostrando ActivityIndicator](./Evidencias/prueba4-rn-arranque-offline.jpeg)

---

## 5. Tabla comparativa: React Native vs. PWA

| Aspecto | React Native (Expo) | PWA (React + Vite) |
| --- | --- | --- |
| **Almacenamiento local (Capa 1)** | `AsyncStorage` (asíncrono) para `@expensetracker/settings` | `localStorage` (síncrono) para `@expensetracker/settings` |
| **Hidratación de ajustes locales** | `useEffect` de montaje + `settingsLoaded` / `canPersistSettings` + `ActivityIndicator` | Lectura síncrona directa en `useState(() => ...)` (sin render vacío) |
| **Caché offline de Firestore** | En memoria RAM (`getFirestore(app)`), porque no existe `IndexedDB` | Persistente en disco con `initializeFirestore(app, { localCache: persistentLocalCache({}) })` sobre `IndexedDB` |
| **Sincronización en tiempo real** | `onSnapshot()` sobre `expenses` (`orderBy('createdAt', 'desc')`), `addDoc` sin `await` bloqueante, `deleteDoc`, `serverTimestamps: 'estimate'` y `hasPendingWrites` | Misma colección `expenses`, mismo modelo de datos, `onSnapshot()`, Optimistic UI y `hasPendingWrites` |
| **Prueba 3 (offline + cierre y reapertura)** | **No se conserva:** el gasto pendiente ("Luz") se pierde al cerrarse el proceso y liberarse la RAM | **Sí se conserva:** el gasto pendiente ("internet") queda en IndexedDB y se sincroniza al reabrir con red |
| **Prueba 4 (arranque desde cero offline)** | Queda en `ActivityIndicator` porque la caché en memoria inicia vacía | Muestra los gastos guardados previamente en la caché de IndexedDB |
| **Variables de entorno** | `.env` con prefijo `EXPO_PUBLIC_` | `.env` con prefijo `VITE_` |
| **Confirmación de eliminación** | `Alert.alert()` nativo con botones | `<dialog>` o `window.confirm()` |

---

## 6. Video de sincronización en tiempo real

El siguiente video muestra ambas aplicaciones abiertas en simultáneo (React Native en Expo Go y la PWA en el navegador). Al crear el gasto **"Limpieza"** por **$200.000** en React Native, el documento se envía a Cloud Firestore y aparece al instante en la PWA mediante `onSnapshot()`, sin necesidad de recargar la página:

- [Ver video de sincronización en tiempo real (React Native ↔ PWA)](./Evidencias/SINCPWA-RN.mp4)
