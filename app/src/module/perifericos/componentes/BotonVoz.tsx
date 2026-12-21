import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { haptico } from '@/module/perifericos/servicios/haptico';
import { voz } from '@/module/perifericos/servicios/voz';

import { Colores, Espacio } from '@/module/compartido/estilos/tema';

/** Botón que lee un texto en voz alta (toca otra vez para detener). Se calla al salir de la pantalla. */
export function BotonVoz({ texto, etiqueta = '🔊 Escuchar' }: { texto: string; etiqueta?: string }) {
  const [hablando, setHablando] = useState(false);

  useFocusEffect(
    useCallback(
      () => () => {
        void voz.detener();
      },
      [],
    ),
  );

  const alternar = () => {
    void haptico.toque();
    if (hablando) {
      void voz.detener();
      setHablando(false);
      return;
    }
    setHablando(true);
    voz.hablar(texto, () => setHablando(false));
  };

  return (
    <Pressable
      accessibilityRole="button"
      onPress={alternar}
      style={({ pressed }) => [estilos.boton, hablando && estilos.hablando, pressed && { opacity: 0.8 }]}
    >
      <Text style={[estilos.texto, hablando && estilos.textoHablando]}>{hablando ? '⏹️ Detener voz' : etiqueta}</Text>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  boton: {
    alignSelf: 'flex-start',
    paddingVertical: Espacio.dos,
    paddingHorizontal: Espacio.cuatro,
    borderRadius: 20,
    backgroundColor: Colores.primarioClaro,
    borderWidth: 1,
    borderColor: '#E9D3A2',
  },
  hablando: { backgroundColor: Colores.primario, borderColor: Colores.primario },
  texto: { color: '#8C3B1E', fontWeight: '700' },
  textoHablando: { color: '#FFFFFF' },
});
