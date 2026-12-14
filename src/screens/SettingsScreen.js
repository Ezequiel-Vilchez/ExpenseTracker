import { useState, useEffect } from 'react';
import { View, Text, Switch, TouchableOpacity, StyleSheet } from 'react-native';
import { useExpenses } from '../context/ExpensesContext';
import { useLightSensor } from '../hooks/useLightSensor';

const LOW_LIGHT_THRESHOLD_LUX = 20;

export default function SettingsScreen() {
  const { settings, updateSettings } = useExpenses();
  const isDark = settings.darkMode;
  const isAutoDark = Boolean(settings.autoDarkMode);
  const [simulatedLux, setSimulatedLux] = useState(null);

  const { isAvailable, illuminance } = useLightSensor({
    enabled: isAutoDark,
    updateInterval: 1000,
  });

  const isHardwareAvailable = Boolean(isAvailable);
  const isSimulationMode = isAvailable === false;
  const effectiveLux = isHardwareAvailable ? illuminance : simulatedLux;

  useEffect(() => {
    if (!isAutoDark || effectiveLux === null) return;

    const shouldUseDark = effectiveLux < LOW_LIGHT_THRESHOLD_LUX;
    if (shouldUseDark !== settings.darkMode) {
      updateSettings({ darkMode: shouldUseDark });
    }
  }, [isAutoDark, effectiveLux, settings.darkMode, updateSettings]);

  const handleToggleAutoDark = (value) => {
    updateSettings({ autoDarkMode: value });
    if (!value) {
      setSimulatedLux(null);
    } else if (isSimulationMode && simulatedLux === null) {
      setSimulatedLux(150);
    }
  };

  const sensorStatusText = () => {
    if (isAvailable === null) {
      return 'Verificando sensor de luz ambiental...';
    }
    if (isSimulationMode) {
      if (!isAutoDark) {
        return 'Hardware no detectado — activá para probar modo simulado';
      }
      const levelLabel =
        effectiveLux < LOW_LIGHT_THRESHOLD_LUX
          ? 'Ambiente oscuro'
          : 'Ambiente iluminado';
      return `Simulación activa: ${effectiveLux} lux (${levelLabel})`;
    }
    if (!isAutoDark) {
      return 'Activa el modo oscuro si hay poca luz (< 20 lux)';
    }
    if (effectiveLux === null) {
      return 'Leyendo nivel de luz ambiental...';
    }
    const levelLabel =
      effectiveLux < LOW_LIGHT_THRESHOLD_LUX
        ? 'Ambiente oscuro'
        : 'Ambiente iluminado';
    return `Luz actual: ${Math.round(effectiveLux)} lux (${levelLabel})`;
  };

  return (
    <View style={[styles.container, isDark && styles.containerDark]}>
      <Text style={[styles.title, isDark && styles.textDark]}>Ajustes</Text>
      <Text style={[styles.subtitle, isDark && styles.subtextDark]}>
        Preferencias de la aplicación
      </Text>

      <View style={[styles.card, isDark && styles.cardDark]}>
        <View style={styles.row}>
          <View style={styles.rowInfo}>
            <Text style={[styles.label, isDark && styles.textDark]}>
              Notificaciones
            </Text>
            <Text style={[styles.description, isDark && styles.subtextDark]}>
              Recordatorios diarios para registrar gastos
            </Text>
          </View>
          <Switch
            value={settings.notifications}
            onValueChange={(value) => updateSettings({ notifications: value })}
            trackColor={{ false: '#cbd5e1', true: '#86efac' }}
            thumbColor={settings.notifications ? '#2ecc71' : '#f8fafc'}
          />
        </View>

        <View style={[styles.divider, isDark && styles.dividerDark]} />

        <View style={styles.row}>
          <View style={styles.rowInfo}>
            <Text style={[styles.label, isDark && styles.textDark]}>
              Modo oscuro automático
            </Text>
            <Text style={[styles.description, isDark && styles.subtextDark]}>
              {sensorStatusText()}
            </Text>
          </View>
          <Switch
            value={isAutoDark}
            disabled={isAvailable === null}
            onValueChange={handleToggleAutoDark}
            trackColor={{ false: '#cbd5e1', true: '#86efac' }}
            thumbColor={isAutoDark ? '#2ecc71' : '#f8fafc'}
          />
        </View>

        {isSimulationMode && isAutoDark && (
          <View style={styles.simControls}>
            <TouchableOpacity
              style={[
                styles.simBtn,
                effectiveLux < LOW_LIGHT_THRESHOLD_LUX && styles.simBtnActive,
              ]}
              onPress={() => setSimulatedLux(5)}
            >
              <Text
                style={[
                  styles.simBtnText,
                  effectiveLux < LOW_LIGHT_THRESHOLD_LUX &&
                    styles.simBtnTextActive,
                ]}
              >
                🌙 Simular 5 lux
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.simBtn,
                effectiveLux >= LOW_LIGHT_THRESHOLD_LUX && styles.simBtnActive,
              ]}
              onPress={() => setSimulatedLux(150)}
            >
              <Text
                style={[
                  styles.simBtnText,
                  effectiveLux >= LOW_LIGHT_THRESHOLD_LUX &&
                    styles.simBtnTextActive,
                ]}
              >
                ☀️ Simular 150 lux
              </Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={[styles.divider, isDark && styles.dividerDark]} />

        <View style={styles.row}>
          <View style={styles.rowInfo}>
            <Text style={[styles.label, isDark && styles.textDark]}>
              Modo oscuro manual
            </Text>
            <Text style={[styles.description, isDark && styles.subtextDark]}>
              {isAutoDark
                ? 'Controlado automáticamente por el sensor de luz'
                : 'Adaptar la interfaz a colores oscuros'}
            </Text>
          </View>
          <Switch
            value={settings.darkMode}
            disabled={isAutoDark}
            onValueChange={(value) => updateSettings({ darkMode: value })}
            trackColor={{ false: '#cbd5e1', true: '#86efac' }}
            thumbColor={settings.darkMode ? '#2ecc71' : '#f8fafc'}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#fffefe',
  },
  containerDark: {
    backgroundColor: '#0f172a',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 15,
    color: '#64748b',
    marginBottom: 20,
  },
  card: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  cardDark: {
    backgroundColor: '#1e293b',
    borderColor: '#334155',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    gap: 12,
  },
  rowInfo: {
    flex: 1,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0f172a',
    marginBottom: 2,
  },
  description: {
    fontSize: 13,
    color: '#64748b',
  },
  simControls: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
    marginBottom: 4,
  },
  simBtn: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#e2e8f0',
    alignItems: 'center',
  },
  simBtnActive: {
    backgroundColor: '#2ecc71',
  },
  simBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1e293b',
  },
  simBtnTextActive: {
    color: '#ffffff',
  },
  divider: {
    height: 1,
    backgroundColor: '#e2e8f0',
    marginVertical: 10,
  },
  dividerDark: {
    backgroundColor: '#334155',
  },
  textDark: {
    color: '#f8fafc',
  },
  subtextDark: {
    color: '#94a3b8',
  },
});