/** Perfil: datos del usuario, cambiar o añadir cuenta, aviso de inactividad y botón Salir. */
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { obtenerUrlApi } from '@/module/compartido/api/configuracionApi';
import { AparecerSuave } from '@/module/compartido/componentes/AparecerSuave';
import { Boton } from '@/module/compartido/componentes/Boton';
import { MensajeError } from '@/module/compartido/componentes/MensajeError';
import { Meandro } from '@/module/compartido/componentes/Meandro';
import { Colores, Espacio, Fuentes } from '@/module/compartido/estilos/tema';
import { useSesion } from '@/module/cuentas/estado/SesionProvider';
import { haptico } from '@/module/perifericos/servicios/haptico';

export default function PantallaPerfil() {
  const {
    usuario,
    cerrarSesion,
    minutosInactividad,
    segundosSegundoPlano,
    cuentasRecientes,
    cambiarDeCuenta,
    errorUsuario,
    recargarUsuario,
  } = useSesion();
  const otrasCuentas = cuentasRecientes.filter((c) => c.username !== usuario?.username);

  const salir = () => {
    void haptico.aviso();
    Alert.alert('Cerrar sesión', '¿Seguro que quieres salir?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Salir', style: 'destructive', onPress: () => void cerrarSesion() },
    ]);
  };

  const cambiarA = (username: string) => {
    void haptico.toque();
    Alert.alert('Cambiar de cuenta', `Se cerrará tu sesión y podrás entrar como "${username}" con su contraseña.`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Cambiar', onPress: () => void cambiarDeCuenta(username) },
    ]);
  };

  const anadirCuenta = () => {
    void haptico.toque();
    Alert.alert('Añadir otra cuenta', 'Se cerrará tu sesión actual para crear o entrar con otra cuenta.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Continuar', onPress: () => void cambiarDeCuenta() },
    ]);
  };

  return (
    <ScrollView contentContainerStyle={estilos.contenedor}>
      <AparecerSuave>
        <View style={estilos.cabecera}>
          <View style={estilos.avatar}>
            <Text style={estilos.avatarTexto}>{usuario?.username?.charAt(0).toUpperCase() ?? '👤'}</Text>
          </View>
          <Text style={estilos.nombre}>{usuario?.username ?? (errorUsuario ? 'Sin conexión' : 'Cargando…')}</Text>
          <Text style={estilos.correo}>{usuario?.email ?? ''}</Text>
          {usuario?.is_staff ? <Text style={estilos.rol}>Administrador</Text> : null}
          <Meandro />
        </View>
        {errorUsuario && !usuario ? <MensajeError mensaje={errorUsuario} alReintentar={recargarUsuario} /> : null}
      </AparecerSuave>

      <AparecerSuave retraso={100}>
        <View style={estilos.tarjeta}>
          <Text style={estilos.seccion}>Cuentas</Text>
          {otrasCuentas.length > 0 ? (
            otrasCuentas.map((cuenta) => (
              <Pressable
                key={cuenta.username}
                onPress={() => cambiarA(cuenta.username)}
                style={({ pressed }) => [estilos.filaCuenta, pressed && { opacity: 0.7 }]}
              >
                <Text style={estilos.inicial}>{cuenta.username.charAt(0).toUpperCase()}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={estilos.cuentaNombre}>{cuenta.username}</Text>
                  <Text style={estilos.cuentaCorreo}>{cuenta.email}</Text>
                </View>
                <Text style={estilos.cuentaAccion}>Cambiar ›</Text>
              </Pressable>
            ))
          ) : (
            <Text style={estilos.item}>No hay otras cuentas usadas en este teléfono.</Text>
          )}
          <Boton titulo="➕ Añadir otra cuenta" variante="secundario" alPresionar={anadirCuenta} />
        </View>
      </AparecerSuave>

      <AparecerSuave retraso={200}>
        <View style={estilos.tarjeta}>
          <Text style={estilos.seccion}>Seguridad</Text>
          <Text style={estilos.item}>🔐 Tu sesión está protegida con tokens cifrados en el teléfono.</Text>
          <Text style={estilos.item}>⏱️ Se cerrará sola tras {minutosInactividad} minutos sin usar la app.</Text>
          <Text style={estilos.item}>
            📴 Si sales de la app más de {segundosSegundoPlano} segundos, la sesión se cierra y la pantalla se oculta.
          </Text>
          <Text style={estilos.item}>🔒 Solo tú puedes ver y modificar tus consultas.</Text>
          <Text style={estilos.api} numberOfLines={1}>
            Servidor: {obtenerUrlApi()}
          </Text>
        </View>
      </AparecerSuave>

      <Boton titulo="Salir" variante="peligro" alPresionar={salir} />
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flexGrow: 1, padding: Espacio.cinco, backgroundColor: Colores.fondo, gap: Espacio.cuatro },
  cabecera: { alignItems: 'center', gap: Espacio.dos },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 3,
    borderColor: Colores.dorado,
    backgroundColor: Colores.primario,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarTexto: { color: '#FFFFFF', fontSize: 36, fontFamily: Fuentes.titulo },
  nombre: { fontFamily: Fuentes.titulo, fontSize: 24, color: Colores.texto, marginTop: Espacio.dos },
  correo: { fontSize: 15, color: Colores.textoSuave },
  rol: {
    marginTop: Espacio.dos,
    backgroundColor: Colores.avisoFondo,
    color: Colores.aviso,
    paddingHorizontal: Espacio.tres,
    paddingVertical: 2,
    borderRadius: 10,
    fontWeight: '700',
    overflow: 'hidden',
  },
  tarjeta: { width: '100%', backgroundColor: Colores.tarjeta, borderRadius: 14, padding: Espacio.cuatro, gap: Espacio.dos },
  seccion: { fontFamily: Fuentes.titulo, fontSize: 16, color: Colores.primario, marginBottom: Espacio.uno },
  filaCuenta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Espacio.tres,
    paddingVertical: Espacio.dos,
    borderBottomWidth: 1,
    borderBottomColor: Colores.fondo,
  },
  inicial: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colores.primarioClaro,
    color: Colores.primario,
    textAlign: 'center',
    lineHeight: 38,
    fontWeight: 'bold',
    fontSize: 17,
    overflow: 'hidden',
  },
  cuentaNombre: { fontSize: 15, fontWeight: '600', color: Colores.texto },
  cuentaCorreo: { fontSize: 12, color: Colores.textoTenue },
  cuentaAccion: { color: Colores.primario, fontWeight: '600' },
  item: { fontSize: 14, color: Colores.texto, lineHeight: 20 },
  api: { fontSize: 12, color: Colores.textoTenue, marginTop: Espacio.dos },
});
