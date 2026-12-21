import { useEffect, useRef, type ReactNode } from 'react';
import { Animated } from 'react-native';

/** Hace aparecer su contenido con un desvanecido y un pequeño desplazamiento hacia arriba. */
export function AparecerSuave({ children, retraso = 0 }: { children: ReactNode; retraso?: number }) {
  const progreso = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(progreso, { toValue: 1, duration: 350, delay: retraso, useNativeDriver: true }).start();
  }, [progreso, retraso]);

  return (
    <Animated.View
      style={{
        opacity: progreso,
        transform: [{ translateY: progreso.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }],
      }}
    >
      {children}
    </Animated.View>
  );
}
