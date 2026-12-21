/** Pestañas inferiores (las mismas de la versión anterior + Perfil). */
import { Tabs } from 'expo-router';
import { Text } from 'react-native';

import { Colores, Fuentes } from '@/module/compartido/estilos/tema';

const icono = (emoji: string) =>
  function Icono({ focused }: { focused: boolean }) {
    return <Text style={{ fontSize: focused ? 22 : 19, opacity: focused ? 1 : 0.7 }}>{emoji}</Text>;
  };

export default function LayoutPestanas() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colores.primario,
        tabBarInactiveTintColor: Colores.textoTenue,
        headerStyle: { backgroundColor: Colores.primario },
        headerTintColor: '#FFFFFF',
        headerTitleStyle: { fontFamily: Fuentes.titulo },
        tabBarLabelStyle: { fontFamily: Fuentes.tituloSuave, fontSize: 11 },
        tabBarStyle: { backgroundColor: Colores.tarjeta, borderTopColor: Colores.doradoClaro, borderTopWidth: 2 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Hestia', tabBarLabel: 'Inicio', tabBarIcon: icono('🏥') }} />
      <Tabs.Screen name="evaluar" options={{ title: 'Evaluar Síntomas', tabBarLabel: 'Evaluar', tabBarIcon: icono('🩺') }} />
      <Tabs.Screen name="historial" options={{ title: 'Mi Historial', tabBarLabel: 'Historial', tabBarIcon: icono('📋') }} />
      <Tabs.Screen name="biblioteca" options={{ title: 'Biblioteca', tabBarLabel: 'Artículos', tabBarIcon: icono('📚') }} />
      <Tabs.Screen name="perfil" options={{ title: 'Mi Perfil', tabBarLabel: 'Perfil', tabBarIcon: icono('👤') }} />
    </Tabs>
  );
}
