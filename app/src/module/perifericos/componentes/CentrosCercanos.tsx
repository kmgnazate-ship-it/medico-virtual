import { useState } from 'react';
import { abrirAjustes, abrirExterno, llamar } from '@/module/compartido/utilidades/actividadExterna';
import {ActivityIndicator, Pressable, StyleSheet, Text, View} from 'react-native';

import {
  buscarCentrosCercanos,
  enlaces,
  formatearDistancia,
  type CentroSalud,
} from '@/module/perifericos/logica/centrosSalud';
import { haptico } from '@/module/perifericos/servicios/haptico';
import { ErrorPeriferico } from '@/module/perifericos/logica/permisos';
import { obtenerPosicionActual, type PuntoGps } from '@/module/perifericos/servicios/ubicacion';

import { Colores, Espacio, Fuentes } from '@/module/compartido/estilos/tema';
import { mensajeDeError } from '@/module/compartido/utilidades/errores';
import { Boton } from '@/module/compartido/componentes/Boton';

/** Busca con el GPS (si el usuario lo autoriza) los centros de emergencia más cercanos. */
export function CentrosCercanos() {
  const [estado, setEstado] = useState<'inicio' | 'buscando' | 'listo' | 'error'>('inicio');
  const [centros, setCentros] = useState<CentroSalud[]>([]);
  const [origen, setOrigen] = useState<PuntoGps | null>(null);
  const [mensaje, setMensaje] = useState('');
  const [irAAjustes, setIrAAjustes] = useState(false);

  const buscar = async () => {
    void haptico.toque();
    setEstado('buscando');
    setIrAAjustes(false);
    try {
      const punto = await obtenerPosicionActual();
      setOrigen(punto);
      const encontrados = await buscarCentrosCercanos(punto);
      setCentros(encontrados);
      setEstado('listo');
      void haptico.exito();
    } catch (error) {
      setMensaje(mensajeDeError(error));
      setIrAAjustes(error instanceof ErrorPeriferico && error.irAAjustes);
      setEstado('error');
      void haptico.error();
    }
  };

  return (
    <View style={estilos.contenedor}>
      <Text style={estilos.titulo}>🏥 Centro de emergencias más cercano</Text>
      <Text style={estilos.ayuda}>Usa tu ubicación (con tu permiso) para indicarte a dónde ir.</Text>

      {estado === 'inicio' ? <Boton titulo="📍 Buscar cerca de mí" alPresionar={() => void buscar()} /> : null}

      {estado === 'buscando' ? (
        <View style={estilos.cargando}>
          <ActivityIndicator color={Colores.primario} />
          <Text style={estilos.ayuda}>Buscando hospitales cercanos…</Text>
        </View>
      ) : null}

      {estado === 'listo' && centros.length === 0 ? (
        <Text style={estilos.ayuda}>No encontramos hospitales en el mapa cerca de ti.</Text>
      ) : null}

      {estado === 'listo'
        ? centros.map((centro, indice) => (
            <View key={`${centro.nombre}-${indice}`} style={[estilos.centro, indice === 0 && estilos.centroPrincipal]}>
              <View style={{ flex: 1 }}>
                {indice === 0 ? <Text style={estilos.etiqueta}>MÁS CERCANO</Text> : null}
                <Text style={estilos.nombre}>{centro.nombre}</Text>
                <Text style={estilos.detalle}>
                  {formatearDistancia(centro.distanciaKm)}
                  {centro.emergencias ? ' · Atiende emergencias' : ''}
                </Text>
              </View>
              <View style={estilos.acciones}>
                <Pressable
                  style={estilos.accion}
                  onPress={() => void abrirExterno(enlaces.comoLlegar(centro))}
                  accessibilityLabel={`Cómo llegar a ${centro.nombre}`}
                >
                  <Text style={estilos.accionTexto}>🧭 Ir</Text>
                </Pressable>
                {centro.telefono ? (
                  <Pressable
                    style={estilos.accion}
                    onPress={() => void llamar(centro.telefono ?? '')}
                    accessibilityLabel={`Llamar a ${centro.nombre}`}
                  >
                    <Text style={estilos.accionTexto}>📞</Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          ))
        : null}

      {estado === 'error' ? (
        <View style={estilos.aviso}>
          <Text style={estilos.avisoTexto}>{mensaje}</Text>
          {irAAjustes ? (
            <Boton titulo="Abrir Ajustes" variante="secundario" alPresionar={() => void abrirAjustes()} />
          ) : (
            <Boton titulo="Reintentar" variante="secundario" alPresionar={() => void buscar()} />
          )}
        </View>
      ) : null}

      {estado === 'listo' || estado === 'error' ? (
        <Text style={estilos.enlace} onPress={() => void abrirExterno(enlaces.buscarEnMapa(origen))}>
          Ver más hospitales en Google Maps ↗
        </Text>
      ) : null}

      <Boton titulo="📞 Emergencia: llamar al 911" variante="peligro" alPresionar={() => void llamar('911')} />
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    backgroundColor: Colores.tarjeta,
    borderRadius: 14,
    padding: Espacio.cuatro,
    gap: Espacio.dos,
    borderWidth: 1.5,
    borderColor: Colores.peligro,
    marginBottom: Espacio.cuatro,
  },
  titulo: { fontFamily: Fuentes.titulo, fontSize: 16, color: Colores.peligro },
  ayuda: { fontSize: 13, color: Colores.textoSuave },
  cargando: { flexDirection: 'row', gap: Espacio.dos, alignItems: 'center', paddingVertical: Espacio.dos },
  centro: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Espacio.dos,
    padding: Espacio.tres,
    borderRadius: 10,
    backgroundColor: Colores.fondo,
  },
  centroPrincipal: { backgroundColor: Colores.peligroFondo, borderWidth: 1, borderColor: Colores.peligro },
  etiqueta: { fontSize: 10, fontWeight: '800', color: Colores.peligro, letterSpacing: 1 },
  nombre: { fontFamily: Fuentes.textoNegrita, fontSize: 15, color: Colores.texto },
  detalle: { fontSize: 12, color: Colores.textoSuave, marginTop: 2 },
  acciones: { flexDirection: 'row', gap: Espacio.dos },
  accion: {
    backgroundColor: Colores.primario,
    paddingHorizontal: Espacio.tres,
    paddingVertical: Espacio.dos,
    borderRadius: 18,
  },
  accionTexto: { color: '#FFFFFF', fontWeight: 'bold' },
  aviso: {
    backgroundColor: Colores.avisoFondo,
    borderColor: Colores.aviso,
    borderWidth: 1,
    borderRadius: 10,
    padding: Espacio.tres,
    gap: Espacio.dos,
  },
  avisoTexto: { color: Colores.texto, fontSize: 13 },
  enlace: { color: Colores.primario, fontWeight: '700', textAlign: 'center', paddingVertical: Espacio.uno },
});
