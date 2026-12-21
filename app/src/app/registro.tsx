/** Pantalla de registro: valida cada campo y muestra los errores que devuelve Django por campo. */
import { Link } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ErrorApi } from '@/module/compartido/api/clienteHttp';
import { Boton } from '@/module/compartido/componentes/Boton';
import { CampoTexto } from '@/module/compartido/componentes/CampoTexto';
import { MensajeError } from '@/module/compartido/componentes/MensajeError';
import { Meandro } from '@/module/compartido/componentes/Meandro';
import { Colores, Espacio, Fuentes } from '@/module/compartido/estilos/tema';
import { mensajeDeError } from '@/module/compartido/utilidades/errores';
import { esquemaRegistro, validar } from '@/module/cuentas/logica/esquemas';
import { useSesion } from '@/module/cuentas/estado/SesionProvider';
import { haptico } from '@/module/perifericos/servicios/haptico';

type Campo = 'username' | 'email' | 'password' | 'confirmar';

export default function PantallaRegistro() {
  const { registrar } = useSesion();
  const [valores, setValores] = useState<Record<Campo, string>>({
    username: '',
    email: '',
    password: '',
    confirmar: '',
  });
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const cambiar = (campo: Campo, valor: string) => {
    setValores((v) => ({ ...v, [campo]: valor }));
    setErrores((e) => ({ ...e, [campo]: '' }));
  };

  const enviar = async () => {
    const resultado = validar(esquemaRegistro, valores);
    if (resultado.errores) {
      setErrores(resultado.errores);
      void haptico.error();
      return;
    }
    setEnviando(true);
    setErrorGeneral(null);
    try {
      const { username, email, password } = resultado.datos;
      await registrar({ username, email, password });
      void haptico.exito();
    } catch (error) {
      // 400 de Django: se pinta cada mensaje junto a su casilla.
      if (error instanceof ErrorApi && Object.keys(error.campos).length > 0) {
        setErrores(error.campos);
      } else {
        setErrorGeneral(mensajeDeError(error));
      }
      void haptico.error();
    } finally {
      setEnviando(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={estilos.contenedor} keyboardShouldPersistTaps="handled">
        <Text style={estilos.titulo}>Crear cuenta</Text>
        <Meandro />
        <Text style={estilos.subtitulo}>Tu historial de consultas queda privado: solo tú lo ves.</Text>
        <View style={estilos.tarjeta}>
          <CampoTexto
            etiqueta="Usuario"
            placeholder="ej. ariel"
            value={valores.username}
            onChangeText={(t) => cambiar('username', t)}
            error={errores.username}
          />
          <CampoTexto
            etiqueta="Correo"
            placeholder="ej. ariel@correo.com"
            keyboardType="email-address"
            value={valores.email}
            onChangeText={(t) => cambiar('email', t)}
            error={errores.email}
          />
          <CampoTexto
            etiqueta="Contraseña (mínimo 8 caracteres)"
            value={valores.password}
            onChangeText={(t) => cambiar('password', t)}
            error={errores.password}
            secreto
          />
          <CampoTexto
            etiqueta="Repetir contraseña"
            value={valores.confirmar}
            onChangeText={(t) => cambiar('confirmar', t)}
            error={errores.confirmar}
            secreto
          />
          {errorGeneral ? <MensajeError mensaje={errorGeneral} /> : null}
          <Boton titulo="Registrarme" alPresionar={() => void enviar()} cargando={enviando} />
        </View>
        <Link href="/login" style={estilos.enlace}>
          ¿Ya tienes cuenta? <Text style={estilos.enlaceFuerte}>Inicia sesión</Text>
        </Link>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flexGrow: 1, justifyContent: 'center', padding: Espacio.cinco, backgroundColor: Colores.fondo },
  titulo: { fontFamily: Fuentes.titulo, fontSize: 28, color: Colores.primario, textAlign: 'center', marginBottom: Espacio.dos },
  subtitulo: { fontSize: 15, color: Colores.textoSuave, textAlign: 'center', marginVertical: Espacio.tres },
  tarjeta: {
    backgroundColor: Colores.tarjeta,
    borderRadius: 18,
    padding: Espacio.cinco,
    elevation: 2,
    borderTopWidth: 4,
    borderTopColor: Colores.dorado,
  },
  enlace: { textAlign: 'center', marginTop: Espacio.cinco, color: Colores.textoSuave, fontSize: 15 },
  enlaceFuerte: { color: Colores.primario, fontFamily: Fuentes.titulo },
});
