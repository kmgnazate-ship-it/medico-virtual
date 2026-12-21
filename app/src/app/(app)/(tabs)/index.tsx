/** Inicio: saludo, IP del dispositivo (expo-constants) y accesos rápidos. */
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { obtenerIpServidorDesarrollo, obtenerUrlApi } from '@/module/compartido/api/configuracionApi';
import { AparecerSuave } from '@/module/compartido/componentes/AparecerSuave';
import { Boton } from '@/module/compartido/componentes/Boton';
import { BotonVoz } from '@/module/compartido/componentes/BotonVoz';
import { Colores, Espacio } from '@/module/compartido/tema';
import { useSesion } from '@/module/cuentas/SesionProvider';
import { servicioConsultas } from '@/module/consultas/servicios/servicioConsultasHttp';
import { ETIQUETA_URGENCIA, type Consulta } from '@/module/consultas/tipos';
import { formatearFecha } from '@/module/consultas/utilidades/consultaUrl';
import { haptico } from '@/module/perifericos/haptico';
import { textoUltimaConsulta } from '@/module/perifericos/voz';

export default function PantallaInicio() {
  const { usuario } = useSesion();
  const ip = obtenerIpServidorDesarrollo() ?? 'APK (sin servidor de desarrollo)';
  const api = obtenerUrlApi();
  const [ultima, setUltima] = useState<Consulta | null>(null);
  const [cargandoUltima, setCargandoUltima] = useState(true);

  // Cada vez que se abre Inicio se pide la última consulta a la API.
  useFocusEffect(
    useCallback(() => {
      let activo = true;
      setCargandoUltima(true);
      servicioConsultas
        .listar()
        .then((pagina) => activo && setUltima(pagina.results[0] ?? null))
        .catch(() => undefined) // Sin conexión: simplemente no se muestra la tarjeta.
        .finally(() => activo && setCargandoUltima(false));
      return () => {
        activo = false;
      };
    }, []),
  );

  return (
    <ScrollView contentContainerStyle={estilos.contenedor}>
      <AparecerSuave>
        <Text style={estilos.badge}>Asistente de Salud · Hestia v2.0</Text>
        <Text style={estilos.titulo}>Hola{usuario ? `, ${usuario.username}` : ''} 👋</Text>
        <Text style={estilos.subtitulo}>
          Selecciona tus síntomas para recibir orientación rápida en casa o saber cuándo acudir a un médico.
        </Text>
      </AparecerSuave>

      <AparecerSuave retraso={60}>
        <View style={estilos.ultima}>
          <Text style={estilos.ultimaTitulo}>🗂️ Tu última consulta</Text>
          {cargandoUltima && !ultima ? <ActivityIndicator color={Colores.primario} /> : null}
          {!cargandoUltima && !ultima ? (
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
    backgroundColor: '#D1FAE5',
    color: '#065F46',
    paddingHorizontal: Espacio.tres,
    paddingVertical: Espacio.uno,
    borderRadius: 12,
    fontWeight: '700',
    overflow: 'hidden',
  },
  titulo: { fontSize: 30, fontWeight: 'bold', color: Colores.texto, marginTop: Espacio.tres, textAlign: 'center' },
  subtitulo: { fontSize: 15, color: Colores.textoSuave, textAlign: 'center', marginTop: Espacio.dos, marginBottom: Espacio.cuatro },
  banner: { width: '100%', height: 165, borderRadius: 14, marginBottom: Espacio.cuatro, backgroundColor: Colores.primarioClaro },
  ipCard: {
    backgroundColor: Colores.primarioClaro,
    borderWidth: 1,
    borderColor: '#7DD3FC',
    padding: Espacio.tres,
    borderRadius: 10,
    marginBottom: Espacio.cinco,
  },
  ipLabel: { fontSize: 13, fontWeight: '600', color: '#0369A1' },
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
    borderLeftColor: Colores.primario,
    elevation: 2,
  },
  ultimaTitulo: { fontSize: 13, fontWeight: '700', color: Colores.textoTenue, textTransform: 'uppercase' },
  ultimaSintoma: { fontSize: 18, fontWeight: 'bold', color: Colores.texto },
  ultimaTexto: { fontSize: 13, color: Colores.textoSuave },
  ultimaAviso: { fontSize: 14, fontWeight: '700', marginTop: 2 },
  descargo: { fontSize: 12, color: Colores.textoTenue, textAlign: 'center', marginTop: Espacio.cinco },
});
