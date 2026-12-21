/** Inicio: saludo, IP del dispositivo (expo-constants) y accesos rápidos. */
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { obtenerIpServidorDesarrollo, obtenerUrlApi } from '@/module/compartido/api/configuracionApi';
import { AparecerSuave } from '@/module/compartido/componentes/AparecerSuave';
import { Boton } from '@/module/compartido/componentes/Boton';
import { BotonVoz } from '@/module/perifericos/componentes/BotonVoz';
import { Meandro } from '@/module/compartido/componentes/Meandro';
import { Colores, Espacio, Fuentes } from '@/module/compartido/estilos/tema';
import { useSesion } from '@/module/cuentas/estado/SesionProvider';
import { servicioConsultas } from '@/module/consultas/servicios/servicioConsultasHttp';
import { ETIQUETA_URGENCIA, type Consulta } from '@/module/consultas/logica/tipos';
import { formatearFecha } from '@/module/consultas/logica/consultaUrl';
import { haptico } from '@/module/perifericos/servicios/haptico';
import { textoUltimaConsulta } from '@/module/perifericos/servicios/voz';

export default function PantallaInicio() {
  const { usuario } = useSesion();
  const ip = obtenerIpServidorDesarrollo() ?? 'APK (sin servidor de desarrollo)';
  const api = obtenerUrlApi();
  const [ultima, setUltima] = useState<Consulta | null>(null);
  const [cargandoUltima, setCargandoUltima] = useState(true);
  const [errorUltima, setErrorUltima] = useState(false);

  // Cada vez que se abre Inicio se pide la última consulta a la API.
  useFocusEffect(
    useCallback(() => {
      let activo = true;
      setCargandoUltima(true);
      setErrorUltima(false);
      servicioConsultas
        .listar()
        .then((pagina) => activo && setUltima(pagina.results[0] ?? null))
        .catch(() => activo && setErrorUltima(true)) // Sin conexión: se avisa en la tarjeta.
        .finally(() => activo && setCargandoUltima(false));
      return () => {
        activo = false;
      };
    }, []),
  );

  return (
    <ScrollView contentContainerStyle={estilos.contenedor}>
      <AparecerSuave>
        <Text style={estilos.badge}>🔥 El fuego del hogar cuida tu salud</Text>
        <Text style={estilos.titulo}>Hola{usuario ? `, ${usuario.username}` : ''}</Text>
        <Meandro />
        <Text style={estilos.subtitulo}>
          Selecciona tus síntomas para recibir orientación rápida en casa o saber cuándo acudir a un médico.
        </Text>
      </AparecerSuave>

      <AparecerSuave retraso={60}>
        <View style={estilos.ultima}>
          <Text style={estilos.ultimaTitulo}>🗂️ Tu última consulta</Text>
          {cargandoUltima && !ultima ? <ActivityIndicator color={Colores.primario} /> : null}
          {!cargandoUltima && errorUltima && !ultima ? (
            <Text style={estilos.ultimaTexto}>
              ⚠️ No hay conexión con el servidor. Revisa tu internet o que la API esté encendida.
            </Text>
          ) : null}
          {!cargandoUltima && !errorUltima && !ultima ? (
            <Text style={estilos.ultimaTexto}>Aún no tienes consultas. ¡Evalúa tu primer síntoma!</Text>
          ) : null}
          {ultima ? (
            <>
              <Pressable onPress={() => router.push(`/consulta/${ultima.id}`)}>
                <Text style={estilos.ultimaSintoma}>
                  {ultima.es_mayor ? '🔴 ' : '🟢 '}
                  {ultima.sintoma}
                </Text>
                <Text style={estilos.ultimaTexto}>
                  {formatearFecha(ultima.creado_en)} · Urgencia {ETIQUETA_URGENCIA[ultima.urgencia].toLowerCase()}
                </Text>
                <Text style={[estilos.ultimaAviso, { color: ultima.es_mayor ? Colores.peligro : Colores.exito }]}>
                  {ultima.es_mayor ? 'Debes acudir al médico.' : 'Puedes cuidarte en casa.'}
                </Text>
              </Pressable>
              <BotonVoz texto={textoUltimaConsulta(ultima)} etiqueta="🔊 Escuchar mi última consulta" />
            </>
          ) : null}
        </View>
      </AparecerSuave>

      <AparecerSuave retraso={120}>
        <Image
          source={{ uri: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=600' }}
          style={estilos.banner}
          accessibilityLabel="Médico usando un celular"
        />
        <View style={estilos.ipCard}>
          <Text style={estilos.ipLabel}>📡 IP del dispositivo conectado</Text>
          <Text style={estilos.ipValor}>{ip}</Text>
          <Text style={estilos.apiTexto} numberOfLines={1}>
            API: {api}
          </Text>
        </View>
      </AparecerSuave>

      <AparecerSuave retraso={240}>
        <View style={estilos.botones}>
          <Boton
            titulo="🩺 Evaluar mis síntomas ahora"
            alPresionar={() => {
              void haptico.toque();
              router.push('/evaluar');
            }}
          />
          <Boton
            titulo="▦ Escanear código QR"
            variante="secundario"
            alPresionar={() => {
              void haptico.toque();
              router.push('/escanear');
            }}
          />
          <Boton
            titulo="📋 Ver mi historial"
            variante="secundario"
            alPresionar={() => {
              void haptico.toque();
              router.push('/historial');
            }}
          />
        </View>
        <Text style={estilos.descargo}>
          Hestia brinda orientación general y no reemplaza la atención de un profesional de la salud. En una
          emergencia llama al 911.
        </Text>
      </AparecerSuave>
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flexGrow: 1, padding: Espacio.cinco, backgroundColor: Colores.fondo },
  badge: {
    alignSelf: 'center',
    fontFamily: Fuentes.textoCursiva,
    backgroundColor: '#F3E4C4',
    color: '#6B2C16',
    paddingHorizontal: Espacio.tres,
    paddingVertical: Espacio.uno,
    borderRadius: 12,
    fontWeight: '700',
    overflow: 'hidden',
  },
  titulo: {
    fontFamily: Fuentes.titulo,
    fontSize: 30,
    color: Colores.primario,
    marginTop: Espacio.tres,
    marginBottom: Espacio.dos,
    textAlign: 'center',
  },
  subtitulo: {
    fontFamily: Fuentes.texto,
    fontSize: 15,
    color: Colores.textoSuave,
    textAlign: 'center',
    marginTop: Espacio.tres,
    marginBottom: Espacio.cuatro,
  },
  banner: { width: '100%', height: 165, borderRadius: 14, marginBottom: Espacio.cuatro, backgroundColor: Colores.primarioClaro },
  ipCard: {
    backgroundColor: Colores.primarioClaro,
    borderWidth: 1,
    borderColor: '#E9D3A2',
    padding: Espacio.tres,
    borderRadius: 10,
    marginBottom: Espacio.cinco,
  },
  ipLabel: { fontSize: 13, fontWeight: '600', color: '#8C3B1E' },
  ipValor: { fontSize: 18, fontWeight: 'bold', color: Colores.texto, fontFamily: 'monospace', marginTop: 2 },
  apiTexto: { fontSize: 12, color: Colores.textoTenue, marginTop: 2 },
  botones: { gap: Espacio.tres },
  ultima: {
    backgroundColor: Colores.tarjeta,
    borderRadius: 14,
    padding: Espacio.cuatro,
    marginBottom: Espacio.cuatro,
    gap: Espacio.dos,
    borderLeftWidth: 5,
    borderLeftColor: Colores.dorado,
    elevation: 2,
  },
  ultimaTitulo: { fontFamily: Fuentes.tituloSuave, fontSize: 13, color: Colores.dorado },
  ultimaSintoma: { fontFamily: Fuentes.textoNegrita, fontSize: 18, color: Colores.texto },
  ultimaTexto: { fontSize: 13, color: Colores.textoSuave },
  ultimaAviso: { fontSize: 14, fontWeight: '700', marginTop: 2 },
  descargo: { fontSize: 12, color: Colores.textoTenue, textAlign: 'center', marginTop: Espacio.cinco },
});
