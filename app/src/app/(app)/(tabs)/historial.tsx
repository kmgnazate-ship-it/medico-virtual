/**
 * HISTORIAL (READ): lista desde la API con búsqueda, filtro por urgencia,
 * deslizar hacia abajo para recargar y carga de más páginas al llegar al final.
 */
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';

import { AparecerSuave } from '@/module/compartido/componentes/AparecerSuave';
import { MensajeError } from '@/module/compartido/componentes/MensajeError';
import { Colores, Espacio, Fuentes } from '@/module/compartido/estilos/tema';
import { useConsultas } from '@/module/consultas/hooks/useConsultas';
import { ETIQUETA_URGENCIA, type Consulta, type Urgencia } from '@/module/consultas/logica/tipos';
import { formatearFecha } from '@/module/consultas/logica/consultaUrl';
import { haptico } from '@/module/perifericos/servicios/haptico';

const FILTROS: (Urgencia | null)[] = [null, 'baja', 'media', 'alta'];
const COLOR_URGENCIA: Record<Urgencia, string> = { baja: Colores.exito, media: Colores.aviso, alta: Colores.peligro };

function TarjetaConsulta({ consulta, indice }: { consulta: Consulta; indice: number }) {
  return (
    <AparecerSuave retraso={Math.min(indice, 8) * 50}>
      <Pressable
        onPress={() => {
          void haptico.toque();
          router.push(`/consulta/${consulta.id}`);
        }}
        style={({ pressed }) => [estilos.tarjeta, pressed && { transform: [{ scale: 0.98 }] }]}
      >
        <View style={[estilos.franja, { backgroundColor: COLOR_URGENCIA[consulta.urgencia] }]} />
        <View style={estilos.cuerpo}>
          <View style={estilos.filaSuperior}>
            <Text style={estilos.especialidad} numberOfLines={1}>
              {consulta.especialidad}
            </Text>
            <Text style={[estilos.urgencia, { color: COLOR_URGENCIA[consulta.urgencia] }]}>
              Urgencia: {ETIQUETA_URGENCIA[consulta.urgencia]}
            </Text>
          </View>
          <Text style={estilos.sintoma}>
            {consulta.es_mayor ? '🔴 ' : '🟢 '}
            {consulta.sintoma}
          </Text>
          {consulta.notas ? (
            <Text style={estilos.notas} numberOfLines={2}>
              📝 {consulta.notas}
            </Text>
          ) : null}
          <Text style={estilos.fecha}>
            {formatearFecha(consulta.creado_en)}
            {consulta.latitud !== null ? '  ·  📍 con ubicación' : ''}
          </Text>
        </View>
      </Pressable>
    </AparecerSuave>
  );
}

export default function PantallaHistorial() {
  const lista = useConsultas();
  const recargarRef = useRef(lista.recargar);
  recargarRef.current = lista.recargar;

  // Al volver a esta pestaña (por ejemplo después de guardar o eliminar) se actualiza la lista.
  useFocusEffect(
    useCallback(() => {
      void recargarRef.current();
    }, []),
  );

  return (
    <View style={estilos.contenedor}>
      <TextInput
        style={estilos.buscador}
        placeholder="Buscar por síntoma, especialidad o nota..."
        placeholderTextColor={Colores.textoTenue}
        value={lista.texto}
        onChangeText={lista.setTexto}
        autoCorrect={false}
      />
      <View style={estilos.filtros}>
        {FILTROS.map((filtro) => {
          const activo = lista.urgencia === filtro;
          return (
            <Pressable
              key={filtro ?? 'todas'}
              onPress={() => {
                void haptico.toque();
                lista.setUrgencia(filtro);
              }}
              style={[estilos.filtro, activo && estilos.filtroActivo]}
            >
              <Text style={[estilos.filtroTexto, activo && estilos.filtroTextoActivo]}>
                {filtro ? ETIQUETA_URGENCIA[filtro] : 'Todas'}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {lista.error ? <MensajeError mensaje={lista.error} alReintentar={() => void lista.recargar()} /> : null}

      {lista.cargando && lista.consultas.length === 0 ? (
        <View style={estilos.centro}>
          <ActivityIndicator size="large" color={Colores.primario} />
          <Text style={estilos.vacio}>Cargando tu historial…</Text>
        </View>
      ) : (
        <FlatList
          data={lista.consultas}
          keyExtractor={(item) => item.id}
          renderItem={({ item, index }) => <TarjetaConsulta consulta={item} indice={index} />}
          contentContainerStyle={{ paddingBottom: 90 }}
          refreshControl={
            <RefreshControl
              refreshing={lista.recargando}
              onRefresh={() => void lista.recargar()}
              colors={[Colores.primario]}
            />
          }
          onEndReached={lista.cargarMas}
          onEndReachedThreshold={0.3}
          ListHeaderComponent={
            lista.total > 0 ? <Text style={estilos.contador}>{lista.total} consulta(s)</Text> : undefined
          }
          ListEmptyComponent={
            lista.error ? undefined : (
              <Text style={estilos.vacio}>
                {lista.texto || lista.urgencia
                  ? 'No hay consultas con esa búsqueda.'
                  : 'Aún no tienes consultas. Evalúa un síntoma para empezar.'}
              </Text>
            )
          }
        />
      )}

      <Pressable
        style={({ pressed }) => [estilos.fab, pressed && { transform: [{ scale: 0.95 }] }]}
        onPress={() => {
          void haptico.toque();
          router.push('/evaluar');
        }}
      >
        <Text style={estilos.fabTexto}>+ Nueva consulta</Text>
      </Pressable>
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: Colores.fondo, padding: Espacio.cuatro },
  buscador: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: Espacio.tres,
    fontSize: 15,
    borderWidth: 1,
    borderColor: Colores.borde,
    color: Colores.texto,
  },
  filtros: { flexDirection: 'row', gap: Espacio.dos, marginVertical: Espacio.tres },
  filtro: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colores.borde,
    backgroundColor: '#FFFFFF',
  },
  filtroActivo: { backgroundColor: Colores.primario, borderColor: Colores.primario },
  filtroTexto: { color: Colores.textoSuave, fontWeight: '600' },
  filtroTextoActivo: { color: '#FFFFFF' },
  contador: { color: Colores.textoTenue, marginBottom: Espacio.dos, fontSize: 13 },
  tarjeta: {
    flexDirection: 'row',
    backgroundColor: Colores.tarjeta,
    borderRadius: 12,
    marginBottom: Espacio.tres,
    overflow: 'hidden',
    elevation: 2,
  },
  franja: { width: 6 },
  cuerpo: { flex: 1, padding: 14 },
  filaSuperior: { flexDirection: 'row', justifyContent: 'space-between', gap: Espacio.dos, marginBottom: 4 },
  especialidad: { flex: 1, color: Colores.primario, fontWeight: 'bold', fontSize: 12, textTransform: 'uppercase' },
  urgencia: { fontSize: 12, fontWeight: '700' },
  sintoma: { fontFamily: Fuentes.textoNegrita, fontSize: 17, color: Colores.texto, marginBottom: 4 },
  notas: { fontSize: 14, color: Colores.textoSuave, marginBottom: 4 },
  fecha: { fontSize: 12, color: Colores.textoTenue },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  vacio: { textAlign: 'center', color: Colores.textoTenue, marginTop: 30, fontSize: 15 },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    backgroundColor: Colores.primario,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 25,
    elevation: 4,
  },
  fabTexto: { color: '#FFFFFF', fontFamily: Fuentes.titulo, fontSize: 15 },
});
