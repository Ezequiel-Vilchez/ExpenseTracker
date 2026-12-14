import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Button,
  Alert,
  ScrollView,
  Image,
  Linking,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { useExpenses } from '../context/ExpensesContext';
import { CATEGORIES } from '../data/categories';
import { uploadReceipt } from '../services/cloudinary';

async function optimizeImage(uri, width) {
  const ctx = ImageManipulator.manipulate(uri);
  if (width && width > 1200) {
    ctx.resize({ width: 1200 });
  }
  const rendered = await ctx.renderAsync();
  const optimized = await rendered.saveAsync({
    compress: 0.6,
    format: SaveFormat.JPEG,
  });
  return optimized.uri;
}

export default function NewExpenseModal() {
  const navigation = useNavigation();
  const { addExpense, settings } = useExpenses();
  const isDark = settings.darkMode;

  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0].name);
  const [notes, setNotes] = useState('');
  const [receiptUri, setReceiptUri] = useState(null);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const isBusy = isOptimizing || isUploading;

  const processSelectedAsset = async (asset) => {
    try {
      setIsOptimizing(true);
      const optimizedUri = await optimizeImage(asset.uri, asset.width);
      setReceiptUri(optimizedUri);
    } catch (error) {
      console.error('Error al optimizar la imagen:', error);
      Alert.alert(
        'Error con la imagen',
        'No se pudo procesar la fotografía seleccionada. Intentá nuevamente.'
      );
    } finally {
      setIsOptimizing(false);
    }
  };

  const launchDeviceCamera = async () => {
    const { status, canAskAgain } =
      await ImagePicker.requestCameraPermissionsAsync();

    if (status !== 'granted') {
      const buttons = [
        {
          text: 'Elegir de la galería',
          onPress: handlePickFromGallery,
        },
      ];

      if (!canAskAgain) {
        buttons.push({
          text: 'Abrir ajustes',
          onPress: () => Linking.openSettings(),
        });
      }

      buttons.push({ text: 'Continuar sin foto', style: 'cancel' });

      Alert.alert(
        'Permiso de cámara denegado',
        'Sin acceso a la cámara podés elegir el comprobante desde tu galería, habilitar el permiso en los ajustes del teléfono o guardar el gasto sin foto.',
        buttons
      );
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    });

    if (result.canceled || !result.assets?.length) return;
    await processSelectedAsset(result.assets[0]);
  };

  const handleTakePhoto = async () => {
    const currentPermission = await ImagePicker.getCameraPermissionsAsync();

    if (currentPermission.granted) {
      await launchDeviceCamera();
      return;
    }

    Alert.alert(
      'Acceso a la cámara',
      'ExpenseTracker necesita usar la cámara para fotografiar el ticket o comprobante de tu gasto.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Continuar', onPress: launchDeviceCamera },
      ]
    );
  };

  const handlePickFromGallery = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    });

    if (result.canceled || !result.assets?.length) return;
    await processSelectedAsset(result.assets[0]);
  };

  const saveExpenseAndClose = (expensePayload, receiptUrl = null) => {
    addExpense({
      ...expensePayload,
      receiptUrl,
    });
    navigation.goBack();
  };

  const handleGuardar = async () => {
    const cleanTitle = title.trim();
    const numericAmount = Number(String(amount).replace(',', '.'));

    if (!cleanTitle) {
      Alert.alert('Campo obligatorio', 'Ingresá el nombre del gasto.');
      return;
    }

    if (Number.isNaN(numericAmount) || numericAmount <= 0) {
      Alert.alert('Monto inválido', 'El monto debe ser un número mayor a 0.');
      return;
    }

    const expensePayload = {
      title: cleanTitle,
      amount: numericAmount,
      category,
      notes: notes.trim(),
    };

    if (!receiptUri) {
      saveExpenseAndClose(expensePayload, null);
      return;
    }

    try {
      setIsUploading(true);
      const secureUrl = await uploadReceipt(receiptUri);
      saveExpenseAndClose(expensePayload, secureUrl);
    } catch (error) {
      console.error('Error al subir comprobante:', error);
      Alert.alert(
        'No se pudo subir el comprobante',
        'Verificá tu conexión a internet. Podés reintentar la subida o guardar el gasto sin el comprobante adjunto.',
        [
          {
            text: 'Reintentar',
            onPress: handleGuardar,
          },
          {
            text: 'Guardar sin comprobante',
            onPress: () => saveExpenseAndClose(expensePayload, null),
          },
          {
            text: 'Cancelar',
            style: 'cancel',
          },
        ]
      );
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <ScrollView
      contentContainerStyle={[
        styles.container,
        isDark && styles.containerDark,
      ]}
    >
      <Text style={[styles.label, isDark && styles.textDark]}>
        Nombre del gasto
      </Text>
      <TextInput
        style={[styles.input, isDark && styles.inputDark]}
        placeholder="Ej. Supermercado"
        placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
        value={title}
        onChangeText={setTitle}
        editable={!isBusy}
      />

      <Text style={[styles.label, isDark && styles.textDark]}>Monto ($)</Text>
      <TextInput
        style={[styles.input, isDark && styles.inputDark]}
        placeholder="Ej. 25000"
        placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
        keyboardType="numeric"
        value={amount}
        onChangeText={setAmount}
        editable={!isBusy}
      />

      <Text style={[styles.label, isDark && styles.textDark]}>Categoría</Text>
      <View style={styles.categoriesWrapper}>
        {CATEGORIES.map((cat) => {
          const isSelected = category === cat.name;
          return (
            <TouchableOpacity
              key={cat.id}
              style={[
                styles.chip,
                isDark && styles.chipDark,
                isSelected && styles.chipSelected,
                isSelected && isDark && styles.chipSelectedDark,
              ]}
              onPress={() => setCategory(cat.name)}
              disabled={isBusy}
            >
              <Text
                style={[
                  styles.chipText,
                  isDark && styles.chipTextDark,
                  isSelected && styles.chipTextSelected,
                  isSelected && isDark && styles.chipTextSelectedDark,
                ]}
              >
                {cat.icon} {cat.name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={[styles.label, isDark && styles.textDark]}>
        Notas (opcional)
      </Text>
      <TextInput
        style={[styles.input, isDark && styles.inputDark]}
        placeholder="Ej. Compra semanal"
        placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
        value={notes}
        onChangeText={setNotes}
        editable={!isBusy}
      />

      <Text style={[styles.label, isDark && styles.textDark]}>
        Comprobante (opcional)
      </Text>
      {!receiptUri ? (
        <View style={styles.captureButtonsRow}>
          <TouchableOpacity
            style={[styles.captureBtn, isDark && styles.captureBtnDark]}
            onPress={handleTakePhoto}
            disabled={isBusy}
          >
            <Text
              style={[
                styles.captureBtnText,
                isDark && styles.captureBtnTextDark,
              ]}
            >
              📷 Fotografiar comprobante
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.captureBtn,
              styles.galleryBtn,
              isDark && styles.galleryBtnDark,
            ]}
            onPress={handlePickFromGallery}
            disabled={isBusy}
          >
            <Text
              style={[
                styles.galleryBtnText,
                isDark && styles.galleryBtnTextDark,
              ]}
            >
              🖼️ Elegir de la galería
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View
          style={[
            styles.previewContainer,
            isDark && styles.previewContainerDark,
          ]}
        >
          <Image
            source={{ uri: receiptUri }}
            style={styles.previewImage}
            resizeMode="cover"
          />
          <View style={styles.previewActions}>
            <TouchableOpacity
              style={[
                styles.previewActionBtn,
                isDark && styles.previewActionBtnDark,
              ]}
              onPress={handleTakePhoto}
              disabled={isBusy}
            >
              <Text
                style={[
                  styles.previewActionText,
                  isDark && styles.textDark,
                ]}
              >
                🔄 Volver a tomar
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.previewActionBtn,
                styles.removeBtn,
                isDark && styles.removeBtnDark,
              ]}
              onPress={() => setReceiptUri(null)}
              disabled={isBusy}
            >
              <Text
                style={[
                  styles.removeBtnText,
                  isDark && styles.removeBtnTextDark,
                ]}
              >
                🗑️ Quitar foto
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {isOptimizing && (
        <View style={styles.statusRow}>
          <ActivityIndicator size="small" color="#2ecc71" />
          <Text style={[styles.statusText, isDark && styles.textDark]}>
            Optimizando imagen...
          </Text>
        </View>
      )}

      {isUploading && (
        <View style={styles.statusRow}>
          <ActivityIndicator size="small" color="#2ecc71" />
          <Text style={[styles.statusText, isDark && styles.textDark]}>
            Subiendo comprobante...
          </Text>
        </View>
      )}

      <View style={styles.actions}>
        <Button
          title={isUploading ? 'Subiendo comprobante...' : 'Guardar Gasto'}
          color="#2ecc71"
          onPress={handleGuardar}
          disabled={isBusy}
        />
        <Button
          title="Cancelar"
          color="#64748b"
          onPress={() => navigation.goBack()}
          disabled={isUploading}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
    backgroundColor: '#fffefe',
  },
  containerDark: {
    backgroundColor: '#0f172a',
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 6,
  },
  input: {
    borderWidth: 1.5,
    borderColor: '#cbd5e1',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginBottom: 16,
    backgroundColor: '#ffffff',
    color: '#0f172a',
    fontSize: 16,
  },
  inputDark: {
    backgroundColor: '#1e293b',
    borderColor: '#334155',
    color: '#f8fafc',
  },
  categoriesWrapper: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  chip: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: '#cbd5e1',
    backgroundColor: '#f8fafc',
  },
  chipDark: {
    backgroundColor: '#1e293b',
    borderColor: '#334155',
  },
  chipSelected: {
    backgroundColor: '#dcfce7',
    borderColor: '#2ecc71',
  },
  chipSelectedDark: {
    backgroundColor: '#14532d',
    borderColor: '#2ecc71',
  },
  chipText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#334155',
  },
  chipTextDark: {
    color: '#cbd5e1',
  },
  chipTextSelected: {
    color: '#166534',
  },
  chipTextSelectedDark: {
    color: '#86efac',
  },
  captureButtonsRow: {
    gap: 10,
    marginBottom: 16,
  },
  captureBtn: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#eff6ff',
    borderWidth: 1.5,
    borderColor: '#93c5fd',
    alignItems: 'center',
  },
  captureBtnDark: {
    backgroundColor: '#172554',
    borderColor: '#1d4ed8',
  },
  captureBtnText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1d4ed8',
  },
  captureBtnTextDark: {
    color: '#93c5fd',
  },
  galleryBtn: {
    backgroundColor: '#f8fafc',
    borderColor: '#cbd5e1',
  },
  galleryBtnDark: {
    backgroundColor: '#1e293b',
    borderColor: '#334155',
  },
  galleryBtnText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#334155',
  },
  galleryBtnTextDark: {
    color: '#e2e8f0',
  },
  previewContainer: {
    marginBottom: 16,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: '#cbd5e1',
    backgroundColor: '#f8fafc',
  },
  previewContainerDark: {
    backgroundColor: '#1e293b',
    borderColor: '#334155',
  },
  previewImage: {
    width: '100%',
    height: 200,
    backgroundColor: '#e2e8f0',
  },
  previewActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 10,
    gap: 10,
  },
  previewActionBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#e2e8f0',
    alignItems: 'center',
  },
  previewActionBtnDark: {
    backgroundColor: '#334155',
  },
  previewActionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
  },
  removeBtn: {
    backgroundColor: '#fee2e2',
  },
  removeBtnDark: {
    backgroundColor: '#7f1d1d',
  },
  removeBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#991b1b',
  },
  removeBtnTextDark: {
    color: '#fecaca',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 12,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2c3e50',
  },
  actions: {
    gap: 10,
    marginTop: 8,
  },
  textDark: {
    color: '#f8fafc',
  },
});