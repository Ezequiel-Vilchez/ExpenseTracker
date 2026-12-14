# ExpenseTracker

Aplicación móvil multiplataforma desarrollada con **React Native** y **Expo** para registrar, organizar y controlar gastos diarios con sincronización en la nube, captura de comprobantes fotográficos y adaptación automática mediante sensores del dispositivo.

> **Nota sobre la estructura de entregas:** Este repositorio contiene el desarrollo móvil correspondiente a los **Sprints 1, 3 y 4**. El **Sprint 2** (versión Progressive Web App con React + Vite) se encuentra en su repositorio web independiente, compartiendo la misma base de datos en Cloud Firestore.

---

## 🚀 Evolución del Proyecto por Sprints

### Sprint 1 — Base Móvil, Navegación y Listados
* **Inicialización y arquitectura modular:** Proyecto creado con Expo (`template blank`) y organizado por responsabilidades (`screens`, `components`, `navigation`, `context`, `data`, `services`, `hooks`).
* **Navegación anidada (`React Navigation`):** Combinación de `StackNavigator` (vistas principales, pantalla de detalle y modal de alta con `presentation: 'modal'`) y `TabNavigator` (barra inferior con **Inicio**, **Mis Gastos** y **Ajustes**).
* **Pantallas principales:** Resumen de saldo en `HomeScreen.js`, listado virtualizado con `<FlatList>` y `keyExtractor` en `ExpensesScreen.js`, vista de detalle con parámetros de ruta en `ExpenseDetailScreen.js` y formulario de carga en `NewExpenseModal.js`.

### Sprint 3 — Persistencia Local y Cloud Firestore (Offline First)
* **Estado global centralizado:** Implementación de `ExpensesContext.js` (`Context API`) para compartir gastos, preferencias y acciones CRUD sin *prop drilling*.
* **Persistencia local (`AsyncStorage`):** Almacenamiento asíncrono de preferencias de usuario (`@expensetracker/settings`: recordatorios diarios y modo oscuro) con control de hidratación (`isLoaded`) para evitar sobrescrituras en el arranque.
* **Sincronización en tiempo real (`Cloud Firestore`):** Lectura reactiva de la colección `expenses` mediante `onSnapshot()` (con `serverTimestamps: 'estimate'`), alta con `addDoc()` + `serverTimestamp()`, eliminación con `deleteDoc()` y soporte de caché en memoria para funcionamiento *offline*.
* **Documentación:** Detalles de arquitectura y pruebas de conectividad documentados en [`PERSISTENCIA.md`](./PERSISTENCIA.md).

### Sprint 4 — Cámara, Almacenamiento en la Nube (Cloudinary) y Sensor de Luz
* **Captura de comprobantes y permisos *just-in-time* (`expo-image-picker`):**
  * Solicitud de permiso de cámara recién al tocar **Fotografiar comprobante**, precedida por un *Pre-Permission Dialog* explicativo.
  * Degradación elegante ante rechazo: alternativa para elegir desde galería (`launchImageLibraryAsync()`), acceso directo a ajustes del sistema (`Linking.openSettings()`) o carga del gasto sin comprobante.
  * Vista previa en el formulario con opciones para volver a tomar o quitar la imagen.
* **Optimización local de imágenes (`expo-image-manipulator`):** Redimensionamiento proporcional únicamente cuando el ancho supera los `1200 px` (sin agrandar imágenes más chicas) y compresión en formato JPEG (`0.6`) antes de previsualizar y subir.
* **Almacenamiento de comprobantes (`Cloudinary`):**
  * Servicio encapsulado en `src/services/cloudinary.js` (`uploadReceipt()` y `getReceiptThumbnail()`) utilizando un *Upload Preset* `unsigned` (`expense-tracker`) mediante `FormData`.
  * En Firestore se almacena únicamente la URL pública (`receiptUrl`), nunca archivos binarios ni base64.
  * Transformaciones dinámicas por URL para optimizar ancho de banda (`w_200,q_auto` en el listado y `w_800,q_auto` en el detalle) y manejo de errores sin conexión (reintentar o guardar sin comprobante).
* **Sensor de luz ambiente (`expo-sensors`):**
  * Encapsulado en el *custom hook* `src/hooks/useLightSensor.js` (`isAvailableAsync()`, intervalo de lectura y limpieza con `subscription.remove()`).
  * Lectura de iluminancia ambiental (*lux*) para adaptar automáticamente el tema oscuro desde `SettingsScreen.js`, ocultando la opción con un mensaje claro cuando el sensor no está disponible (emuladores o iOS).
* **Documentación:** Arquitectura multimedia, métricas de optimización y tabla de compatibilidad del sensor documentadas en [`DISPOSITIVOS.md`](./DISPOSITIVOS.md).

---

## 🛠️ Tecnologías y Dependencias Utilizadas

* **Núcleo:** `expo`, `react`, `react-native`, `expo-status-bar`
* **Navegación e Íconos (Sprint 1):** `@react-navigation/native`, `@react-navigation/native-stack`, `@react-navigation/bottom-tabs`, `react-native-screens`, `react-native-safe-area-context`, `@react-native-vector-icons/ionicons`
* **Persistencia Local y Nube (Sprint 3):** `@react-native-async-storage/async-storage`, `firebase` (Cloud Firestore)
* **Cámara, Optimización y Hardware (Sprint 4):** `expo-image-picker`, `expo-image-manipulator`, `expo-sensors`
* **Servicios Externos:** Cloudinary API (almacenamiento multimedia y transformaciones por URL)

---

## 📁 Estructura del Proyecto

```text
ExpenseTracker/
├── assets/                     # Recursos estáticos e íconos de la app
├── src/
│   ├── components/             # Componentes reutilizables de interfaz
│   ├── context/
│   │   └── ExpensesContext.js  # Estado global, AsyncStorage y sincronización Firestore
│   ├── data/
│   │   └── categories.js       # Catálogo de categorías de gastos
│   ├── hooks/
│   │   └── useLightSensor.js   # Custom hook para lectura del sensor de luz ambiente
│   ├── navigation/
│   │   ├── StackNavigator.js   # Pila principal, detalle y modal de alta
│   │   └── TabNavigator.js     # Barra de navegación inferior
│   ├── screens/
│   │   ├── ExpenseDetailScreen.js
│   │   ├── ExpensesScreen.js
│   │   ├── HomeScreen.js
│   │   ├── NewExpenseModal.js
│   │   └── SettingsScreen.js
│   └── services/
│       ├── cloudinary.js       # Subida unsigned y generación de miniaturas por URL
│       └── firebase.js         # Inicialización de Firebase y Cloud Firestore
├── .env.example                # Plantilla de variables de entorno públicas
├── App.js                      # Punto de entrada y NavigationContainer
├── DISPOSITIVOS.md             # Documentación técnica de cámara, Cloudinary y sensor
├── PERSISTENCIA.md             # Documentación técnica de almacenamiento local y nube
└── package.json
```

---

## ⚙️ Cómo levantar el proyecto localmente

### 1. Requisitos previos
* Tener instalado [Node.js](https://nodejs.org/) (LTS recomendado).
* Tener instalada la aplicación **Expo Go** actualizada en un teléfono físico Android (recomendado para probar cámara y sensor de luz reales).
* Contar con un proyecto de **Firebase** (Firestore habilitado) y una cuenta gratuita de **Cloudinary** con un *Upload Preset* en modo `unsigned`.

### 2. Instalación de dependencias
Cloná el repositorio, ingresá a la carpeta del proyecto e instalá todas las dependencias registradas en `package.json`:

```bash
npm install
```

En caso de instalar los paquetes manualmente por módulo (respetando las versiones compatibles con el SDK de Expo):

```bash
# Sprint 1: Navegación, áreas seguras e íconos
npx expo install @react-navigation/native @react-navigation/native-stack @react-navigation/bottom-tabs react-native-screens react-native-safe-area-context @react-native-vector-icons/ionicons

# Sprint 3: Persistencia local y Cloud Firestore
npx expo install @react-native-async-storage/async-storage firebase

# Sprint 4: Cámara, galería, optimización de imágenes y sensor de luz
npx expo install expo-image-picker expo-image-manipulator expo-sensors
```

### 3. Configuración de variables de entorno
Copiá el archivo `.env.example` a un nuevo archivo `.env` en la raíz del proyecto y completá tus credenciales públicas:

```env
EXPO_PUBLIC_FIREBASE_API_KEY=
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=
EXPO_PUBLIC_FIREBASE_PROJECT_ID=
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
EXPO_PUBLIC_FIREBASE_APP_ID=
EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME=
EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET=
```

> **Seguridad:** Nunca agregues `API Key` ni `API Secret` privados de Cloudinary en el código ni en el repositorio.

### 4. Ejecución
Iniciá el servidor de desarrollo limpiando caché para cargar las variables de entorno:

```bash
npx expo start -c
```

Escaneá el código QR desde **Expo Go** en tu dispositivo móvil (conectado a la misma red Wi-Fi).