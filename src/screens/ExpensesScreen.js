import { View, Text, FlatList, StyleSheet, Button, Image } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useExpenses } from '../context/ExpensesContext';
import { getCategoryMeta } from '../data/categories';
import { getReceiptThumbnail } from '../services/cloudinary';

export default function ExpensesScreen() {
  const navigation = useNavigation();
  const { expenses, settings } = useExpenses();
  const isDark = settings.darkMode;

  const vistaGastos = ({ item }) => {
    const meta = getCategoryMeta(item.category);
    const thumbnailUrl = item.receiptUrl
      ? getReceiptThumbnail(item.receiptUrl, 200)
      : null;

    return (
      <View style={[styles.itemContainer, isDark && styles.itemContainerDark]}>
        {thumbnailUrl && (
          <Image
            source={{ uri: thumbnailUrl }}
            style={styles.thumbnail}
            resizeMode="cover"
          />
        )}

        <View style={styles.itemInfo}>
          <Text style={[styles.descripcion, isDark && styles.textDark]}>
            {item.title}
          </Text>
          <Text style={[styles.categoria, isDark && styles.subtextDark]}>
            {meta.icon} {meta.name} {item.receiptUrl ? '• 📎 Comprobante' : ''}
          </Text>
          <Text style={styles.monto}>
            ${Number(item.amount).toLocaleString('es-AR')}
          </Text>
        </View>

        <Button
          title="Ver"
          color={isDark ? '#334155' : '#2c3e50'}
          onPress={() =>
            navigation.navigate('ExpenseDetail', {
              id: item.id,
            })
          }
        />
      </View>
    );
  };

  return (
    <View style={[styles.container, isDark && styles.containerDark]}>
      <Text style={[styles.titulo, isDark && styles.textDark]}>Mis Gastos</Text>

      <FlatList
        data={expenses}
        keyExtractor={(item) => item.id}
        renderItem={vistaGastos}
        contentContainerStyle={styles.lista}
        ListEmptyComponent={
          <Text style={[styles.emptyText, isDark && styles.subtextDark]}>
            Todavía no registraste gastos
          </Text>
        }
      />

      <View style={{ marginBottom: 15 }}>
        <Button
          title="+ Añadir Gasto"
          color="#2ecc71"
          onPress={() => navigation.navigate('NuevoGasto')}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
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
    textAlign: 'center',
  },
  lista: {
    paddingBottom: 20,
    flexGrow: 1,
  },
  emptyText: {
    textAlign: 'center',
    color: '#64748b',
    fontSize: 16,
    marginTop: 32,
  },
  itemContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e9ecef',
    gap: 12,
  },
  itemContainerDark: {
    backgroundColor: '#1e293b',
    borderColor: '#334155',
  },
  thumbnail: {
    width: 54,
    height: 54,
    borderRadius: 8,
    backgroundColor: '#e2e8f0',
  },
  itemInfo: {
    flex: 1,
    gap: 4,
  },
  descripcion: {
    fontSize: 16,
    color: '#000000',
    fontWeight: '600',
  },
  categoria: {
    fontSize: 13,
    color: '#64748b',
  },
  monto: {
    fontSize: 16,
    color: '#2ecc71',
    fontWeight: 'bold',
  },
  textDark: {
    color: '#f8fafc',
  },
  subtextDark: {
    color: '#94a3b8',
  },
});