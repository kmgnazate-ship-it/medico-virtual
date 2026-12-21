/**
 * DETALLE (READ de una + UPDATE + DELETE): editar urgencia y notas, ver la ubicación en el
 * mapa y eliminar con confirmación. Errores de la API visibles (404 si no es tuya).
 */
import { abrirExterno } from '@/module/compartido/utilidades/actividadExterna';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {ActivityIndicator, Alert, Image, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';

import { ErrorApi } from '@/module/compartido/api/clienteHttp';
import { AparecerSuave } from '@/module/compartido/componentes/AparecerSuave';
import { BotonVoz } from '@/module/perifericos/componentes/BotonVoz';
import { CentrosCercanos } from '@/module/perifericos/componentes/CentrosCercanos';
import { Fogata } from '@/module/compartido/componentes/Fogata';
import { GuiaArticulos } from '@/module/articulos/componentes/GuiaArticulos';
import { Boton } from '@/module/compartido/componentes/Boton';
import { CampoTexto } from '@/module/compartido/componentes/CampoTexto';
import { MensajeError } from '@/module/compartido/componentes/MensajeError';
import { SelectorFoto } from '@/module/perifericos/componentes/SelectorFoto';
import { Colores, Espacio, Fuentes } from '@/module/compartido/estilos/tema';
import { mensajeDeError } from '@/module/compartido/utilidades/errores';
import { servicioConsultas } from '@/module/consultas/servicios/servicioConsultasHttp';
import { buscarSintomaPorNombre } from '@/module/consultas/logica/sintomasData';
import { fogataDeUrgencia, MENSAJE_FOGATA } from '@/module/consultas/logica/triaje';
import { ETIQUETA_URGENCIA, type Consulta, type Urgencia } from '@/module/consultas/logica/tipos';
import { enlaceMapa, formatearFecha } from '@/module/consultas/logica/consultaUrl';
import { esquemaEdicion } from '@/module/consultas/logica/esquemaConsulta';
import { validar } from '@/module/cuentas/logica/esquemas';
import { haptico } from '@/module/perifericos/servicios/haptico';
import { textoUltimaConsulta } from '@/module/perifericos/servicios/voz';

const URGENCIAS: Urgencia[] = ['baja', 'media', 'alta'];

export default function PantallaDetalle() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [consulta, setConsulta] = useState<Consulta | null>(null);
  const [urgencia, setUrgencia] = useState<Urgencia>('baja');
  const [notas, setNotas] = useState('');
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [eliminando, setEliminando] = useState(false);
  const [guardandoFoto, setGuardandoFoto] = useState(false);

  const cargar = async () => {
    setCargando(true);
    setError(null);
    try {
      const datos = await servicioConsultas.obtener(String(id));
      setConsulta(datos);
      setUrgencia(datos.urgencia);
      setNotas(datos.notas);
    } catch (fallo) {
      setError(mensajeDeError(fallo));
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    void cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const hayCambios = consulta !== null && (urgencia !== consulta.urgencia || notas.trim() !== consulta.notas);

  const guardar = async () => {
    const resultado = validar(esquemaEdicion, { urgencia, notas });
    if (resultado.errores) {
      setErrores(resultado.errores);
      void haptico.error();
      return;
    }
    setGuardando(true);
    setError(null);
    setErrores({});
    try {
      const actualizada = await servicioConsultas.actualizar(String(id), resultado.datos);
      setConsulta(actualizada);
      setUrgencia(actualizada.urgencia);
      setNotas(actualizada.notas);
      void haptico.exito();
      Alert.alert('✅ Cambios guardados');
    } catch (fallo) {
      if (fallo instanceof ErrorApi && Object.keys(fallo.campos).length > 0) setErrores(fallo.campos);
      else setError(mensajeDeError(fallo));
      void haptico.error();
    } finally {
      setGuardando(false);
    }
  };

  /** Cambiar o quitar la foto se guarda al momento (PATCH solo con la foto). */
  const cambiarFoto = async (nueva: string) => {
    setGuardandoFoto(true);
    setError(null);
    try {
      const actualizada = await servicioConsultas.actualizar(String(id), { foto: nueva });
      setConsulta({ ...actualizada, foto: actualizada.foto ?? nueva });
      void haptico.exito();
    } catch (fallo) {
      setError(mensajeDeError(fallo));
      void haptico.error();
    } finally {
      setGuardandoFoto(false);
    }
  };

  const eliminar = () => {
    void haptico.aviso();
    Alert.alert('Eliminar consulta', 'Esta acción no se puede deshacer. ¿Eliminarla?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          setEliminando(true);
          try {
            await servicioConsultas.eliminar(String(id));
            void haptico.exito();
            router.back();
          } catch (fallo) {
            setError(mensajeDeError(fallo));
            setEliminando(false);
          }
        },
      },
    ]);
  };

  if (cargando) {
    return (
      <View style={estilos.centro}>
        <ActivityIndicator size="large" color={Colores.primario} />
      </View>
    );
  }

  if (!consulta) {
    return (
      <View style={estilos.contenedor}>
        <MensajeError mensaje={error ?? 'No se encontró la consulta.'} alReintentar={() => void cargar()} />
        <Boton titulo="Volver" variante="secundario" alPresionar={() => router.back()} />
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={estilos.contenedor} keyboardShouldPersistTaps="handled">
      <View style={estilos.fogata}>
        <Fogata estado={fogataDeUrgencia(consulta.urgencia)} tamano={120} />
        <Text style={estilos.fogataTexto}>{MENSAJE_FOGATA[fogataDeUrgencia(consulta.urgencia)]}</Text>
      </View>

      <AparecerSuave>
        <View style={[estilos.cabecera, consulta.es_mayor ? estilos.cabeceraAlerta : estilos.cabeceraLeve]}>
          <Text style={estilos.badge}>
            {consulta.es_mayor ? '🚨 SÍNTOMA MAYOR — ACUDE AL DOCTOR' : '✅ SÍNTOMA LEVE — TRATABLE EN CASA'}
          </Text>
          <Text style={estilos.titulo}>{consulta.sintoma}</Text>
          <Text style={estilos.especialidad}>Especialidad: {consulta.especialidad}</Text>
          <Text style={estilos.texto}>{consulta.recomendacion}</Text>
          <Text style={estilos.fecha}>Registrada: {formatearFecha(consulta.creado_en)}</Text>
          <BotonVoz texto={textoUltimaConsulta(consulta).replace('Tu última consulta fue', 'Esta consulta es')} />
        </View>
      </AparecerSuave>

      {consulta.es_mayor ? <CentrosCercanos /> : null}
      {buscarSintomaPorNombre(consulta.sintoma) ? (
        <GuiaArticulos sintoma={buscarSintomaPorNombre(consulta.sintoma)!} grave={consulta.es_mayor} />
      ) : null}

      {Object.keys(consulta.triaje ?? {}).length > 0 ? (
        <View style={estilos.formulario}>
          <Text style={estilos.seccion}>Tus respuestas</Text>
          {Object.entries(consulta.triaje).map(([pregunta, respuesta]) => (
            <View key={pregunta} style={estilos.filaRespuesta}>
              <Text style={estilos.preguntaTexto}>{pregunta}</Text>
              <Text style={[estilos.respuesta, respuesta === 'sí' ? estilos.respuestaSi : estilos.respuestaNo]}>
                {respuesta === 'sí' ? 'Sí' : 'No'}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      <View style={estilos.formulario}>
        {consulta.foto && !guardandoFoto ? (
          <Image source={{ uri: consulta.foto }} style={estilos.fotoGrande} accessibilityLabel="Foto de la consulta" />
        ) : null}
        <SelectorFoto foto="" alCambiar={(nueva) => void cambiarFoto(nueva)} desactivado={guardandoFoto} />
        {consulta.foto ? (
          <Text style={estilos.quitarFoto} onPress={() => void cambiarFoto('')}>
            Quitar foto
          </Text>
        ) : null}
      </View>

      {consulta.latitud !== null && consulta.longitud !== null ? (
        <Pressable
          style={estilos.mapa}
          onPress={() => void abrirExterno(enlaceMapa(consulta.latitud as number, consulta.longitud as number))}
        >
          <Text style={estilos.mapaTitulo}>📍 Ver dónde se registró (Google Maps)</Text>
          <Text style={estilos.mapaTexto}>
            {consulta.latitud.toFixed(5)}, {consulta.longitud.toFixed(5)}
          </Text>
        </Pressable>
      ) : (
        <Text style={estilos.sinGps}>Esta consulta se guardó sin ubicación.</Text>
      )}

      <View style={estilos.formulario}>
        <Text style={estilos.seccion}>Editar consulta</Text>
        <Text style={estilos.etiqueta}>Urgencia</Text>
        <View style={estilos.opciones}>
          {URGENCIAS.map((opcion) => (
            <Pressable
              key={opcion}
              onPress={() => {
                void haptico.toque();
                setUrgencia(opcion);
              }}
              style={[estilos.opcion, urgencia === opcion && estilos.opcionActiva]}
            >
              <Text style={[estilos.opcionTexto, urgencia === opcion && estilos.opcionTextoActivo]}>
                {ETIQUETA_URGENCIA[opcion]}
              </Text>
            </Pressable>
          ))}
        </View>
        {errores.urgencia ? <Text style={estilos.errorCampo}>{errores.urgencia}</Text> : null}
        {urgencia === 'alta' ? (
          <Text style={estilos.nota}>Con urgencia alta la consulta se marca como síntoma mayor.</Text>
        ) : null}
        <CampoTexto
          etiqueta={`Notas (${notas.length}/500)`}
          value={notas}
          onChangeText={(t) => {
            setNotas(t);
            setErrores((e) => ({ ...e, notas: '' }));
          }}
          error={errores.notas}
          multiline
          maxLength={500}
          autoCapitalize="sentences"
          autoCorrect
        />
        {error ? <MensajeError mensaje={error} /> : null}
        <Boton titulo="Guardar cambios" alPresionar={() => void guardar()} cargando={guardando} desactivado={!hayCambios} />
      </View>

      <Boton titulo="🗑️ Eliminar consulta" variante="peligro" alPresionar={eliminar} cargando={eliminando} />
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flexGrow: 1, padding: Espacio.cinco, backgroundColor: Colores.fondo, gap: Espacio.cuatro },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colores.fondo },
  cabecera: { padding: 18, borderRadius: 14, borderWidth: 2 },
  cabeceraLeve: { backgroundColor: Colores.exitoFondo, borderColor: Colores.exito },
  cabeceraAlerta: { backgroundColor: Colores.peligroFondo, borderColor: '#B3261E' },
  badge: { fontSize: 12, fontWeight: '800', marginBottom: 6, color: Colores.texto },
  titulo: { fontFamily: Fuentes.titulo, fontSize: 20, color: Colores.texto, marginBottom: 4 },
  especialidad: { fontSize: 13, fontWeight: '600', color: Colores.textoSuave, marginBottom: 8 },
  texto: { fontSize: 15, color: '#2A1F16', lineHeight: 22 },
  fecha: { fontSize: 12, color: Colores.textoTenue, marginTop: Espacio.dos },
  mapa: { backgroundColor: Colores.primarioClaro, borderRadius: 12, padding: Espacio.cuatro, borderWidth: 1, borderColor: '#E9D3A2' },
  mapaTitulo: { fontWeight: 'bold', color: '#8C3B1E', fontSize: 15 },
  mapaTexto: { color: Colores.texto, fontFamily: 'monospace', marginTop: 2 },
  sinGps: { color: Colores.textoTenue, textAlign: 'center' },
  formulario: { backgroundColor: Colores.tarjeta, borderRadius: 14, padding: Espacio.cuatro },
  seccion: { fontFamily: Fuentes.titulo, fontSize: 17, color: Colores.primario, marginBottom: Espacio.tres },
  etiqueta: { fontSize: 14, fontWeight: '600', color: Colores.texto, marginBottom: Espacio.uno },
  opciones: { flexDirection: 'row', gap: Espacio.dos, marginBottom: Espacio.dos },
  opcion: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colores.borde,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  opcionActiva: { backgroundColor: Colores.primario, borderColor: Colores.primario },
  opcionTexto: { fontWeight: '600', color: Colores.textoSuave },
  opcionTextoActivo: { color: '#FFFFFF' },
  errorCampo: { color: Colores.peligro, fontSize: 13, marginBottom: Espacio.dos },
  nota: { fontSize: 12, color: Colores.aviso, marginBottom: Espacio.dos },
  fogata: { alignItems: 'center', backgroundColor: Colores.texto, borderRadius: 18, padding: Espacio.cuatro, gap: Espacio.dos },
  fogataTexto: { fontFamily: Fuentes.textoNegrita, color: Colores.doradoClaro, textAlign: 'center', fontSize: 14 },
  filaRespuesta: { flexDirection: 'row', alignItems: 'center', gap: Espacio.dos, paddingVertical: 6 },
  preguntaTexto: { flex: 1, fontSize: 13, color: Colores.textoSuave },
  respuesta: { fontWeight: 'bold', paddingHorizontal: 10, paddingVertical: 2, borderRadius: 10, overflow: 'hidden', color: '#FFFFFF' },
  respuestaSi: { backgroundColor: Colores.peligro },
  respuestaNo: { backgroundColor: Colores.exito },
  fotoGrande: { width: '100%', height: 220, borderRadius: 12, backgroundColor: Colores.fondo },
  quitarFoto: { color: Colores.peligro, fontWeight: '600', textAlign: 'center', paddingVertical: Espacio.uno },
});
