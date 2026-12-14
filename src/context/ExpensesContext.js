import { createContext, useContext, useState, useEffect } from 'react';
import { View, ActivityIndicator, Text, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  collection,
  addDoc,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '../services/firebase';

const SETTINGS_STORAGE_KEY = '@expensetracker/settings';

const DEFAULT_SETTINGS = {
  notifications: true,
  darkMode: false,
  autoDarkMode: false,
};

const ExpensesContext = createContext(null);

export function ExpensesProvider({ children }) {
  const [expenses, setExpenses] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [isExpensesLoaded, setIsExpensesLoaded] = useState(false);
  const [isSettingsLoaded, setIsSettingsLoaded] = useState(false);

  const isLoaded = isExpensesLoaded && isSettingsLoaded;

  // 1. Hidratación de ajustes desde AsyncStorage (Capa 1)
  useEffect(() => {
    const hydrateSettings = async () => {
      try {
        const storedSettings = await AsyncStorage.getItem(SETTINGS_STORAGE_KEY);
        if (storedSettings) {
          const parsed = JSON.parse(storedSettings);
          if (parsed && typeof parsed === 'object') {
            setSettings({ ...DEFAULT_SETTINGS, ...parsed });
          }
        }
      } catch (error) {
        console.error('Error al leer ajustes desde AsyncStorage:', error);
      } finally {
        setIsSettingsLoaded(true);
      }
    };

    hydrateSettings();
  }, []);

  // 2. Persistencia de ajustes en AsyncStorage
  useEffect(() => {
    if (!isSettingsLoaded) return;

    const persistSettings = async () => {
      try {
        await AsyncStorage.setItem(
          SETTINGS_STORAGE_KEY,
          JSON.stringify(settings)
        );
      } catch (error) {
        console.error('Error al guardar ajustes en AsyncStorage:', error);
      }
    };

    persistSettings();
  }, [settings, isSettingsLoaded]);

  // 3. Suscripción en tiempo real a Firestore para los gastos (Capa 2)
  useEffect(() => {
    const expensesQuery = query(
      collection(db, 'expenses'),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(
      expensesQuery,
      (snapshot) => {
        const items = snapshot.docs.map((docSnap) => {
          const data = docSnap.data({ serverTimestamps: 'estimate' });
          const createdAt =
            data.createdAt && typeof data.createdAt.toDate === 'function'
              ? data.createdAt.toDate().toISOString()
              : data.createdAt || new Date().toISOString();

          return {
            id: docSnap.id,
            title: data.title || '',
            amount: Number(data.amount) || 0,
            category: data.category || 'Otros',
            notes: data.notes || '',
            receiptUrl: data.receiptUrl || null,
            createdAt,
            hasPendingWrites: docSnap.metadata.hasPendingWrites,
          };
        });

        setExpenses(items);
        setIsExpensesLoaded(true);
      },
      (error) => {
        console.error('Error al escuchar gastos en Firestore:', error);
        setIsExpensesLoaded(true);
      }
    );

    return () => unsubscribe();
  }, []);

  // Alta sin await bloqueante para soportar Optimistic UI sin conexión
  const addExpense = (data) => {
    addDoc(collection(db, 'expenses'), {
      title: data.title,
      amount: Number(data.amount),
      category: data.category,
      notes: data.notes || '',
      receiptUrl: data.receiptUrl || null,
      createdAt: serverTimestamp(),
    }).catch((error) => {
      console.error('Error al guardar gasto en Firestore:', error);
    });
  };

  // Baja en Firestore
  const removeExpense = (id) => {
    deleteDoc(doc(db, 'expenses', id)).catch((error) => {
      console.error('Error al eliminar gasto en Firestore:', error);
    });
  };

  const updateSettings = (partialSettings) => {
    setSettings((prev) => ({ ...prev, ...partialSettings }));
  };

  if (!isLoaded) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2ecc71" />
        <Text style={styles.loadingText}>Conectando con la nube...</Text>
      </View>
    );
  }

  return (
    <ExpensesContext.Provider
      value={{
        expenses,
        isLoaded,
        addExpense,
        removeExpense,
        settings,
        updateSettings,
      }}
    >
      {children}
    </ExpensesContext.Provider>
  );
}

export function useExpenses() {
  const context = useContext(ExpensesContext);
  if (!context) {
    throw new Error('useExpenses debe usarse dentro de un ExpensesProvider');
  }
  return context;
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fffefe',
    gap: 12,
  },
  loadingText: {
    fontSize: 16,
    color: '#64748b',
  },
});