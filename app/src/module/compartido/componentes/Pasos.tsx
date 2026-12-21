import { StyleSheet, Text, View } from 'react-native';

import { Colores, Espacio, Fuentes } from '@/module/compartido/estilos/tema';

/** Indicador de pasos (1 · 2 · 3) como en una reserva de cita. */
export function Pasos({ pasos, actual }: { pasos: string[]; actual: number }) {
  return (
    <View style={estilos.fila}>
      {pasos.map((nombre, indice) => {
        const hecho = indice < actual;
        const activo = indice === actual;
        return (
          <View key={nombre} style={estilos.paso}>
            {indice > 0 ? <View style={[estilos.linea, (hecho || activo) && estilos.lineaActiva]} /> : null}
            <View style={[estilos.circulo, hecho && estilos.circuloHecho, activo && estilos.circuloActivo]}>
              <Text style={[estilos.numero, (hecho || activo) && estilos.numeroActivo]}>{hecho ? '✓' : indice + 1}</Text>
            </View>
            <Text style={[estilos.nombre, activo && estilos.nombreActivo]} numberOfLines={1}>
              {nombre}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const estilos = StyleSheet.create({
  fila: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: Espacio.cuatro },
  paso: { flex: 1, alignItems: 'center' },
  linea: { position: 'absolute', top: 17, right: '55%', width: '90%', height: 3, backgroundColor: Colores.borde },
  lineaActiva: { backgroundColor: Colores.dorado },
  circulo: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: Colores.borde,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circuloActivo: { backgroundColor: Colores.primario, borderColor: Colores.dorado },
  circuloHecho: { backgroundColor: '#E9D3A2', borderColor: '#E9D3A2' },
  numero: { fontWeight: 'bold', color: Colores.textoTenue },
  numeroActivo: { color: '#FFFFFF' },
  nombre: { fontSize: 11, color: Colores.textoTenue, marginTop: 4, fontFamily: Fuentes.tituloSuave },
  nombreActivo: { color: Colores.primario },
});
