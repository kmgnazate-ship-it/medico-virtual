import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { abrirArticulo, servicioArticulos } from '@/module/articulos/servicios/servicioArticulos';
import type { Articulo, SintomaCatalogo } from '@/module/consultas/logica/sintomasData';
import { haptico } from '@/module/perifericos/servicios/haptico';

import { Colores, Espacio, Fuentes } from '@/module/compartido/estilos/tema';

type ArticuloVista = Articulo & { resumen?: string; tipo?: string };

/** Guía de cuidados y artículos del síntoma. Los artículos vienen de la API (tabla en Supabase);
 *  si no hay conexión se muestran los del catálogo local para no dejar al usuario sin información. */
export function GuiaArticulos({ sintoma, grave }: { sintoma: SintomaCatalogo; grave: boolean }) {
  const [articulos, setArticulos] = useState<ArticuloVista[]>(sintoma.articulos);
  const [cargando, setCargando] = useState(true);
  const [desdeServidor, setDesdeServidor] = useState(false);

  useEffect(() => {
    let activo = true;
    setCargando(true);
    servicioArticulos
      .listar({ sintoma: sintoma.id })
      .then((pagina) => {
        if (!activo || pagina.results.length === 0) return;
        setArticulos(
          pagina.results.map((a) => ({ titulo: a.titulo, fuente: a.fuente, url: a.url, resumen: a.resumen, tipo: a.tipo_nombre })),
        );
        setDesdeServidor(true);
      })
      .catch(() => undefined)
      .finally(() => activo && setCargando(false));
    return () => {
      activo = false;
    };
  }, [sintoma]);

  return (
    <View style={estilos.contenedor}>
      <Text style={estilos.titulo}>{grave ? '📜 Mientras llegas a la atención' : '📜 Guía de cuidados en casa'}</Text>
      {sintoma.guia.map((paso, indice) => (
        <View key={paso} style={estilos.paso}>
          <Text style={estilos.numero}>{indice + 1}</Text>
          <Text style={estilos.pasoTexto}>{paso}</Text>
        </View>
      ))}

      <View style={estilos.filaTitulo}>
        <Text style={[estilos.titulo, { marginTop: Espacio.tres }]}>📚 Artículos médicos</Text>
        {cargando ? <ActivityIndicator size="small" color={Colores.dorado} /> : null}
      </View>
      {articulos.map((articulo) => (
        <Pressable
          key={articulo.url + articulo.titulo}
          accessibilityRole="link"
          onPress={() => {
            void haptico.toque();
            void abrirArticulo(articulo.url);
          }}
          style={({ pressed }) => [estilos.articulo, pressed && { opacity: 0.75 }]}
        >
          <View style={{ flex: 1 }}>
            <Text style={estilos.articuloTitulo}>{articulo.titulo}</Text>
            {articulo.resumen ? <Text style={estilos.articuloResumen}>{articulo.resumen}</Text> : null}
            <Text style={estilos.articuloFuente}>
              {articulo.fuente}
              {articulo.tipo ? ` · ${articulo.tipo}` : ''}
            </Text>
          </View>
          <Text style={estilos.flecha}>↗</Text>
        </Pressable>
      ))}
      <Text style={estilos.nota}>
        {desdeServidor ? 'Biblioteca de Hestia. ' : ''}Información general de fuentes confiables. No reemplaza la consulta médica.
      </Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    backgroundColor: Colores.tarjeta,
    borderRadius: 14,
    padding: Espacio.cuatro,
    gap: Espacio.dos,
    borderWidth: 1,
    borderColor: Colores.borde,
    marginBottom: Espacio.cuatro,
  },
  filaTitulo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  titulo: { fontFamily: Fuentes.titulo, fontSize: 16, color: Colores.primario, marginBottom: Espacio.uno },
  paso: { flexDirection: 'row', gap: Espacio.tres, alignItems: 'flex-start' },
  numero: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colores.doradoClaro,
    color: Colores.primarioOscuro,
    textAlign: 'center',
    lineHeight: 24,
    fontWeight: 'bold',
    overflow: 'hidden',
  },
  pasoTexto: { flex: 1, fontSize: 14, color: Colores.texto, lineHeight: 20 },
  articulo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Espacio.tres,
    backgroundColor: Colores.fondo,
    borderRadius: 10,
    padding: Espacio.tres,
    borderLeftWidth: 4,
    borderLeftColor: Colores.dorado,
  },
  articuloTitulo: { fontFamily: Fuentes.textoNegrita, fontSize: 14, color: Colores.texto },
  articuloResumen: { fontSize: 13, color: Colores.textoSuave, marginTop: 2, lineHeight: 18 },
  articuloFuente: { fontSize: 12, color: Colores.textoTenue, marginTop: 4 },
  flecha: { fontSize: 18, color: Colores.dorado, fontWeight: 'bold' },
  nota: { fontSize: 11, color: Colores.textoTenue, marginTop: Espacio.dos, fontStyle: 'italic' },
});
