import { StyleSheet, Text, View } from 'react-native';

import { Colores, Espacio } from '@/module/compartido/estilos/tema';
import { Boton } from '@/module/compartido/componentes/Boton';

/** Caja de error con botón "Reintentar" (servidor apagado, sin conexión...). */
export function MensajeError({ mensaje, alReintentar }: { mensaje: string; alReintentar?: () => void }) {
  return (
    <View style={estilos.caja}>
      <Text style={estilos.texto}>⚠️ {mensaje}</Text>
      {alReintentar ? <Boton titulo="Reintentar" variante="secundario" alPresionar={alReintentar} /> : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  caja: {
    backgroundColor: Colores.peligroFondo,
    borderColor: Colores.peligro,
    borderWidth: 1,
    borderRadius: 12,
    padding: Espacio.cuatro,
    gap: Espacio.tres,
    marginVertical: Espacio.tres,
  },
  texto: { color: Colores.texto, fontSize: 14, lineHeight: 20 },
});
