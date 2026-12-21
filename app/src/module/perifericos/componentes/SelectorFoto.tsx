import { useState } from 'react';
import { abrirAjustes } from '@/module/compartido/utilidades/actividadExterna';
import {ActivityIndicator, Image, StyleSheet, Text, View} from 'react-native';

import { obtenerFoto, type OrigenFoto } from '@/module/perifericos/servicios/fotos';
import { haptico } from '@/module/perifericos/servicios/haptico';
import { ErrorPeriferico } from '@/module/perifericos/logica/permisos';

import { Colores, Espacio } from '@/module/compartido/estilos/tema';
import { mensajeDeError } from '@/module/compartido/utilidades/errores';
import { Boton } from '@/module/compartido/componentes/Boton';

interface Props {
  foto: string;
  alCambiar: (foto: string) => void;
  desactivado?: boolean;
}

/** Elegir una foto de la GALERÍA o tomarla con la CÁMARA (con permiso), verla y quitarla. */
export function SelectorFoto({ foto, alCambiar, desactivado }: Props) {
  const [cargando, setCargando] = useState(false);
  const [aviso, setAviso] = useState<{ texto: string; ajustes: boolean } | null>(null);

  const elegir = async (origen: OrigenFoto) => {
    setAviso(null);
    setCargando(true);
    try {
      const nueva = await obtenerFoto(origen);
      if (nueva) {
        alCambiar(nueva);
        void haptico.exito();
      }
    } catch (error) {
      setAviso({ texto: mensajeDeError(error), ajustes: error instanceof ErrorPeriferico && error.irAAjustes });
      void haptico.error();
    } finally {
      setCargando(false);
    }
  };

  return (
    <View style={estilos.contenedor}>
      <Text style={estilos.titulo}>📷 Foto del síntoma (opcional)</Text>
      <Text style={estilos.ayuda}>Por ejemplo, una erupción, una herida o la receta que te dieron.</Text>
      {cargando ? <ActivityIndicator color={Colores.primario} style={{ marginVertical: Espacio.tres }} /> : null}
      {foto && !cargando ? <Image source={{ uri: foto }} style={estilos.foto} accessibilityLabel="Foto adjunta" /> : null}
      <View style={estilos.fila}>
        <View style={{ flex: 1 }}>
          <Boton titulo="🖼️ Galería" variante="secundario" alPresionar={() => void elegir('galeria')} desactivado={desactivado || cargando} />
        </View>
        <View style={{ flex: 1 }}>
          <Boton titulo="📸 Cámara" variante="secundario" alPresionar={() => void elegir('camara')} desactivado={desactivado || cargando} />
        </View>
      </View>
      {foto ? (
        <Text style={estilos.quitar} onPress={() => alCambiar('')}>
          Quitar foto
        </Text>
      ) : null}
      {aviso ? (
        <View style={estilos.aviso}>
          <Text style={estilos.avisoTexto}>{aviso.texto}</Text>
          {aviso.ajustes ? (
            <Boton titulo="Abrir Ajustes" variante="secundario" alPresionar={() => void abrirAjustes()} />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: { gap: Espacio.dos, marginVertical: Espacio.dos },
  titulo: { fontSize: 15, fontWeight: '600', color: Colores.texto },
  ayuda: { fontSize: 12, color: Colores.textoTenue },
  foto: { width: '100%', height: 200, borderRadius: 12, backgroundColor: Colores.fondo },
  fila: { flexDirection: 'row', gap: Espacio.dos },
  quitar: { color: Colores.peligro, fontWeight: '600', textAlign: 'center', paddingVertical: Espacio.uno },
  aviso: {
    backgroundColor: Colores.avisoFondo,
    borderColor: Colores.aviso,
    borderWidth: 1,
    borderRadius: 10,
    padding: Espacio.tres,
    gap: Espacio.dos,
  },
  avisoTexto: { color: Colores.texto, fontSize: 13 },
});
