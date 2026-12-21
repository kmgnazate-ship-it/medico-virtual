/**
 * LAYOUT RAÍZ: decide qué pantallas existen según haya sesión o no.
 * <Stack.Protected guard={...}> solo registra sus pantallas si la condición es verdadera:
 * al cerrar sesión (botón Salir, inactividad o token vencido) Expo Router lleva solo al login.
 */
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';

import { Colores } from '@/module/compartido/tema';
import { SesionProvider, useSesion } from '@/module/cuentas/SesionProvider';

function Rutas() {
  const { cargando, autenticado } = useSesion();

  if (cargando) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colores.fondo }}>
        <ActivityIndicator size="large" color={Colores.primario} />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={autenticado}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
      <Stack.Protected guard={!autenticado}>
        <Stack.Screen name="login" />
        <Stack.Screen name="registro" />
      </Stack.Protected>
    </Stack>
  );
}

export default function LayoutRaiz() {
  return (
    <SesionProvider>
      <StatusBar style="light" />
      <Rutas />
    </SesionProvider>
  );
}
