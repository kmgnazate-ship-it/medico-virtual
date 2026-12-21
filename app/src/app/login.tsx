/** Pantalla de inicio de sesión (validación por campo, errores de la API visibles). */
import { Link, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Boton } from '@/module/compartido/componentes/Boton';
import { CampoTexto } from '@/module/compartido/componentes/CampoTexto';
import { MensajeError } from '@/module/compartido/componentes/MensajeError';
import { Colores, Espacio } from '@/module/compartido/tema';
import { mensajeDeError } from '@/module/compartido/utilidades/errores';
import { esquemaLogin, validar } from '@/module/cuentas/esquemas';
import { useSesion } from '@/module/cuentas/SesionProvider';
import { haptico } from '@/module/perifericos/haptico';

export default function PantallaLogin() {
  const { iniciarSesion, motivoCierre, minutosInactividad, cuentasRecientes, intencion, limpiarIntencion, olvidarCuenta } =
    useSesion();
  const [valores, setValores] = useState({
    username: intencion?.tipo === 'cambiar' ? intencion.username : '',
    password: '',
  });

  // "Añadir otra cuenta" desde el Perfil: abre directamente el registro.
  useEffect(() => {
    if (intencion?.tipo === 'nueva') {
      limpiarIntencion();
      router.push('/registro');
    } else if (intencion?.tipo === 'cambiar') {
      limpiarIntencion();
    }
  }, [intencion, limpiarIntencion]);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const cambiar = (campo: 'username' | 'password', valor: string) => {
    setValores((v) => ({ ...v, [campo]: valor }));
    setErrores((e) => ({ ...e, [campo]: '' }));
  };

  const entrar = async () => {
    const resultado = validar(esquemaLogin, valores);
    if (resultado.errores) {
      setErrores(resultado.errores);
      void haptico.error();
      return;
    }
    setEnviando(true);
    setErrorGeneral(null);
    try {
      await iniciarSesion(resultado.datos.username, resultado.datos.password);
      void haptico.exito();
    } catch (error) {
      setErrorGeneral(mensajeDeError(error));
      void haptico.error();
    } finally {
      setEnviando(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={estilos.contenedor} keyboardShouldPersistTaps="handled">
        <View style={estilos.cabecera}>
          <Text style={estilos.logo}>✚</Text>
          <Text style={estilos.titulo}>Hestia</Text>
          <Text style={estilos.subtitulo}>Salud Virtual · Inicia sesión para ver tu historial</Text>
        </View>

        {motivoCierre === 'inactividad' ? (
          <Text style={estilos.aviso}>
            🔒 Tu sesión se cerró tras {minutosInactividad} minutos sin actividad. Vuelve a ingresar.
          </Text>
        ) : null}
        {motivoCierre === 'expirada' ? (
          <Text style={estilos.aviso}>🔒 Tu sesión expiró. Vuelve a ingresar.</Text>
        ) : null}

        {cuentasRecientes.length > 0 ? (
          <View style={estilos.recientes}>
            <Text style={estilos.recientesTitulo}>Cuentas en este teléfono</Text>
            <View style={estilos.recientesLista}>
              {cuentasRecientes.map((cuenta) => {
                const activa = valores.username === cuenta.username;
                return (
                  <Pressable
                    key={cuenta.username}
                    onPress={() => {
                      void haptico.toque();
                      cambiar('username', cuenta.username);
                    }}
                    onLongPress={() => void olvidarCuenta(cuenta.username)}
                    style={[estilos.chipCuenta, activa && estilos.chipCuentaActiva]}
                  >
                    <Text style={[estilos.chipInicial, activa && estilos.chipInicialActiva]}>
                      {cuenta.username.charAt(0).toUpperCase()}
                    </Text>
                    <Text style={[estilos.chipTexto, activa && estilos.chipTextoActivo]}>{cuenta.username}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={estilos.recientesNota}>Toca una cuenta para usarla · mantén presionado para quitarla.</Text>
          </View>
        ) : null}

        <View style={estilos.tarjeta}>
          <CampoTexto
            etiqueta="Usuario"
            placeholder="tu usuario"
            value={valores.username}
            onChangeText={(t) => cambiar('username', t)}
            error={errores.username}
            textContentType="username"
          />
          <CampoTexto
            etiqueta="Contraseña"
            placeholder="tu contraseña"
            value={valores.password}
            onChangeText={(t) => cambiar('password', t)}
            error={errores.password}
            secreto
            textContentType="password"
            onSubmitEditing={() => void entrar()}
          />
          {errorGeneral ? <MensajeError mensaje={errorGeneral} /> : null}
          <Boton titulo="Ingresar" alPresionar={() => void entrar()} cargando={enviando} />
          {enviando ? <Text style={estilos.nota}>Conectando con el servidor…</Text> : null}
        </View>

        <Link href="/registro" style={estilos.enlace}>
          ¿No tienes cuenta? <Text style={estilos.enlaceFuerte}>Regístrate</Text>
        </Link>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flexGrow: 1, justifyContent: 'center', padding: Espacio.cinco, backgroundColor: Colores.fondo },
  cabecera: { alignItems: 'center', marginBottom: Espacio.cinco },
  logo: {
    fontSize: 40,
    color: '#FFFFFF',
    backgroundColor: Colores.primario,
    width: 72,
    height: 72,
    borderRadius: 20,
    textAlign: 'center',
    lineHeight: 72,
    overflow: 'hidden',
  },
  titulo: { fontSize: 32, fontWeight: 'bold', color: Colores.texto, marginTop: Espacio.tres },
  subtitulo: { fontSize: 15, color: Colores.textoSuave, textAlign: 'center', marginTop: Espacio.uno },
  tarjeta: { backgroundColor: Colores.tarjeta, borderRadius: 16, padding: Espacio.cinco, elevation: 2 },
  aviso: {
    backgroundColor: Colores.avisoFondo,
    color: Colores.texto,
    borderColor: Colores.aviso,
    borderWidth: 1,
    borderRadius: 10,
    padding: Espacio.tres,
    marginBottom: Espacio.cuatro,
  },
  nota: { textAlign: 'center', color: Colores.textoTenue, marginTop: Espacio.dos },
  recientes: { marginBottom: Espacio.cuatro },
  recientesTitulo: { fontSize: 14, fontWeight: '700', color: Colores.texto, marginBottom: Espacio.dos },
  recientesLista: { flexDirection: 'row', flexWrap: 'wrap', gap: Espacio.dos },
  chipCuenta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Espacio.dos,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: Colores.borde,
    borderRadius: 24,
    paddingVertical: 6,
    paddingLeft: 6,
    paddingRight: 14,
  },
  chipCuentaActiva: { borderColor: Colores.primario, backgroundColor: Colores.primarioClaro },
  chipInicial: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colores.primarioClaro,
    color: Colores.primario,
    textAlign: 'center',
    lineHeight: 28,
    fontWeight: 'bold',
    overflow: 'hidden',
  },
  chipInicialActiva: { backgroundColor: Colores.primario, color: '#FFFFFF' },
  chipTexto: { color: Colores.textoSuave, fontWeight: '600' },
  chipTextoActivo: { color: Colores.primario },
  recientesNota: { fontSize: 12, color: Colores.textoTenue, marginTop: Espacio.dos },
  enlace: { textAlign: 'center', marginTop: Espacio.cinco, color: Colores.textoSuave, fontSize: 15 },
  enlaceFuerte: { color: Colores.primario, fontWeight: 'bold' },
});
