import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import TabNavigator from './TabNavigator';
import NewExpenseModal from '../screens/NewExpenseModal';
import ExpenseDetailScreen from '../screens/ExpenseDetailScreen';
import { useExpenses } from '../context/ExpensesContext';

const Stack = createNativeStackNavigator();

export default function StackNavigator() {
  const { settings } = useExpenses();
  const isDark = settings.darkMode;

  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: isDark ? '#1e293b' : '#ffffff',
        },
        headerTintColor: isDark ? '#f8fafc' : '#2c3e50',
      }}
    >
      <Stack.Screen
        name="MainTabs"
        component={TabNavigator}
        options={{ headerShown: false }}
      />

      <Stack.Screen
        name="NuevoGasto"
        component={NewExpenseModal}
        options={{
          title: 'Agregar Nuevo Gasto',
        }}
      />

      <Stack.Screen
        name="ExpenseDetail"
        component={ExpenseDetailScreen}
        options={{
          title: 'Detalle del Gasto',
        }}
      />
    </Stack.Navigator>
  );
}