import { StyleSheet, View } from 'react-native';

import { Colores } from '@/module/compartido/estilos/tema';

/** Franja decorativa de "meandro" (greca griega) hecha con bordes. */
export function Meandro({ color = Colores.dorado, piezas = 14 }: { color?: string; piezas?: number }) {
  return (
    <View style={estilos.fila} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {Array.from({ length: piezas }, (_, i) => (
        <View key={i} style={[estilos.pieza, i % 2 === 0 ? estilos.arriba : estilos.abajo, { borderColor: color }]} />
      ))}
    </View>
  );
}

const estilos = StyleSheet.create({
  fila: { flexDirection: 'row', justifyContent: 'center', alignSelf: 'stretch', overflow: 'hidden', height: 12 },
  pieza: { width: 14, height: 12, borderLeftWidth: 2.5, borderRightWidth: 2.5, marginHorizontal: -1.25 },
  arriba: { borderTopWidth: 2.5 },
  abajo: { borderBottomWidth: 2.5 },
});
