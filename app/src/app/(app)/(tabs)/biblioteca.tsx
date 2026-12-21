/**
 * BIBLIOTECA: artículos médicos guardados en Supabase (tabla articulos_articulo) y servidos por la API.
 * Búsqueda, filtros por síntoma y tipo, deslizar para recargar, abrir dentro de la app y escuchar el resumen.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';

import { abrirArticulo, servicioArticulos, type ArticuloApi, type TipoArticulo } from '@/module/articulos/servicios/servicioArticulos';
import { AparecerSuave } from '@/module/compartido/componentes/AparecerSuave';
import { BotonVoz } from '@/module/perifericos/componentes/BotonVoz';
import { Meandro } from '@/module/compartido/componentes/Meandro';
import { MensajeError } from '@/module/compartido/componentes/MensajeError';
import { Colores, Espacio, Fuentes } from '@/module/compartido/estilos/tema';
import { mensajeDeError } from '@/module/compartido/utilidades/errores';
import { SINTOMAS_CATALOGO } from '@/module/consultas/logica/sintomasData';
import { haptico } from '@/module/perifericos/servicios/haptico';

const FILTROS_SINTOMA = [
  { id: null, nombre: 'Todos' },
  { id: 'gripe', nombre: 'Gripe' },
  { id: 'estomago', nombre: 'Estómago' },
  { id: 'cabeza', nombre: 'Cabeza' },
  { id: 'fiebre', nombre: 'Fiebre' },
  { id: 'pecho', nombre: 'Pecho' },
  { id: 'abdominal', nombre: 'Abdomen' },
] as const;

const TIPOS: { id: TipoArticulo | null; nombre: string }[] = [
  { id: null, nombre: 'Todo' },
  { id: 'guia', nombre: '📖 Guías' },
  { id: 'investigacion', nombre: '🔬 Investigación' },
];

const esGrave = (sintoma: string) => SINTOMAS_CATALOGO.find((s) => s.id === sintoma)?.esMayor ?? false;

function TarjetaArticulo({ articulo, indice }: { articulo: ArticuloApi; indice: number }) {
  return (
    <AparecerSuave retraso={Math.min(indice, 8) * 50}>
      <View style={estilos.tarjeta}>
        <View style={estilos.filaSuperior}>
          <Text style={[estilos.enfermedad, esGrave(articulo.sintoma) && estilos.enfermedadGrave]}>
            {articulo.enfermedad}
          </Text>
          <Text style={estilos.tipo}>{articulo.tipo === 'investigacion' ? '🔬 Investigación' : '📖 Guía'}</Text>
        </View>
        <Text style={estilos.titulo}>{articulo.titulo}</Text>
        <Text style={estilos.resumen}>{articulo.resumen}</Text>
        <Text style={estilos.fuente}>Fuente: {articulo.fuente}</Text>
        <View style={estilos.acciones}>
          <Pressable
            onPress={() => {
              void haptico.toque();
              void abrirArticulo(articulo.url);
            }}
            style={({ pressed }) => [estilos.leer, pressed && { opacity: 0.85 }]}
            accessibilityRole="link"
          >
            <Text style={estilos.leerTexto}>Leer artículo ↗</Text>
          </Pressable>
          <BotonVoz texto={`${articulo.titulo}. ${articulo.resumen}`} etiqueta="🔊 Resumen" />
        </View>
      </View>
    </AparecerSuave>
  );
}

export default function PantallaBiblioteca() {
  const [texto, setTexto] = useState('');
  const [sintoma, setSintoma] = useState<string | null>(null);
  const [tipo, setTipo] = useState<TipoArticulo | null>(null);
  const [articulos, setArticulos] = useState<ArticuloApi[]>([]);
  const [cargando, setCargando] = useState(true);
  const [recargando, setRecargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const peticionActual = useRef(0);

  const cargar = useCallback(
    async (modo: 'inicial' | 'recarga') => {
      const id = ++peticionActual.current;
      if (modo === 'recarga') setRecargando(true);
      else setCargando(true);
      setError(null);
      try {
        const pagina = await servicioArticulos.listar({ texto, sintoma, tipo });
        if (id === peticionActual.current) setArticulos(pagina.results);
      } catch (fallo) {
        if (id === peticionActual.current) setError(mensajeDeError(fallo));
      } finally {
        if (id === peticionActual.current) {
          setCargando(false);
          setRecargando(false);
        }
      }
    },
    [texto, sintoma, tipo],
  );

  useEffect(() => {
    const espera = setTimeout(() => void cargar('inicial'), 350);
    return () => clearTimeout(espera);
  }, [cargar]);

  return (
    <View style={estilos.contenedor}>
      <FlatList
        data={articulos}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item, index }) => <TarjetaArticulo articulo={item} indice={index} />}
        contentContainerStyle={{ padding: Espacio.cuatro, paddingBottom: 40 }}
        refreshControl={
          <RefreshControl refreshing={recargando} onRefresh={() => void cargar('recarga')} colors={[Colores.primario]} />
        }
        ListHeaderComponent={
          <View style={{ marginBottom: Espacio.tres }}>
            <Text style={estilos.encabezado}>Biblioteca de Hestia</Text>
            <Meandro />
            <Text style={estilos.subtitulo}>
              Lecturas confiables sobre las enfermedades y síntomas de la app.
            </Text>
            <TextInput
              style={estilos.buscador}
              placeholder="Buscar: gripe, migraña, apendicitis..."
              placeholderTextColor={Colores.textoTenue}
              value={texto}
              onChangeText={setTexto}
              autoCorrect={false}
            />
            <FlatList
              horizontal
              data={FILTROS_SINTOMA}
              keyExtractor={(f) => f.nombre}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: Espacio.dos, paddingVertical: Espacio.dos }}
              renderItem={({ item }) => {
                const activo = sintoma === item.id;
                return (
                  <Pressable
                    onPress={() => {
                      void haptico.toque();
                      setSintoma(item.id);
                    }}
                    style={[estilos.filtro, activo && estilos.filtroActivo]}
                  >
                    <Text style={[estilos.filtroTexto, activo && estilos.filtroTextoActivo]}>{item.nombre}</Text>
                  </Pressable>
                );
              }}
            />
            <View style={estilos.tipos}>
              {TIPOS.map((t) => {
                const activo = tipo === t.id;
                return (
                  <Pressable
                    key={t.nombre}
                    onPress={() => {
                      void haptico.toque();
                      setTipo(t.id);
                    }}
                    style={[estilos.tipoBoton, activo && estilos.tipoBotonActivo]}
                  >
                    <Text style={[estilos.tipoTexto, activo && estilos.filtroTextoActivo]}>{t.nombre}</Text>
                  </Pressable>
                );
              })}
            </View>
            {error ? <MensajeError mensaje={error} alReintentar={() => void cargar('inicial')} /> : null}
            {cargando && articulos.length === 0 && !error ? (
              <ActivityIndicator color={Colores.primario} style={{ marginTop: Espacio.cinco }} />
            ) : null}
            {!cargando && !error ? <Text style={estilos.contador}>{articulos.length} artículo(s)</Text> : null}
          </View>
        }
        ListEmptyComponent={
          !cargando && !error ? <Text style={estilos.vacio}>No hay artículos con esa búsqueda.</Text> : undefined
        }
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: Colores.fondo },
  encabezado: { fontFamily: Fuentes.titulo, fontSize: 24, color: Colores.primario, textAlign: 'center', marginBottom: Espacio.dos },
  subtitulo: {
    fontFamily: Fuentes.textoCursiva,
    fontSize: 14,
    color: Colores.textoSuave,
    textAlign: 'center',
    marginVertical: Espacio.tres,
  },
  buscador: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: Espacio.tres,
    fontSize: 15,
    borderWidth: 1,
    borderColor: Colores.borde,
    color: Colores.texto,
  },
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
  tipos: { flexDirection: 'row', gap: Espacio.dos },
  tipoBoton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colores.doradoClaro,
    backgroundColor: Colores.tarjeta,
  },
  tipoBotonActivo: { backgroundColor: Colores.dorado, borderColor: Colores.dorado },
  tipoTexto: { color: Colores.textoSuave, fontWeight: '600', fontSize: 13 },
  contador: { color: Colores.textoTenue, fontSize: 13, marginTop: Espacio.tres },
  tarjeta: {
    backgroundColor: Colores.tarjeta,
    borderRadius: 14,
    padding: Espacio.cuatro,
    marginBottom: Espacio.tres,
    gap: Espacio.dos,
    borderTopWidth: 3,
    borderTopColor: Colores.dorado,
    elevation: 2,
  },
  filaSuperior: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  enfermedad: {
    backgroundColor: Colores.exitoFondo,
    color: Colores.exito,
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 10,
    fontWeight: '700',
    fontSize: 12,
    overflow: 'hidden',
  },
  enfermedadGrave: { backgroundColor: Colores.peligroFondo, color: Colores.peligro },
  tipo: { fontSize: 12, color: Colores.textoTenue },
  titulo: { fontFamily: Fuentes.textoNegrita, fontSize: 17, color: Colores.texto },
  resumen: { fontFamily: Fuentes.texto, fontSize: 14, color: Colores.textoSuave, lineHeight: 20 },
  fuente: { fontSize: 12, color: Colores.textoTenue },
  acciones: { flexDirection: 'row', alignItems: 'center', gap: Espacio.dos, marginTop: Espacio.uno },
  leer: { backgroundColor: Colores.primario, paddingHorizontal: Espacio.cuatro, paddingVertical: Espacio.dos, borderRadius: 20 },
  leerTexto: { color: '#FFFFFF', fontFamily: Fuentes.tituloSuave },
  vacio: { textAlign: 'center', color: Colores.textoTenue, marginTop: 30, fontSize: 15 },
});
