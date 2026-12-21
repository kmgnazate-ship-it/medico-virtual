/**
 * EVALUAR (CREATE) en 3 pasos, como una reserva de cita:
 *  1. Síntoma: el usuario elige qué siente.
 *  2. Preguntas: responde sí/no a señales de alarma (cuestionario de triaje).
 *  3. Resultado: Hestia indica si puede cuidarse en casa o si DEBE ir al médico (también por voz),
 *     y la consulta se guarda en la API con notas, foto (galería/cámara) y ubicación GPS opcionales.
 */
import { router } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Switch, Text, View, type ScrollViewInstance } from 'react-native';

import { AparecerSuave } from '@/module/compartido/componentes/AparecerSuave';
import { Boton } from '@/module/compartido/componentes/Boton';
import { BotonVoz } from '@/module/compartido/componentes/BotonVoz';
import { CampoTexto } from '@/module/compartido/componentes/CampoTexto';
import { MensajeError } from '@/module/compartido/componentes/MensajeError';
import { Pasos } from '@/module/compartido/componentes/Pasos';
import { SelectorFoto } from '@/module/compartido/componentes/SelectorFoto';
import { Colores, Espacio } from '@/module/compartido/tema';
import { mensajeDeError } from '@/module/compartido/utilidades/errores';
import { servicioConsultas } from '@/module/consultas/servicios/servicioConsultasHttp';
import { SINTOMAS_CATALOGO, type SintomaCatalogo } from '@/module/consultas/sintomasData';
import {
  evaluarTriaje,
  PREGUNTAS_TRIAJE,
  respuestasParaGuardar,
  todasRespondidas,
  type NivelTriaje,
  type Respuestas,
} from '@/module/consultas/triaje';
import { haptico } from '@/module/perifericos/haptico';
import { ErrorPeriferico } from '@/module/perifericos/permisos';
import { obtenerPosicionActual, type PuntoGps } from '@/module/perifericos/ubicacion';

const PASOS = ['Síntoma', 'Preguntas', 'Resultado'];

const ESTILO_NIVEL: Record<NivelTriaje, { fondo: string; borde: string }> = {
  emergencia: { fondo: Colores.peligroFondo, borde: Colores.peligro },
  medico: { fondo: Colores.avisoFondo, borde: Colores.aviso },
  casa: { fondo: Colores.exitoFondo, borde: Colores.exito },
};

export default function PantallaEvaluar() {
  const desplazamiento = useRef<ScrollViewInstance>(null);
  const [paso, setPaso] = useState(0);
  const [sintoma, setSintoma] = useState<SintomaCatalogo | null>(null);
  const [respuestas, setRespuestas] = useState<Respuestas>({});
  const [notas, setNotas] = useState('');
  const [foto, setFoto] = useState('');
  const [usarGps, setUsarGps] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [avisoGps, setAvisoGps] = useState<{ texto: string; ajustes: boolean } | null>(null);

  const resultado = useMemo(() => (sintoma ? evaluarTriaje(sintoma, respuestas) : null), [sintoma, respuestas]);

  const irA = (nuevo: number) => {
    setPaso(nuevo);
    desplazamiento.current?.scrollTo({ y: 0, animated: true });
  };

  const reiniciar = () => {
    setSintoma(null);
    setRespuestas({});
    setNotas('');
    setFoto('');
    setError(null);
    setAvisoGps(null);
    irA(0);
  };

  const elegirSintoma = (item: SintomaCatalogo) => {
    void haptico.toque();
    setSintoma(item);
    setRespuestas({});
    irA(1);
  };

  const responder = (id: string, valor: boolean) => {
    void haptico.toque();
    setRespuestas((r) => ({ ...r, [id]: valor }));
  };

  const verResultado = () => {
    if (!sintoma) return;
    const evaluado = evaluarTriaje(sintoma, respuestas);
    if (evaluado.nivel === 'casa') void haptico.exito();
    else void haptico.aviso();
    if (evaluado.nivel === 'emergencia') {
      Alert.alert('🚨 Busca ayuda ahora', 'Llama al 911 o acude a emergencias de inmediato.', [
        { text: 'Llamar al 911', onPress: () => void Linking.openURL('tel:911') },
        { text: 'Entendido' },
      ]);
    }
    irA(2);
  };

  /** Intenta leer el GPS; si no se puede, la consulta se guarda igual (sin coordenadas). */
  const leerGps = async (): Promise<PuntoGps | null> => {
    if (!usarGps) return null;
    try {
      return await obtenerPosicionActual();
    } catch (fallo) {
      setAvisoGps({ texto: mensajeDeError(fallo), ajustes: fallo instanceof ErrorPeriferico && fallo.irAAjustes });
      return null;
    }
  };

  const guardar = async () => {
    if (!sintoma || !resultado) return;
    if (notas.trim().length > 500) {
      setError('Las notas admiten máximo 500 caracteres.');
      return;
    }
    setGuardando(true);
    setError(null);
    setAvisoGps(null);
    try {
      const punto = await leerGps();
      const consulta = await servicioConsultas.crear({
        sintoma: sintoma.sintoma,
        especialidad: sintoma.especialidad,
        urgencia: resultado.urgencia,
        es_mayor: resultado.esMayor,
        recomendacion: `${resultado.mensaje}\n\n${sintoma.recomendacion}`,
        notas: notas.trim(),
        triaje: respuestasParaGuardar(respuestas),
        foto,
        latitud: punto?.latitud ?? null,
        longitud: punto?.longitud ?? null,
      });
      void haptico.exito();
      Alert.alert(
        '✅ Consulta guardada',
        [punto ? 'Con tu ubicación.' : 'Sin ubicación.', foto ? 'Con foto.' : ''].filter(Boolean).join(' '),
        [
          { text: 'Nueva evaluación', onPress: reiniciar },
          {
            text: 'Ver detalle',
            onPress: () => {
              reiniciar();
              router.push(`/consulta/${consulta.id}`);
            },
          },
        ],
      );
    } catch (fallo) {
      setError(mensajeDeError(fallo));
      void haptico.error();
    } finally {
      setGuardando(false);
    }
  };

  return (
    <ScrollView ref={desplazamiento} contentContainerStyle={estilos.contenedor} keyboardShouldPersistTaps="handled">
      <Pasos pasos={PASOS} actual={paso} />

      {paso === 0 ? (
        <AparecerSuave key="paso-0">
          <Text style={estilos.titulo}>¿Qué síntoma sientes hoy?</Text>
          <Text style={estilos.subtitulo}>Elige una opción y te haremos unas preguntas rápidas.</Text>
          <View style={estilos.lista}>
            {SINTOMAS_CATALOGO.map((item, indice) => (
              <AparecerSuave key={item.id} retraso={indice * 50}>
                <Pressable
                  onPress={() => elegirSintoma(item)}
                  style={({ pressed }) => [estilos.chip, pressed && estilos.chipPresionado]}
                >
                  <Text style={estilos.chipTexto}>
                    {item.esMayor ? '🔴 ' : '🟢 '}
                    {item.sintoma}
                  </Text>
                  <Text style={estilos.chipFlecha}>›</Text>
                </Pressable>
              </AparecerSuave>
            ))}
          </View>
        </AparecerSuave>
      ) : null}

      {paso === 1 && sintoma ? (
        <AparecerSuave key="paso-1">
          <Text style={estilos.titulo}>Responde estas preguntas</Text>
          <Text style={estilos.subtitulo}>
            Síntoma: <Text style={{ fontWeight: 'bold' }}>{sintoma.sintoma}</Text>
          </Text>
          {PREGUNTAS_TRIAJE.map((pregunta, indice) => (
            <AparecerSuave key={pregunta.id} retraso={indice * 40}>
              <View style={estilos.pregunta}>
                <Text style={estilos.preguntaTexto}>
                  {indice + 1}. {pregunta.texto}
                </Text>
                <View style={estilos.opciones}>
                  {[
                    { valor: true, texto: 'Sí' },
                    { valor: false, texto: 'No' },
                  ].map((opcion) => {
                    const activa = respuestas[pregunta.id] === opcion.valor;
                    return (
                      <Pressable
                        key={opcion.texto}
                        onPress={() => responder(pregunta.id, opcion.valor)}
                        style={[
                          estilos.opcion,
                          activa && (opcion.valor ? estilos.opcionSi : estilos.opcionNo),
                        ]}
                      >
                        <Text style={[estilos.opcionTexto, activa && estilos.opcionTextoActiva]}>{opcion.texto}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </AparecerSuave>
          ))}
          <View style={estilos.botones}>
            <Boton
              titulo="Ver resultado"
              alPresionar={verResultado}
              desactivado={!todasRespondidas(respuestas)}
            />
            {!todasRespondidas(respuestas) ? (
              <Text style={estilos.nota}>Responde todas las preguntas para continuar.</Text>
            ) : null}
            <Boton titulo="‹ Cambiar síntoma" variante="secundario" alPresionar={() => irA(0)} />
          </View>
        </AparecerSuave>
      ) : null}

      {paso === 2 && sintoma && resultado ? (
        <AparecerSuave key="paso-2">
          <View
            style={[
              estilos.resultado,
              { backgroundColor: ESTILO_NIVEL[resultado.nivel].fondo, borderColor: ESTILO_NIVEL[resultado.nivel].borde },
            ]}
          >
            <Text style={estilos.resultadoTitulo}>{resultado.titulo}</Text>
            <Text style={estilos.resultadoSintoma}>
              {sintoma.sintoma} · {sintoma.especialidad}
            </Text>
            <Text style={estilos.resultadoTexto}>{resultado.mensaje}</Text>
            <Text style={estilos.resultadoSub}>Recomendación:</Text>
            <Text style={estilos.resultadoTexto}>{sintoma.recomendacion}</Text>
            <BotonVoz texto={`${resultado.titulo.slice(resultado.titulo.indexOf(' ') + 1)}. ${resultado.mensaje} ${sintoma.recomendacion}`} />
            {resultado.nivel === 'emergencia' ? (
              <Boton titulo="📞 Llamar al 911" variante="peligro" alPresionar={() => void Linking.openURL('tel:911')} />
            ) : null}
          </View>

          <View style={estilos.formulario}>
            <CampoTexto
              etiqueta="Notas (opcional)"
              placeholder="Ej.: empezó ayer en la noche"
              value={notas}
              onChangeText={setNotas}
              maxLength={500}
              multiline
              autoCapitalize="sentences"
              autoCorrect
            />
            <SelectorFoto foto={foto} alCambiar={setFoto} desactivado={guardando} />
            <View style={estilos.filaGps}>
              <View style={{ flex: 1 }}>
                <Text style={estilos.gpsTitulo}>📍 Guardar mi ubicación (GPS)</Text>
                <Text style={estilos.gpsTexto}>Para ubicar el centro de salud más cercano.</Text>
              </View>
              <Switch value={usarGps} onValueChange={setUsarGps} trackColor={{ true: Colores.primario }} />
            </View>
            {avisoGps ? (
              <View style={estilos.avisoGps}>
                <Text style={estilos.avisoGpsTexto}>{avisoGps.texto}</Text>
                {avisoGps.ajustes ? (
                  <Boton titulo="Abrir Ajustes" variante="secundario" alPresionar={() => void Linking.openSettings()} />
                ) : null}
              </View>
            ) : null}
            {error ? <MensajeError mensaje={error} alReintentar={() => void guardar()} /> : null}
            <Boton titulo="💾 Guardar en mi historial" alPresionar={() => void guardar()} cargando={guardando} />
            <Boton titulo="‹ Cambiar respuestas" variante="secundario" alPresionar={() => irA(1)} desactivado={guardando} />
          </View>
          <Text style={estilos.descargo}>
            Hestia brinda orientación general y no reemplaza a un profesional de la salud.
          </Text>
        </AparecerSuave>
      ) : null}
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flexGrow: 1, padding: Espacio.cinco, backgroundColor: Colores.fondo },
  titulo: { fontSize: 22, fontWeight: 'bold', color: Colores.texto, marginBottom: Espacio.uno },
  subtitulo: { fontSize: 14, color: Colores.textoSuave, marginBottom: Espacio.cuatro },
  lista: { gap: 10 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: Colores.borde,
  },
  chipPresionado: { borderColor: Colores.primario, transform: [{ scale: 0.98 }] },
  chipTexto: { flex: 1, fontSize: 15, fontWeight: '600', color: '#1E293B' },
  chipFlecha: { fontSize: 22, color: Colores.primario, fontWeight: 'bold' },
  pregunta: { backgroundColor: '#FFFFFF', borderRadius: 14, padding: Espacio.cuatro, marginBottom: Espacio.tres },
  preguntaTexto: { fontSize: 15, color: Colores.texto, fontWeight: '600', marginBottom: Espacio.tres, lineHeight: 21 },
  opciones: { flexDirection: 'row', gap: Espacio.dos },
  opcion: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: Colores.borde,
    alignItems: 'center',
  },
  opcionSi: { backgroundColor: Colores.peligro, borderColor: Colores.peligro },
  opcionNo: { backgroundColor: Colores.exito, borderColor: Colores.exito },
  opcionTexto: { fontWeight: 'bold', color: Colores.textoSuave },
  opcionTextoActiva: { color: '#FFFFFF' },
  botones: { gap: Espacio.tres, marginTop: Espacio.dos },
  nota: { textAlign: 'center', color: Colores.textoTenue, fontSize: 13 },
  resultado: { padding: 18, borderRadius: 14, borderWidth: 2, marginBottom: Espacio.cuatro, gap: Espacio.dos },
  resultadoTitulo: { fontSize: 20, fontWeight: 'bold', color: Colores.texto },
  resultadoSintoma: { fontSize: 13, fontWeight: '600', color: Colores.textoSuave },
  resultadoSub: { fontSize: 13, fontWeight: '700', color: Colores.texto, marginTop: Espacio.uno },
  resultadoTexto: { fontSize: 15, color: '#1E293B', lineHeight: 22 },
  formulario: { backgroundColor: Colores.tarjeta, borderRadius: 14, padding: Espacio.cuatro, gap: Espacio.dos },
  filaGps: { flexDirection: 'row', alignItems: 'center', gap: Espacio.tres, marginVertical: Espacio.dos },
  gpsTitulo: { fontSize: 15, fontWeight: '600', color: Colores.texto },
  gpsTexto: { fontSize: 12, color: Colores.textoTenue },
  avisoGps: {
    backgroundColor: Colores.avisoFondo,
    borderColor: Colores.aviso,
    borderWidth: 1,
    borderRadius: 10,
    padding: Espacio.tres,
    gap: Espacio.dos,
  },
  avisoGpsTexto: { color: Colores.texto, fontSize: 13 },
  descargo: { fontSize: 12, color: Colores.textoTenue, textAlign: 'center', marginTop: Espacio.cuatro },
});
