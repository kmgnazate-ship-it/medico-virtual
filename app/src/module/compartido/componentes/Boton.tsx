import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

import { Colores, Espacio, Fuentes } from '@/module/compartido/estilos/tema';

interface Props {
  titulo: string;
  alPresionar: () => void;
  variante?: 'primario' | 'secundario' | 'peligro';
  cargando?: boolean;
  desactivado?: boolean;
}

/** Botón con efecto al tocar (se encoge un poco) y estado "cargando". */
export function Boton({ titulo, alPresionar, variante = 'primario', cargando, desactivado }: Props) {
  const inactivo = desactivado || cargando;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={alPresionar}
      disabled={inactivo}
      style={({ pressed }) => [
        estilos.base,
        variante === 'primario' && estilos.primario,
        variante === 'secundario' && estilos.secundario,
        variante === 'peligro' && estilos.peligro,
        pressed && estilos.presionado,
        inactivo && estilos.inactivo,
      ]}
    >
      {cargando ? (
        <ActivityIndicator color={variante === 'secundario' ? Colores.primario : '#FFFFFF'} />
      ) : (
        <Text style={[estilos.texto, variante === 'secundario' && estilos.textoSecundario]}>{titulo}</Text>
      )}
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  base: {
    minHeight: 50,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Espacio.cuatro,
    width: '100%',
  },
  primario: { backgroundColor: Colores.primario },
  secundario: { backgroundColor: '#FFFFFF', borderWidth: 1.5, borderColor: Colores.primario },
  peligro: { backgroundColor: Colores.peligro },
  presionado: { transform: [{ scale: 0.97 }], opacity: 0.9 },
  inactivo: { opacity: 0.55 },
  texto: { color: '#FFFFFF', fontSize: 15, fontFamily: Fuentes.titulo, letterSpacing: 0.5 },
  textoSecundario: { color: Colores.primario },
});
