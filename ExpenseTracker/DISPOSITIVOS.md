# Cámara, comprobantes y geolocalización

Este documento describe las capacidades del dispositivo usadas por ExpenseTracker en React Native + Expo. La PWA no se modifica en este sprint; su geolocalización se compara de forma descriptiva al final.

## Cámara y comprobantes (US #3 y US #4)

### Captura y optimización local

- `expo-image-picker` permite fotografiar un comprobante o elegirlo de la galería.
- El permiso de cámara se solicita just-in-time, después de explicar su uso. Si se cancela o se rechaza, se puede elegir de la galería o guardar sin comprobante.
- `expo-image-manipulator` optimiza la imagen antes de subirla: si su ancho supera 1200 px, lo reduce a 1200 px; la guarda como JPEG con compresión `0.6`. Las imágenes de hasta 1200 px no se agrandan.

La configuración de optimización está implementada. En una prueba reportada desde Android, la imagen original midió 2613.3 KB (3468x4624) y la salida quedó en 1200x1600. Sin embargo, el registro indicó 0.0 KB para la imagen optimizada y una reducción del 100.0%; esos dos valores no se consideran válidos y deben volver a medirse antes de reportar el peso final:

| Medición de una imagen de prueba | Resultado |
| --- | --- |
| Tamaño original | 2613.3 KB |
| Dimensiones originales | 3468x4624 |
| Dimensiones optimizadas | 1200x1600 |
| Tamaño optimizado | Pendiente de validar; el registro indicó 0.0 KB |
| Reducción porcentual | Pendiente de validar; el registro indicó 100.0% |

Registro recibido:

```text
[Optimización comprobante] Original: 2613.3 KB (3468x4624) -> Optimizada: 0.0 KB (1200x1600) | Reducción: 100.0%
```

Para completar la medición, volver a registrar los bytes del archivo original y del archivo optimizado correspondiente. No usar el tamaño de una captura de pantalla ni aceptar `0.0 KB` como resultado del archivo optimizado.

### Subida, transformaciones y comportamiento sin conexión

- `uploadReceipt()` sube la imagen optimizada a Cloudinary usando el preset unsigned configurado en `.env` (`EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME` y `EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET`).
- En Firestore se guarda únicamente `receiptUrl`; no se almacenan la imagen ni datos base64.
- **Transformaciones por URL (`getReceiptThumbnail`):** al renderizar el comprobante se inserta `w_<ancho>,q_auto` inmediatamente después de `/upload/` en la URL de Cloudinary:
  - En el **listado** (`ExpenseItem.js`): `getReceiptThumbnail(receiptUrl, 200)` (`w_200,q_auto`) para descargar miniaturas livianas durante el scroll.
  - En el **detalle** (`ExpenseDetailScreen.js`): `getReceiptThumbnail(receiptUrl, 800)` (`w_800,q_auto`) para una vista nítida, con apertura de la imagen completa en modal (`ReceiptImageModal`) al tocarla.
  - Estas transformaciones **complementan, pero no reemplazan**, la optimización local con `expo-image-manipulator`: la optimización local reduce peso y consumo de datos al **subir** la foto desde el teléfono, mientras que las transformaciones por URL de Cloudinary optimizan la **descarga** según el tamaño necesario en cada pantalla.
- La subida requiere conexión. No hay cola offline para fotos.
- Si la subida falla, el formulario ofrece reintentar o guardar el gasto sin comprobante. Si no se adjuntó una foto, el alta normal del gasto sigue disponible.

## Sensor: geolocalización (US #5)

### Uso y librería

La geolocalización se usa para adjuntar opcionalmente las coordenadas del lugar donde se registró un gasto. El acceso está encapsulado en `src/hooks/useLocation.js`; el formulario no llama directamente a la API del sensor. Al crear un gasto se adjunta la ubicación; el detalle incluye el mapa con un marcador en esas coordenadas.

Se utiliza [`expo-location`](https://docs.expo.dev/versions/latest/sdk/location/), compatible con Expo Go para el SDK del proyecto. Se consulta la disponibilidad de los servicios de ubicación y se obtiene una posición en primer plano con precisión balanceada. No se realiza seguimiento en segundo plano.

Para visualizar el punto se utiliza [`react-native-maps`](https://docs.expo.dev/versions/latest/sdk/map-view/). La ubicación se pasa al mapa como coordenadas y se muestra con `Marker`. Expo Go incluye el componente; no se necesita configurar una clave de mapas para esta prueba. Un build de distribución requiere la configuración de mapas de la plataforma correspondiente. La descarga de los mosaicos del mapa requiere conexión a internet; las coordenadas del gasto se conservan aunque el mapa no cargue.

Debajo del mapa se muestran latitud y longitud en grados decimales. Este formato es correcto y no requiere convertir la ubicación a una dirección. Para mostrar una dirección legible se necesitaría geocodificación inversa; el resultado puede ser aproximado o no estar disponible. Esa conversión no forma parte de esta implementación.

### Permisos y degradación

1. Al elegir **Adjuntar ubicación**, la app muestra una explicación previa.
2. Si la persona continúa, se consulta y, cuando corresponde, se solicita el permiso de ubicación en primer plano de Android/iOS. En Android se puede elegir ubicación precisa o aproximada, permitir mientras se usa la app, permitir una vez o no permitir.
3. **Ahora no** en el aviso propio cancela antes de solicitar el permiso del sistema.
4. Si el permiso se rechaza o no se obtiene una posición, se informa el problema y se puede guardar el gasto sin ubicación. Si el permiso ya no se puede volver a solicitar, se ofrece abrir los ajustes.
5. La ubicación se guarda solo si está disponible y se muestra en el detalle del gasto. Los gastos anteriores sin coordenadas se siguen mostrando sin esa sección.

### Compatibilidad probada

Los resultados siguientes corresponden únicamente a las pruebas realizadas en un celular Android real. No se registraron el modelo ni la versión de Android.

| Plataforma / escenario | Resultado observado |
| --- | --- |
| Android real: obtener y mostrar coordenadas | **Funciona.** Se obtuvo una ubicación y se mostró en el detalle; la captura adjunta oculta las coordenadas exactas. |
| Android real: mapa integrado con `react-native-maps` | **Funciona.** La usuaria confirmó que el mapa y el marcador aparecen en el detalle después de recargar la app. |
| Android: cancelar con **Ahora no** en el aviso propio | **Funciona.** No se solicita el permiso del sistema y se puede guardar sin ubicación. |
| Android: posición actual no disponible | **Degradación observada.** No se obtuvieron coordenadas; se informó el error y se pudo guardar sin ubicación ni foto. |
| Android: rechazar el permiso del sistema | **Funciona.** La usuaria confirmó que al elegir **No permitir** puede guardar el gasto sin ubicación. |
| iOS | No probado. |
| PWA / navegador | No probado en este sprint. |

### Comparación con la PWA

En una PWA podría utilizarse la API del navegador `navigator.geolocation.getCurrentPosition()`. El navegador gestiona el permiso asociado al sitio y normalmente requiere un contexto seguro (HTTPS, excepto entornos locales). Esa API entrega coordenadas, pero para dibujar un mapa la PWA también necesitaría un proveedor o componente de mapas. En React Native se usa `expo-location` y los permisos del sistema operativo para obtener la posición, y `react-native-maps` para mostrar el punto. Esta comparación es descriptiva: no se implementó ni modificó la PWA.

### Evidencias

#### Cámara y comprobantes

![Comprobante en miniatura en el listado de gastos](./Evidencias/prueba5-rn-listado-comprobante.png)

![Comprobante en el detalle del gasto; se ocultó el mapa para proteger la ubicación](./Evidencias/prueba6-rn-detalle-comprobante-redactado.png)

![Diálogo nativo de Android para conceder permiso de cámara a Expo Go](./Evidencias/prueba7-rn-permiso-camara-android.png)

![Aviso al fallar la subida del comprobante sin conexión, con opciones para reintentar o guardar sin comprobante](./Evidencias/prueba8-rn-fallo-subida-sin-conexion.png)

![Gasto guardado sin comprobante y pendiente de sincronización](./Evidencias/prueba9-rn-gasto-offline-pendiente-sincronizar.png)

La secuencia del listado y el detalle se documentó con capturas en lugar de video. La evidencia del mapa con la ubicación redactada está en `us5-mapa-en-detalle-redactado.png`.

#### Geolocalización

![Aviso previo de uso de la ubicación](./Evidencias/us5-aviso-previo-ubicacion.png)

![Diálogo nativo de Android para permitir o rechazar el acceso a la ubicación](./Evidencias/us5-permiso-nativo-android.png)

![Mapa en el detalle del gasto; la zona y las coordenadas se ocultaron por privacidad](./Evidencias/us5-mapa-en-detalle-redactado.png)

