/**
 * EVALUAR (CREATE) en 3 pasos:
 *  1. Síntoma: el usuario lo elige (o llega desde un código QR).
 *  2. Tú: hombre o mujer (las preguntas cambian; a un hombre no se le pregunta por embarazo).
 *  3. Preguntas: propias del síntoma + generales, UNA por pantalla, con barra de progreso y voz.
 *  4. Resultado (tras la fogata "analizando"): la fogata encendida, a medias o apagada, casa / médico / emergencia, guía de cuidados, artículos, centro de emergencias
 *     más cercano (GPS) y guardado en la API con notas, foto y ubicación.
 */
import { abrirAjustes, llamar } from '@/module/compartido/utilidades/actividadExterna';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import {Alert, Animated, Pressable, ScrollView, StyleSheet, Switch, Text, View, type ScrollViewInstance} from 'react-native';

import { AparecerSuave } from '@/module/compartido/componentes/AparecerSuave';
import { Boton } from '@/module/compartido/componentes/Boton';
import { BotonVoz } from '@/module/perifericos/componentes/BotonVoz';
import { CampoTexto } from '@/module/compartido/componentes/CampoTexto';
import { CentrosCercanos } from '@/module/perifericos/componentes/CentrosCercanos';
import { Fogata } from '@/module/compartido/componentes/Fogata';
import { GuiaArticulos } from '@/module/articulos/componentes/GuiaArticulos';
import { Meandro } from '@/module/compartido/componentes/Meandro';
import { MensajeError } from '@/module/compartido/componentes/MensajeError';
import { Pasos } from '@/module/compartido/componentes/Pasos';
import { SelectorFoto } from '@/module/perifericos/componentes/SelectorFoto';
import { Colores, Espacio, Fuentes } from '@/module/compartido/estilos/tema';
import { mensajeDeError } from '@/module/compartido/utilidades/errores';
import { servicioConsultas } from '@/module/consultas/servicios/servicioConsultasHttp';
import { SINTOMAS_CATALOGO, type SintomaCatalogo } from '@/module/consultas/logica/sintomasData';
import {
  evaluarTriaje,
  fogataDeNivel,
  MENSAJE_FOGATA,
  preguntasPara,
  respuestasParaGuardar,
  todasRespondidas,
  type NivelTriaje,
  type Respuestas,
  type Sexo,
} from '@/module/consultas/logica/triaje';
import { haptico } from '@/module/perifericos/servicios/haptico';
import { ErrorPeriferico } from '@/module/perifericos/logica/permisos';
import { obtenerPosicionActual, posicionSiHayPermiso, type PuntoGps } from '@/module/perifericos/servicios/ubicacion';

const PASOS = ['Síntoma', 'Tú', 'Preguntas', 'Resultado'];
const TIEMPO_ANALISIS_MS = 900;

const ESTILO_NIVEL: Record<NivelTriaje, { fondo: string; borde: string }> = {
  emergencia: { fondo: Colores.peligroFondo, borde: Colores.peligro },
  medico: { fondo: Colores.avisoFondo, borde: Colores.aviso },
  casa: { fondo: Colores.exitoFondo, borde: Colores.exito },
};

export default function PantallaEvaluar() {
  const parametros = useLocalSearchParams<{ sintoma?: string; nota?: string }>();
  const desplazamiento = useRef<ScrollViewInstance>(null);
  const progreso = useRef(new Animated.Value(0)).current;
  const [paso, setPaso] = useState(0);
  const [sintoma, setSintoma] = useState<SintomaCatalogo | null>(null);
  const [sexo, setSexo] = useState<Sexo | null>(null);
  const [analizando, setAnalizando] = useState(false);
  const [respuestas, setRespuestas] = useState<Respuestas>({});
  const [preguntaActual, setPreguntaActual] = useState(0);
  const [notas, setNotas] = useState('');
  const [foto, setFoto] = useState('');
  const [usarGps, setUsarGps] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [avisoGps, setAvisoGps] = useState<{ texto: string; ajustes: boolean } | null>(null);
  // Ubicación leída por adelantado (si el permiso ya estaba dado) para que "Guardar" sea inmediato.
  const [puntoPrevio, setPuntoPrevio] = useState<PuntoGps | null>(null);

  // Las preguntas cambian según el síntoma y el sexo.
  const preguntas = useMemo(() => (sintoma && sexo ? preguntasPara(sintoma.id, sexo) : []), [sintoma, sexo]);
  const TOTAL = Math.max(preguntas.length, 1);
  const resultado = useMemo(
    () => (sintoma ? evaluarTriaje(sintoma, respuestas, preguntas) : null),
    [sintoma, respuestas, preguntas],
  );
  const respondidas = preguntas.filter((p) => typeof respuestas[p.id] === 'boolean').length;
  const enResumen = preguntaActual >= TOTAL;

  // Barra de progreso animada.
  useEffect(() => {
    Animated.timing(progreso, { toValue: respondidas / TOTAL, duration: 300, useNativeDriver: false }).start();
  }, [respondidas, progreso, TOTAL]);

  const irA = (nuevo: number) => {
    setPaso(nuevo);
    desplazamiento.current?.scrollTo({ y: 0, animated: true });
  };

  const elegirSintoma = (item: SintomaCatalogo) => {
    void haptico.toque();
    setSintoma(item);
    setRespuestas({});
    setPreguntaActual(0);
    irA(1);
  };

  const elegirSexo = (valor: Sexo) => {
    void haptico.toque();
    setSexo(valor);
    setRespuestas({});
    setPreguntaActual(0);
    irA(2);
  };

  // Al llegar al resultado se adelanta la lectura del GPS (sin mostrar avisos).
  useEffect(() => {
    if (paso !== 3 || !usarGps || puntoPrevio) return;
    let activo = true;
    void posicionSiHayPermiso().then((punto) => activo && punto && setPuntoPrevio(punto));
    return () => {
      activo = false;
    };
  }, [paso, usarGps, puntoPrevio]);

  // Llegada desde el escáner QR: síntoma y/o nota ya elegidos.
  useEffect(() => {
    if (parametros.nota) setNotas(String(parametros.nota).slice(0, 500));
    const desdeQr = SINTOMAS_CATALOGO.find((s) => s.id === parametros.sintoma);
    if (desdeQr) elegirSintoma(desdeQr);
    if (parametros.sintoma || parametros.nota) router.setParams({ sintoma: undefined, nota: undefined });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [parametros.sintoma, parametros.nota]);

  const reiniciar = () => {
    setSintoma(null);
    setRespuestas({});
    setPreguntaActual(0);
    setNotas('');
    setFoto('');
    setPuntoPrevio(null);
    setError(null);
    setAvisoGps(null);
    irA(0);
  };

  /** Responde y pasa sola a la siguiente pregunta. */
  const responder = (id: string, valor: boolean) => {
    if (valor) void haptico.aviso();
    else void haptico.toque();
    setRespuestas((r) => ({ ...r, [id]: valor }));
    setTimeout(() => setPreguntaActual((i) => i + 1), 280);
  };

  const verResultado = () => {
    if (!sintoma) return;
    const evaluado = evaluarTriaje(sintoma, respuestas, preguntas);
    // Pequeña pausa con la fogata "analizando" antes de mostrar el resultado.
    setAnalizando(true);
    irA(3);
    setTimeout(() => {
      setAnalizando(false);
      if (evaluado.nivel === 'casa') void haptico.exito();
      else void haptico.aviso();
      if (evaluado.nivel === 'emergencia') {
        Alert.alert('🚨 Busca ayuda ahora', 'Llama al 911 o acude a emergencias de inmediato.', [
          { text: 'Llamar al 911', onPress: () => void llamar('911') },
          { text: 'Entendido' },
        ]);
      }
    }, TIEMPO_ANALISIS_MS);
  };

  /** Intenta leer el GPS; si no se puede, la consulta se guarda igual (sin coordenadas). */
  const leerGps = async (): Promise<PuntoGps | null> => {
    if (!usarGps) return null;
    if (puntoPrevio) return puntoPrevio;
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
        triaje: respuestasParaGuardar(respuestas, preguntas, sexo ?? undefined),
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

  const pregunta = preguntas[Math.min(preguntaActual, preguntas.length - 1)];

  return (
    <ScrollView ref={desplazamiento} contentContainerStyle={estilos.contenedor} keyboardShouldPersistTaps="handled">
      <Pasos pasos={PASOS} actual={paso} />

      {/* ---------------- PASO 1: SÍNTOMA ---------------- */}
      {paso === 0 ? (
        <AparecerSuave key="paso-0">
          <Text style={estilos.titulo}>¿Qué sientes hoy?</Text>
          <Text style={estilos.subtitulo}>Elige tu síntoma y te haré unas preguntas rápidas.</Text>
          <Pressable
            onPress={() => {
              void haptico.toque();
              router.push('/escanear');
            }}
            style={({ pressed }) => [estilos.qr, pressed && estilos.presionado]}
          >
            <Text style={estilos.qrIcono}>▦</Text>
            <View style={{ flex: 1 }}>
              <Text style={estilos.qrTitulo}>Escanear código QR</Text>
              <Text style={estilos.qrTexto}>Lee el código de un afiche o receta de Hestia.</Text>
            </View>
            <Text style={estilos.flecha}>›</Text>
          </Pressable>
          <View style={estilos.lista}>
            {SINTOMAS_CATALOGO.map((item, indice) => (
              <AparecerSuave key={item.id} retraso={indice * 50}>
                <Pressable
                  onPress={() => elegirSintoma(item)}
                  style={({ pressed }) => [estilos.chip, pressed && estilos.presionado]}
                >
                  <View style={[estilos.punto, { backgroundColor: item.esMayor ? Colores.peligro : Colores.exito }]} />
                  <View style={{ flex: 1 }}>
                    <Text style={estilos.chipTexto}>{item.sintoma}</Text>
                    <Text style={estilos.chipSub}>{item.especialidad}</Text>
                  </View>
                  <Text style={estilos.flecha}>›</Text>
                </Pressable>
              </AparecerSuave>
            ))}
          </View>
        </AparecerSuave>
      ) : null}

      {/* ---------------- PASO 2: SOBRE TI ---------------- */}
      {paso === 1 && sintoma ? (
        <AparecerSuave key="paso-sexo">
          <Text style={estilos.titulo}>Cuéntanos sobre ti</Text>
          <Text style={estilos.subtitulo}>Así te hacemos solo las preguntas que te corresponden.</Text>
          <View style={estilos.opcionesGrandes}>
            {(
              [
                { valor: 'mujer', icono: '♀', texto: 'Mujer' },
                { valor: 'hombre', icono: '♂', texto: 'Hombre' },
              ] as const
            ).map((opcion) => (
              <Pressable
                key={opcion.valor}
                onPress={() => elegirSexo(opcion.valor)}
                style={({ pressed }) => [estilos.tarjetaSexo, sexo === opcion.valor && estilos.tarjetaSexoActiva, pressed && estilos.presionado]}
              >
                <Text style={[estilos.iconoSexo, sexo === opcion.valor && { color: '#FFFFFF' }]}>{opcion.icono}</Text>
                <Text style={[estilos.textoSexo, sexo === opcion.valor && { color: '#FFFFFF' }]}>{opcion.texto}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={[estilos.enlace, { marginTop: Espacio.cuatro }]} onPress={() => irA(0)}>
            ‹ Cambiar síntoma
          </Text>
        </AparecerSuave>
      ) : null}

      {/* ---------------- PASO 3: PREGUNTAS (una por pantalla) ---------------- */}
      {paso === 2 && sintoma && sexo && pregunta ? (
        <View>
          <Text style={estilos.subtitulo}>
            Síntoma: <Text style={{ fontFamily: Fuentes.textoNegrita }}>{sintoma.sintoma}</Text>
          </Text>
          <View style={estilos.barra}>
            <Animated.View
              style={[
                estilos.barraRelleno,
                { width: progreso.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) },
              ]}
            />
          </View>
          <Text style={estilos.contador}>
            {enResumen ? 'Revisa tus respuestas' : `Pregunta ${preguntaActual + 1} de ${TOTAL}`}
          </Text>

          {!enResumen ? (
            <AparecerSuave key={pregunta.id}>
              <View style={estilos.tarjetaPregunta}>
                <Meandro piezas={12} />
                <Text style={estilos.preguntaTexto}>{pregunta.texto}</Text>
                <BotonVoz texto={pregunta.texto} etiqueta="🔊 Escuchar pregunta" />
                <View style={estilos.opcionesGrandes}>
                  <Pressable
                    onPress={() => responder(pregunta.id, true)}
                    style={({ pressed }) => [
                      estilos.opcionGrande,
                      estilos.opcionSi,
                      respuestas[pregunta.id] === true && estilos.opcionSiActiva,
                      pressed && estilos.presionado,
                    ]}
                  >
                    <Text style={estilos.opcionIcono}>✔</Text>
                    <Text style={[estilos.opcionGrandeTexto, { color: Colores.peligro }, respuestas[pregunta.id] === true && { color: '#FFFFFF' }]}>
                      Sí
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => responder(pregunta.id, false)}
                    style={({ pressed }) => [
                      estilos.opcionGrande,
                      estilos.opcionNo,
                      respuestas[pregunta.id] === false && estilos.opcionNoActiva,
                      pressed && estilos.presionado,
                    ]}
                  >
                    <Text style={estilos.opcionIcono}>✖</Text>
                    <Text style={[estilos.opcionGrandeTexto, { color: Colores.exito }, respuestas[pregunta.id] === false && { color: '#FFFFFF' }]}>
                      No
                    </Text>
                  </Pressable>
                </View>
              </View>
              <View style={estilos.navegacion}>
                <Text
                  style={estilos.enlace}
                  onPress={() => (preguntaActual === 0 ? irA(1) : setPreguntaActual((i) => i - 1))}
                >
                  ‹ {preguntaActual === 0 ? 'Atrás' : 'Anterior'}
                </Text>
                {typeof respuestas[pregunta.id] === 'boolean' ? (
                  <Text style={estilos.enlace} onPress={() => setPreguntaActual((i) => i + 1)}>
                    Siguiente ›
                  </Text>
                ) : null}
              </View>
            </AparecerSuave>
          ) : (
            <AparecerSuave key="resumen">
              <View style={estilos.tarjetaPregunta}>
                {preguntas.map((p, indice) => (
                  <Pressable key={p.id} onPress={() => setPreguntaActual(indice)} style={estilos.filaResumen}>
                    <Text style={estilos.resumenPregunta}>
                      {indice + 1}. {p.texto}
                    </Text>
                    <Text
                      style={[
                        estilos.resumenRespuesta,
                        { backgroundColor: respuestas[p.id] ? Colores.peligro : Colores.exito },
                      ]}
                    >
                      {respuestas[p.id] ? 'Sí' : 'No'}
                    </Text>
                  </Pressable>
                ))}
                <Text style={estilos.nota}>Toca una respuesta para cambiarla.</Text>
              </View>
              <Boton
                titulo="🔥 Ver resultado"
                alPresionar={verResultado}
                desactivado={!todasRespondidas(respuestas, preguntas)}
              />
            </AparecerSuave>
          )}
        </View>
      ) : null}

      {/* ---------------- ANALIZANDO ---------------- */}
      {paso === 3 && analizando ? (
        <AparecerSuave key="analizando">
          <View style={estilos.analizando}>
            <Fogata estado="encendida" tamano={160} />
            <Text style={estilos.analizandoTexto}>Hestia consulta el fuego sagrado…</Text>
          </View>
        </AparecerSuave>
      ) : null}

      {/* ---------------- PASO 4: RESULTADO ---------------- */}
      {paso === 3 && !analizando && sintoma && resultado ? (
        <AparecerSuave key="paso-resultado">
          <View style={estilos.fogataResultado}>
            <Fogata estado={fogataDeNivel(resultado.nivel)} tamano={170} />
            <Text style={estilos.fogataTexto}>{MENSAJE_FOGATA[fogataDeNivel(resultado.nivel)]}</Text>
          </View>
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
            <Text style={estilos.resultadoSub}>Recomendación</Text>
            <Text style={estilos.resultadoTexto}>{sintoma.recomendacion}</Text>
            <BotonVoz
              texto={`${resultado.titulo.slice(resultado.titulo.indexOf(' ') + 1)}. ${resultado.mensaje} ${sintoma.recomendacion}`}
            />
          </View>

          {resultado.nivel !== 'casa' ? <CentrosCercanos /> : null}
          <GuiaArticulos sintoma={sintoma} grave={resultado.nivel !== 'casa'} />

          <View style={estilos.formulario}>
            <Text style={estilos.seccion}>Guardar en mi historial</Text>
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
                <Text style={estilos.gpsTexto}>Para saber dónde registraste la consulta.</Text>
              </View>
              <Switch value={usarGps} onValueChange={setUsarGps} trackColor={{ true: Colores.primario }} />
            </View>
            {avisoGps ? (
              <View style={estilos.avisoGps}>
                <Text style={estilos.avisoGpsTexto}>{avisoGps.texto}</Text>
                {avisoGps.ajustes ? (
                  <Boton titulo="Abrir Ajustes" variante="secundario" alPresionar={() => void abrirAjustes()} />
                ) : null}
              </View>
            ) : null}
            {error ? <MensajeError mensaje={error} alReintentar={() => void guardar()} /> : null}
            <Boton titulo="💾 Guardar en mi historial" alPresionar={() => void guardar()} cargando={guardando} />
            <Boton
              titulo="‹ Cambiar respuestas"
              variante="secundario"
              alPresionar={() => {
                setPreguntaActual(preguntas.length);
                irA(2);
              }}
              desactivado={guardando}
            />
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
  titulo: { fontFamily: Fuentes.titulo, fontSize: 24, color: Colores.texto, marginBottom: Espacio.uno },
  subtitulo: { fontFamily: Fuentes.texto, fontSize: 15, color: Colores.textoSuave, marginBottom: Espacio.cuatro },
  presionado: { transform: [{ scale: 0.97 }], opacity: 0.9 },
  tarjetaSexo: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Espacio.seis,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: Colores.doradoClaro,
    backgroundColor: Colores.tarjeta,
    gap: Espacio.dos,
  },
  tarjetaSexoActiva: { backgroundColor: Colores.primario, borderColor: Colores.dorado },
  iconoSexo: { fontSize: 46, color: Colores.primario },
  textoSexo: { fontFamily: Fuentes.titulo, fontSize: 18, color: Colores.texto },
  analizando: { alignItems: 'center', paddingVertical: Espacio.seis * 2, gap: Espacio.cuatro },
  analizandoTexto: { fontFamily: Fuentes.textoCursiva, fontSize: 17, color: Colores.primario },
  fogataResultado: {
    alignItems: 'center',
    backgroundColor: Colores.texto,
    borderRadius: 20,
    paddingVertical: Espacio.cinco,
    paddingHorizontal: Espacio.cuatro,
    marginBottom: Espacio.cuatro,
    gap: Espacio.tres,
  },
  fogataTexto: { fontFamily: Fuentes.textoNegrita, fontSize: 16, color: Colores.doradoClaro, textAlign: 'center' },
  qr: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Espacio.tres,
    backgroundColor: Colores.primario,
    borderRadius: 16,
    padding: Espacio.cuatro,
    marginBottom: Espacio.cuatro,
  },
  qrIcono: { fontSize: 30, color: Colores.doradoClaro },
  qrTitulo: { fontFamily: Fuentes.titulo, fontSize: 16, color: '#FFFFFF' },
  qrTexto: { fontSize: 12, color: Colores.primarioClaro },
  lista: { gap: 10 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Espacio.tres,
    backgroundColor: Colores.tarjeta,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: Colores.borde,
  },
  punto: { width: 12, height: 12, borderRadius: 6 },
  chipTexto: { fontFamily: Fuentes.textoNegrita, fontSize: 15, color: Colores.texto },
  chipSub: { fontSize: 12, color: Colores.textoTenue, marginTop: 2 },
  flecha: { fontSize: 24, color: Colores.dorado, fontWeight: 'bold' },
  barra: { height: 10, borderRadius: 5, backgroundColor: Colores.borde, overflow: 'hidden' },
  barraRelleno: { height: '100%', backgroundColor: Colores.dorado, borderRadius: 5 },
  contador: { fontFamily: Fuentes.tituloSuave, color: Colores.primario, marginVertical: Espacio.tres, fontSize: 14 },
  tarjetaPregunta: {
    backgroundColor: Colores.tarjeta,
    borderRadius: 18,
    padding: Espacio.cinco,
    gap: Espacio.cuatro,
    borderWidth: 1,
    borderColor: Colores.doradoClaro,
    marginBottom: Espacio.cuatro,
  },
  preguntaTexto: { fontFamily: Fuentes.textoNegrita, fontSize: 20, color: Colores.texto, lineHeight: 28, textAlign: 'center' },
  opcionesGrandes: { flexDirection: 'row', gap: Espacio.tres },
  opcionGrande: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Espacio.cinco,
    borderRadius: 18,
    borderWidth: 2,
    gap: Espacio.uno,
    backgroundColor: '#FFFFFF',
  },
  opcionSi: { borderColor: Colores.peligro },
  opcionNo: { borderColor: Colores.exito },
  opcionSiActiva: { backgroundColor: Colores.peligro },
  opcionNoActiva: { backgroundColor: Colores.exito },
  opcionIcono: { fontSize: 22, color: Colores.textoTenue },
  opcionGrandeTexto: { fontFamily: Fuentes.titulo, fontSize: 22 },
  navegacion: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: Espacio.uno },
  enlace: { color: Colores.primario, fontFamily: Fuentes.tituloSuave, fontSize: 15, paddingVertical: Espacio.dos },
  filaResumen: { flexDirection: 'row', alignItems: 'center', gap: Espacio.dos },
  resumenPregunta: { flex: 1, fontSize: 13, color: Colores.textoSuave },
  resumenRespuesta: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    paddingHorizontal: 12,
    paddingVertical: 3,
    borderRadius: 10,
    overflow: 'hidden',
  },
  nota: { textAlign: 'center', color: Colores.textoTenue, fontSize: 12 },
  resultado: { padding: 18, borderRadius: 16, borderWidth: 2, marginBottom: Espacio.cuatro, gap: Espacio.dos },
  resultadoTitulo: { fontFamily: Fuentes.titulo, fontSize: 20, color: Colores.texto },
  resultadoSintoma: { fontSize: 13, fontWeight: '600', color: Colores.textoSuave },
  resultadoSub: { fontFamily: Fuentes.tituloSuave, fontSize: 13, color: Colores.texto, marginTop: Espacio.uno },
  resultadoTexto: { fontFamily: Fuentes.texto, fontSize: 15, color: Colores.texto, lineHeight: 22 },
  formulario: { backgroundColor: Colores.tarjeta, borderRadius: 14, padding: Espacio.cuatro, gap: Espacio.dos },
  seccion: { fontFamily: Fuentes.titulo, fontSize: 16, color: Colores.primario },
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
