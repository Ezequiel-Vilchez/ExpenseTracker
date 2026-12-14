import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Button,
  Alert,
  Image,
  TouchableOpacity,
  Modal,
  ScrollView,
} from 'react-native';
import { useExpenses } from '../context/ExpensesContext';
import { getCategoryMeta } from '../data/categories';
import { getReceiptThumbnail } from '../services/cloudinary';

export default function ExpenseDetailScreen({ route, navigation }) {
  const { id } = route.params;
  const { expenses, removeExpense, settings } = useExpenses();
  const isDark = settings.darkMode;
  const [isFullScreenVisible, setIsFullScreenVisible] = useState(false);

  const expense = expenses.find((item) => item.id === id);

  if (!expense) {
    return (
      <View style={[styles.container, isDark && styles.containerDark]}>
        <Text style={[styles.titulo, isDark && styles.textDark]}>
          Gasto no encontrado
        </Text>
        <Text style={[styles.notas, isDark && styles.subtextDark]}>
          No existe un gasto con el ID #{id}.
        </Text>
        <Button title="Volver" onPress={() => navigation.goBack()} />
      </View>
    );
  }

  const meta = getCategoryMeta(expense.category);
  const formattedDate = expense.createdAt
    ? new Date(expense.createdAt).toLocaleDateString('es-AR')
    : '';
  const detailImageUrl = expense.receiptUrl
    ? getReceiptThumbnail(expense.receiptUrl, 800)
    : null;

  const handleDelete = () => {
    Alert.alert(
      'Eliminar gasto',
      `¿Seguro que querés eliminar "${expense.title}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () => {
            removeExpense(expense.id);
            navigation.goBack();
          },
        },
      ]
    );
  };

  return (
    <ScrollView
      contentContainerStyle={[
        styles.container,
        isDark && styles.containerDark,
      ]}
    >
      <Text style={[styles.titulo, isDark && styles.textDark]}>
        Detalle del Gasto
      </Text>
      <View
        style={[
          styles.detalleContainer,
          isDark && styles.detalleContainerDark,
        ]}
      >
        <Text style={[styles.descripcion, isDark && styles.textDark]}>
          {expense.title}
        </Text>
        <Text style={styles.monto}>
          ${Number(expense.amount).toLocaleString('es-AR')}
        </Text>
        <Text style={[styles.dato, isDark && styles.datoDark]}>
          Categoría: {meta.icon} {meta.name}
        </Text>
        <Text style={[styles.dato, isDark && styles.datoDark]}>
          Fecha: {formattedDate}
        </Text>
        <Text style={[styles.notas, isDark && styles.subtextDark]}>
          Notas: {expense.notes || 'Sin notas adicionales'}
        </Text>

        {detailImageUrl && (
          <View style={styles.receiptSection}>
            <Text style={[styles.receiptLabel, isDark && styles.textDark]}>
              Comprobante adjunto
            </Text>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => setIsFullScreenVisible(true)}
            >
              <Image
                source={{ uri: detailImageUrl }}
                style={styles.receiptImage}
                resizeMode="cover"
              />
              <Text style={[styles.zoomHint, isDark && styles.subtextDark]}>
                🔍 Tocá la imagen para verla completa
              </Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.actions}>
          <Button
            title="Eliminar gasto"
            color="#ef4444"
            onPress={handleDelete}
          />
          <Button title="Volver" onPress={() => navigation.goBack()} />
        </View>
      </View>

      {expense.receiptUrl && (
        <Modal
          visible={isFullScreenVisible}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setIsFullScreenVisible(false)}
        >
          <View style={styles.fullScreenOverlay}>
            <TouchableOpacity
              style={styles.closeFullScreenBtn}
              onPress={() => setIsFullScreenVisible(false)}
            >
              <Text style={styles.closeFullScreenText}>✕ Cerrar</Text>
            </TouchableOpacity>
            <Image
              source={{ uri: expense.receiptUrl }}
              style={styles.fullScreenImage}
              resizeMode="contain"
            />
          </View>
        </Modal>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 20,
    backgroundColor: '#fffefe',
  },
  containerDark: {
    backgroundColor: '#0f172a',
  },
  titulo: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#2c3e50',
  },
  detalleContainer: {
    backgroundColor: '#f8f9fa',
    padding: 18,
    borderRadius: 12,
    gap: 10,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  detalleContainerDark: {
    backgroundColor: '#1e293b',
    borderColor: '#334155',
  },
  descripcion: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  monto: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#2ecc71',
  },
  dato: {
    fontSize: 16,
    color: '#334155',
  },
  datoDark: {
    color: '#cbd5e1',
  },
  notas: {
    fontSize: 15,
    color: '#475569',
    marginBottom: 8,
  },
  receiptSection: {
    marginTop: 4,
    marginBottom: 8,
    gap: 8,
  },
  receiptLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#2c3e50',
  },
  receiptImage: {
    width: '100%',
    height: 240,
    borderRadius: 10,
    backgroundColor: '#e2e8f0',
  },
  zoomHint: {
    fontSize: 12,
    color: '#64748b',
    textAlign: 'center',
    marginTop: 6,
  },
  actions: {
    gap: 10,
    marginTop: 8,
  },
  fullScreenOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.92)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  closeFullScreenBtn: {
    position: 'absolute',
    top: 48,
    right: 20,
    zIndex: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 999,
  },
  closeFullScreenText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  fullScreenImage: {
    width: '100%',
    height: '80%',
  },
  textDark: {
    color: '#f8fafc',
  },
  subtextDark: {
    color: '#94a3b8',
  },
});