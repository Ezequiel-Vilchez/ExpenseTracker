import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import StackNavigator from './src/navigation/StackNavigator';
import { ExpensesProvider, useExpenses } from './src/context/ExpensesContext';

function AppContent() {
  const { settings } = useExpenses();
  const isDark = settings.darkMode;

  return (
    <NavigationContainer>
      <StackNavigator />
      <StatusBar style={isDark ? 'light' : 'dark'} />
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <ExpensesProvider>
      <AppContent />
    </ExpensesProvider>
  );
}