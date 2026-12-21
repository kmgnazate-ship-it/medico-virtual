/**
 * LAYOUT RAÍZ: carga las fuentes griegas y decide qué pantallas existen según haya sesión o no.
 * <Stack.Protected guard={...}> solo registra sus pantallas si la condición es verdadera:
 * al cerrar sesión (Salir, inactividad, segundo plano o token vencido) Expo Router lleva solo al login.
 */
import { Cinzel_600SemiBold, Cinzel_700Bold, useFonts } from '@expo-google-fonts/cinzel';
import { Lora_400Regular, Lora_400Regular_Italic, Lora_700Bold } from '@expo-google-fonts/lora';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';

import { PantallaCarga } from '@/module/compartido/componentes/PantallaCarga';
import { SesionProvider, useSesion } from '@/module/cuentas/estado/SesionProvider';

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

/** La fogata de carga se muestra al menos 1,5 s para que se aprecie. */
const TIEMPO_MINIMO_CARGA_MS = 1500;

function Rutas() {
  const { cargando, autenticado } = useSesion();
  const [minimoCumplido, setMinimoCumplido] = useState(false);

  useEffect(() => {
    const espera = setTimeout(() => setMinimoCumplido(true), TIEMPO_MINIMO_CARGA_MS);
    return () => clearTimeout(espera);
  }, []);

  if (cargando || !minimoCumplido) return <PantallaCarga />;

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
  const [fuentesListas, errorFuentes] = useFonts({
    Cinzel_600SemiBold,
    Cinzel_700Bold,
    Lora_400Regular,
    Lora_400Regular_Italic,
    Lora_700Bold,
  });

  useEffect(() => {
    void SplashScreen.hideAsync().catch(() => undefined);
  }, []);

  // Mientras cargan las fuentes se ve la fogata (con la letra del sistema).
  // Si las fuentes fallan, la app sigue con la fuente del sistema.
  if (!fuentesListas && !errorFuentes) return <PantallaCarga conFuentes={false} />;

  return (
    <SesionProvider>
      <StatusBar style="light" />
      <Rutas />
    </SesionProvider>
  );
}
