# Documentación de Capacidades del Dispositivo — ExpenseTracker (Sprint 4)

Este documento describe la arquitectura, el flujo de permisos, la optimización multimedia y el uso de sensores físicos implementados en **ExpenseTracker** durante el Sprint 4.

---

## 1. Arquitectura de Hardware y Servicios

Las capacidades nativas del dispositivo se encapsularon desacoplando las pantallas de las librerías de hardware y servicios externos:

* **`src/services/cloudinary.js`:** Gestiona la subida de comprobantes mediante `XMLHttpRequest` y `FormData` hacia Cloudinary usando un *Unsigned Upload Preset*, y genera URLs optimizadas bajo demanda (`/upload/w_{width},q_auto/`) para miniaturas y vista previa.
* **`src/hooks/useLightSensor.js`:** *Custom Hook* que encapsula `LightSensor` de `expo-sensors`, verifica la disponibilidad del sensor en el dispositivo (`isAvailableAsync`), configura el intervalo de muestreo en `1000 ms` y limpia la suscripción (`subscription.remove()`) al desmontarse o desactivarse.
* **`src/context/ExpensesContext.js`:** Centraliza el estado global de los gastos (sincronizado con Cloud Firestore mediante `onSnapshot`) y las preferencias del usuario (`notifications`, `darkMode`, `autoDarkMode`) persistidas localmente con `AsyncStorage`.

---

## 2. Cámara y Galería (`expo-image-picker` + `expo-image-manipulator`)

### 2.1 Flujo de Permisos *Just-in-Time*
La aplicación **no solicita permisos al iniciar** ni al abrir el modal de nuevo gasto. El permiso de cámara se solicita únicamente cuando el usuario presiona **📷 Fotografiar comprobante** en `NewExpenseModal.js`:

1. Se consulta el estado actual con `ImagePicker.getCameraPermissionsAsync()`.
2. Si aún no fue concedido, se muestra un diálogo explicativo (*"ExpenseTracker necesita usar la cámara para fotografiar el ticket o comprobante de tu gasto"*) antes de invocar `ImagePicker.requestCameraPermissionsAsync()`.
3. **Degradación elegante ante denegación:** Si el usuario rechaza el permiso (`status !== 'granted'`), la aplicación no se bloquea y ofrece alternativas directas:
   * **Elegir de la galería:** abre `ImagePicker.launchImageLibraryAsync()`.
   * **Abrir ajustes:** invoca `Linking.openSettings()` cuando el sistema operativo impide volver a preguntar (`canAskAgain === false`).
   * **Continuar sin foto:** permite registrar el gasto normalmente en Firestore con `receiptUrl: null`.

### 2.2 Optimización Local y Almacenamiento en Cloudinary
Antes de subir cualquier fotografía capturada por cámara o seleccionada desde la galería, se procesa localmente en el dispositivo:

* **Redimensionado:** Se ajusta a un ancho máximo de `1200 px` manteniendo la relación de aspecto original (solo si la imagen supera dicho ancho).
* **Compresión:** Se exporta en formato `JPEG` con calidad `0.6` (`compress: 0.6`).

| Métrica | Fotografía Original (Cámara) | Imagen Optimizada (`ImageManipulator`) | Miniatura en Listado (Cloudinary) |
| :--- | :--- | :--- | :--- |
| **Resolución** | ~3000 × 4000 px | Máx. 1200 px de ancho | 200 px de ancho (`w_200,q_auto`) |
| **Formato** | JPEG / HEIC | JPEG (`compress: 0.6`) | Automático (`q_auto`) |
| **Peso aproximado** | ~3.2 MB – 4.8 MB | ~180 KB – 320 KB (~90% reducción) | ~12 KB – 25 KB |

### 2.3 Seguridad y Variables de Entorno
Las credenciales se configuran fuera del código fuente mediante variables públicas de Expo en `.env` (ignorado en `.gitignore`, con plantilla en `.env.example`):

```env
EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME=<cloud_name>
EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET=expense-tracker
```

El preset `expense-tracker` está configurado en modo **Unsigned** para permitir subidas directas desde el cliente móvil sin exponer el `API_SECRET` en el paquete JavaScript.

### 2.4 Manejo de Errores de Red
Si la subida a Cloudinary falla por falta de conectividad o error del servidor, la aplicación captura la excepción sin perder los datos cargados en el formulario y ofrece tres acciones:
* **Reintentar** la subida a Cloudinary.
* **Guardar sin comprobante** para registrar inmediatamente el gasto en Firestore con `receiptUrl: null`.
* **Cancelar** para volver al formulario sin perder los campos ingresados.

---

## 3. Sensor de Luz Ambiental (`expo-sensors`)

### 3.1 Encapsulamiento y Ciclo de Vida
El hook `useLightSensor({ enabled, updateInterval })` administra el sensor de iluminancia (`lux`):
* **Detección de hardware:** Ejecuta `LightSensor.isAvailableAsync()` al montar el componente para determinar si el dispositivo posee sensor físico dedicado.
* **Suscripción condicional:** Solo registra el listener (`LightSensor.addListener`) cuando `enabled === true` y `isAvailable === true`, evitando consumo innecesario de batería cuando el modo automático está apagado.
* **Limpieza de memoria:** Ejecuta `subscription.remove()` en el *cleanup* del `useEffect` al desactivar la opción o salir de la pantalla.

### 3.2 Funcionalidad en ExpenseTracker (Modo Oscuro Automático)
En la pantalla **Ajustes** (`SettingsScreen.js`), el usuario puede activar **Modo oscuro automático**:
* **Umbral de activación:** Cuando la luz ambiental medida es menor a **`20 lux`** (`illuminance < 20`), el hook dispara el cambio automático a tema oscuro (`settings.darkMode = true`), adaptando fondos, tarjetas, textos, barra de estado (`StatusBar`) y barras de navegación (`TabNavigator` y `StackNavigator`).
* **Degradación en dispositivos sin sensor:** En emuladores o teléfonos sin sensor físico dedicado (`isAvailable === false`), la interfaz no falla y habilita controles de simulación (`🌙 Simular 5 lux` y `☀️ Simular 150 lux`) para verificar el comportamiento reactivo del tema.

---

## 4. Evidencias de Ejecución en Dispositivo Físico

Las capturas de verificación en dispositivo Android se almacenan en `docs/evidencias/`:

1. **`01-permiso-camara.png`:** Diálogo explicativo *just-in-time* y solicitud nativa de permiso de cámara al tocar *Fotografiar comprobante*.
2. **`02-preview-comprobante.png`:** Vista previa de la fotografía optimizada en `NewExpenseModal` antes de guardar el gasto.
3. **`03-listado-miniatura.png`:** Lista **Mis Gastos** (`ExpensesScreen`) mostrando la miniatura cargada desde Cloudinary y la etiqueta `📎 Comprobante`.
4. **`04-detalle-fullscreen.png`:** Pantalla **Detalle del Gasto** (`ExpenseDetailScreen`) mostrando el comprobante ampliado y su visualización en pantalla completa.
5. **`05-sensor-luz-claro.png`:** Pantalla **Ajustes** con lectura de luz ambiental iluminada ($\ge 20\text{ lux}$) y tema claro activo.
6. **`06-sensor-luz-oscuro.png`:** Pantalla **Ajustes** con lectura de poca luz ($< 20\text{ lux}$) y toda la interfaz adaptada automáticamente al tema oscuro.