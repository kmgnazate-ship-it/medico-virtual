/** Pantallas con sesión: las pestañas y el detalle de una consulta. */
import { Stack } from 'expo-router';

import { Colores } from '@/module/compartido/tema';

export default function LayoutApp() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: Colores.primario },
        headerTintColor: '#FFFFFF',
        headerTitleStyle: { fontWeight: 'bold' },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="consulta/[id]" options={{ title: 'Detalle de la consulta' }} />
    </Stack>
  );
}
