import { useState, useEffect } from 'react';
import { LightSensor } from 'expo-sensors';

export function useLightSensor({ enabled = true, updateInterval = 1000 } = {}) {
  const [isAvailable, setIsAvailable] = useState(null);
  const [illuminance, setIlluminance] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;

    const checkAvailability = async () => {
      try {
        const available = await LightSensor.isAvailableAsync();
        if (isMounted) {
          setIsAvailable(available);
        }
      } catch (err) {
        if (isMounted) {
          setIsAvailable(false);
          setError(err);
        }
      }
    };

    checkAvailability();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!enabled || !isAvailable) {
      setIlluminance(null);
      return undefined;
    }

    LightSensor.setUpdateInterval(updateInterval);

    const subscription = LightSensor.addListener(({ illuminance: lux }) => {
      setIlluminance(lux);
    });

    return () => {
      subscription.remove();
    };
  }, [enabled, isAvailable, updateInterval]);

  return {
    isAvailable,
    illuminance,
    error,
  };
}