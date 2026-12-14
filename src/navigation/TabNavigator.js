import React from 'react';
import Ionicons from '@react-native-vector-icons/ionicons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import HomeScreen from '../screens/HomeScreen';
import ExpensesScreen from '../screens/ExpensesScreen';
import SettingsScreen from '../screens/SettingsScreen';
import { useExpenses } from '../context/ExpensesContext';

const Tab = createBottomTabNavigator();

export default function TabNavigator() {
  const { settings } = useExpenses();
  const isDark = settings.darkMode;

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;

          if (route.name === 'Inicio') {
            iconName = focused ? 'home' : 'home-outline';
          } else if (route.name === 'ListaGastos') {
            iconName = focused ? 'wallet' : 'wallet-outline';
          } else if (route.name === 'Ajustes') {
            iconName = focused ? 'settings' : 'settings-outline';
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#2ecc71',
        tabBarInactiveTintColor: isDark ? '#94a3b8' : '#95a5a6',
        tabBarStyle: {
          backgroundColor: isDark ? '#1e293b' : '#ffffff',
          borderTopColor: isDark ? '#334155' : '#e2e8f0',
        },
        headerStyle: {
          backgroundColor: isDark ? '#1e293b' : '#ffffff',
        },
        headerTintColor: isDark ? '#f8fafc' : '#2c3e50',
      })}
    >
      <Tab.Screen name="Inicio" component={HomeScreen} />

      <Tab.Screen
        name="ListaGastos"
        component={ExpensesScreen}
        options={{ title: 'Mis Gastos' }}
      />

      <Tab.Screen
        name="Ajustes"
        component={SettingsScreen}
        options={{ title: 'Ajustes' }}
      />
    </Tab.Navigator>
  );
}