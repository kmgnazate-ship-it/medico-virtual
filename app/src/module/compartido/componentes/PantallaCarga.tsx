import { StyleSheet, Text, View } from 'react-native';

import { Colores, Fuentes } from '@/module/compartido/estilos/tema';
import { Fogata } from '@/module/compartido/componentes/Fogata';
import { Meandro } from '@/module/compartido/componentes/Meandro';

/** Pantalla de carga: la fogata de Hestia encendiéndose. */
export function PantallaCarga({ mensaje = 'Encendiendo el fuego del hogar…', conFuentes = true }: { mensaje?: string; conFuentes?: boolean }) {
  return (
    <View style={estilos.fondo}>
      <Fogata estado="encendida" tamano={170} />
      <Text style={[estilos.titulo, conFuentes && { fontFamily: Fuentes.titulo }]}>HESTIA</Text>
      <Meandro color={Colores.doradoClaro} piezas={12} />
      <Text style={[estilos.mensaje, conFuentes && { fontFamily: Fuentes.textoCursiva }]}>{mensaje}</Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  fondo: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colores.primario, gap: 10, padding: 24 },
  titulo: { fontSize: 38, letterSpacing: 8, color: Colores.doradoClaro, marginTop: 12, fontWeight: 'bold' },
  mensaje: { color: '#FFFFFF', fontSize: 15, textAlign: 'center', marginTop: 4 },
});
