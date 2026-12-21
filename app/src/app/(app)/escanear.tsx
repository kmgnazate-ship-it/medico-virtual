/**
 * ESCÁNER DE CÓDIGOS QR (recurso nativo: cámara, con permiso).
 * Un QR de Hestia ("hestia:sintoma:fiebre") abre la evaluación de ese síntoma; un enlace se puede
 * abrir en el navegador; cualquier otro texto se puede usar como nota de una consulta nueva.
 */
import { abrirAjustes, abrirExterno } from '@/module/compartido/utilidades/actividadExterna';
import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {Alert, StyleSheet, Text, View} from 'react-native';

import { AparecerSuave } from '@/module/compartido/componentes/AparecerSuave';
import { Boton } from '@/module/compartido/componentes/Boton';
import { Colores, Espacio, Fuentes } from '@/module/compartido/estilos/tema';
import { interpretarQr, type ResultadoQr } from '@/module/consultas/logica/qr';
import { explicarPermiso, recordarAviso, solicitarSinBloqueo } from '@/module/perifericos/logica/permisos';
import { haptico } from '@/module/perifericos/servicios/haptico';

export default function PantallaEscanear() {
  const [permiso, pedirPermiso] = useCameraPermissions();
  const [resultado, setResultado] = useState<ResultadoQr | null>(null);
  const bloqueado = useRef(false); // Evita leer el mismo código muchas veces seguidas.
  const [avisoAceptado, setAvisoAceptado] = useState(false);

  // Aviso en español la primera vez (aunque el permiso ya esté concedido).
  useEffect(() => {
    if (!permiso?.granted) return;
    const aviso = recordarAviso('camara');
    void aviso.avisoVisto!().then(async (visto) => {
      if (visto) return setAvisoAceptado(true);
      if (await explicarPermiso('camara')) {
        await aviso.marcarAvisoVisto!();
        setAvisoAceptado(true);
      } else {
        router.back();
      }
    });
  }, [permiso?.granted]);

  const permitirCamara = async () => {
    if (!(await explicarPermiso('camara'))) return;
    await recordarAviso('camara').marcarAvisoVisto!();
    setAvisoAceptado(true);
    await solicitarSinBloqueo(() => pedirPermiso());
  };

  const alEscanear = ({ data }: BarcodeScanningResult) => {
    if (bloqueado.current) return;
    bloqueado.current = true;
    void haptico.exito();
    setResultado(interpretarQr(data));
  };

  const escanearOtro = () => {
    setResultado(null);
    bloqueado.current = false;
  };

  const evaluar = (sintoma?: string, nota?: string) => {
    router.navigate({ pathname: '/evaluar', params: { ...(sintoma ? { sintoma } : {}), ...(nota ? { nota } : {}) } });
  };

  if (!permiso) {
    return <View style={estilos.centro} />;
  }

  if (!permiso.granted) {
    return (
      <View style={[estilos.centro, { padding: Espacio.seis }]}>
        <Text style={estilos.icono}>📷</Text>
        <Text style={estilos.titulo}>Permiso de cámara</Text>
        <Text style={estilos.texto}>
          Hestia necesita la cámara para escanear códigos QR. Solo se usa mientras estás en esta pantalla.
        </Text>
        {permiso.canAskAgain ? (
          <Boton titulo="Permitir cámara" alPresionar={() => void permitirCamara()} />
        ) : (
          <>
            <Text style={estilos.texto}>El permiso está bloqueado. Actívalo en los Ajustes del teléfono.</Text>
            <Boton titulo="Abrir Ajustes" alPresionar={() => void abrirAjustes()} />
          </>
        )}
      </View>
    );
  }

  if (!avisoAceptado) {
    return <View style={estilos.centro} />;
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={resultado ? undefined : alEscanear}
      />
      {/* Marco de enfoque */}
      <View style={estilos.capa} pointerEvents="none">
        <View style={estilos.marco} />
        <Text style={estilos.indicacion}>Apunta la cámara a un código QR</Text>
      </View>

      {resultado ? (
        <AparecerSuave>
          <View style={estilos.panel}>
            {resultado.tipo === 'sintoma' ? (
              <>
                <Text style={estilos.panelTitulo}>Síntoma detectado</Text>
                <Text style={estilos.panelTexto}>
                  {resultado.sintoma.esMayor ? '🔴 ' : '🟢 '}
                  {resultado.sintoma.sintoma}
                </Text>
                <Boton titulo="Evaluar este síntoma" alPresionar={() => evaluar(resultado.sintoma.id)} />
              </>
            ) : null}
            {resultado.tipo === 'url' ? (
              <>
                <Text style={estilos.panelTitulo}>Enlace</Text>
                <Text style={estilos.panelTexto} numberOfLines={2}>
                  {resultado.url}
                </Text>
                <Boton
                  titulo="Abrir en el navegador"
                  alPresionar={() =>
                    Alert.alert('Abrir enlace', `¿Abrir ${resultado.url}?`, [
                      { text: 'Cancelar', style: 'cancel' },
                      { text: 'Abrir', onPress: () => void abrirExterno(resultado.url) },
                    ])
                  }
                />
              </>
            ) : null}
            {resultado.tipo === 'texto' ? (
              <>
                <Text style={estilos.panelTitulo}>Texto leído</Text>
                <Text style={estilos.panelTexto} numberOfLines={4}>
                  {resultado.texto}
                </Text>
                <Boton titulo="Usarlo como nota de una consulta" alPresionar={() => evaluar(undefined, resultado.texto)} />
              </>
            ) : null}
            <Boton titulo="Escanear otro" variante="secundario" alPresionar={escanearOtro} />
          </View>
        </AparecerSuave>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colores.fondo, gap: Espacio.tres },
  icono: { fontSize: 48 },
  titulo: { fontFamily: Fuentes.titulo, fontSize: 22, color: Colores.primario },
  texto: { fontSize: 15, color: Colores.textoSuave, textAlign: 'center', lineHeight: 22 },
  capa: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  marco: { width: 240, height: 240, borderWidth: 4, borderColor: Colores.doradoClaro, borderRadius: 24 },
  indicacion: {
    marginTop: Espacio.cinco,
    color: '#FFFFFF',
    fontFamily: Fuentes.tituloSuave,
    fontSize: 15,
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: Espacio.cuatro,
    paddingVertical: Espacio.dos,
    borderRadius: 16,
    overflow: 'hidden',
  },
  panel: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: Colores.tarjeta,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: Espacio.cinco,
    gap: Espacio.tres,
  },
  panelTitulo: { fontFamily: Fuentes.titulo, fontSize: 18, color: Colores.primario },
  panelTexto: { fontSize: 16, color: Colores.texto },
});
