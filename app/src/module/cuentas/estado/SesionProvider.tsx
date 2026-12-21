/**
 * PROVEEDOR DE SESIÓN (React): comparte con toda la app si hay sesión, quién es el usuario
 * y las acciones de entrar, registrarse y salir. Incluye el CIERRE POR INACTIVIDAD.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AppState, StyleSheet, Text, View } from 'react-native';

import { Colores, Fuentes } from '@/module/compartido/estilos/tema';

import { configurarAutorizacion } from '@/module/compartido/api/clienteHttp';
import { actividadExterna } from '@/module/compartido/utilidades/actividadExterna';

import type { GestorSesion } from '@/module/cuentas/logica/gestorSesion';
import { agregarCuenta, almacenCuentas, type CuentaReciente } from '@/module/cuentas/almacen/cuentasRecientes';
import { marcaSegundoPlano } from '@/module/cuentas/almacen/marcaSegundoPlano';
import {
  crearTemporizadorInactividad,
  excedioSegundoPlano,
  minutosInactividad,
  segundosSegundoPlano,
} from '@/module/cuentas/logica/inactividad';
import { gestorSesion } from '@/module/cuentas/servicios/sesion';
import { servicioCuentasHttp, type DatosRegistro, type Usuario } from '@/module/cuentas/servicios/servicioCuentasHttp';

export type MotivoCierre = 'inactividad' | 'segundoPlano' | 'expirada' | null;
/** Qué quiere hacer el usuario al volver al login: entrar con una cuenta guardada o crear otra. */
export type Intencion = { tipo: 'cambiar'; username: string } | { tipo: 'nueva' } | null;

interface ValorSesion {
  cargando: boolean;
  autenticado: boolean;
  usuario: Usuario | null;
  /** Por qué se cerró la sesión la última vez (para avisar en el login). */
  motivoCierre: MotivoCierre;
  minutosInactividad: number;
  segundosSegundoPlano: number;
  /** Mensaje si no se pudieron cargar los datos del usuario (servidor apagado, sin red). */
  errorUsuario: string | null;
  recargarUsuario(): void;
  /** Cuentas usadas en este teléfono (sin contraseñas). */
  cuentasRecientes: CuentaReciente[];
  intencion: Intencion;
  limpiarIntencion(): void;
  /** Cierra la sesión actual y lleva al login con esa cuenta escrita (o a registrar una nueva). */
  cambiarDeCuenta(username?: string): Promise<void>;
  olvidarCuenta(username: string): Promise<void>;
  iniciarSesion(username: string, password: string): Promise<void>;
  registrar(datos: DatosRegistro): Promise<void>;
  cerrarSesion(): Promise<void>;
}

const Contexto = createContext<ValorSesion | null>(null);

export function SesionProvider({ children, gestor = gestorSesion }: { children: ReactNode; gestor?: GestorSesion }) {
  const [cargando, setCargando] = useState(true);
  const [autenticado, setAutenticado] = useState(false);
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [motivoCierre, setMotivoCierre] = useState<MotivoCierre>(null);
  const [cuentasRecientes, setCuentasRecientes] = useState<CuentaReciente[]>([]);
  const [intencion, setIntencion] = useState<Intencion>(null);
  const [errorUsuario, setErrorUsuario] = useState<string | null>(null);
  const [cubrirPantalla, setCubrirPantalla] = useState(false);
  const [intentoUsuario, setIntentoUsuario] = useState(0);
  const minutos = minutosInactividad();
  const segundosFondo = segundosSegundoPlano();

  const cerrarPor = useCallback(
    async (motivo: MotivoCierre) => {
      setMotivoCierre(motivo);
      setUsuario(null);
      await gestor.cerrar();
    },
    [gestor],
  );

  // Temporizador de inactividad: al vencer, cierra la sesión y borra los tokens.
  const temporizador = useRef(crearTemporizadorInactividad(minutos * 60 * 1000, () => void cerrarPor('inactividad')));

  useEffect(() => {
    configurarAutorizacion({
      obtenerAcceso: () => gestor.obtenerAcceso(),
      renovar: () => gestor.renovar(),
      alSesionExpirada: () => void cerrarPor('expirada'),
    });
    const dejarDeEscuchar = gestor.suscribir(setAutenticado);
    almacenCuentas.leer().then(setCuentasRecientes);
    // Al abrir la app: si estuvo minimizada (o Android la cerró) más del límite, NO se restaura la sesión.
    gestor
      .restaurar()
      .then(async (haySesion) => {
        const salida = await marcaSegundoPlano.leer();
        await marcaSegundoPlano.borrar();
        // Si Android cerró Hestia mientras el usuario estaba en la cámara o la galería, no se bloquea.
        const veniaDeCamara = await actividadExterna.habiaActividadAlArrancar();
        if (haySesion && !veniaDeCamara && excedioSegundoPlano(salida, Date.now(), segundosFondo * 1000)) {
          setMotivoCierre('segundoPlano');
          await gestor.cerrar();
        }
      })
      .finally(() => setCargando(false));
    return () => {
      dejarDeEscuchar();
      configurarAutorizacion(null);
    };
  }, [gestor, cerrarPor, segundosFondo]);

  // Con sesión: se cuenta la inactividad y se cargan los datos del usuario.
  useEffect(() => {
    const control = temporizador.current;
    if (!autenticado) {
      control.detener();
      return;
    }
    control.iniciar();
    setErrorUsuario(null);
    servicioCuentasHttp
      .yo()
      .then((datos) => {
        setUsuario(datos);
        // Recuerda la cuenta en este teléfono para poder volver a ella rápido.
        setCuentasRecientes((lista) => {
          const nueva = agregarCuenta(lista, { username: datos.username, email: datos.email });
          void almacenCuentas.guardar(nueva);
          return nueva;
        });
      })
      .catch((error: unknown) => {
        // Sin red o servidor apagado: la app sigue funcionando y lo avisa.
        setErrorUsuario(error instanceof Error ? error.message : 'No se pudo conectar con el servidor.');
      });

    // SEGURIDAD: si la app pasa a segundo plano más de N segundos, la sesión se cierra sola.
    // Mientras está en segundo plano se tapa el contenido (no se ve en "apps recientes").
    let salida: number | null = null;
    const suscripcion = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') {
        setCubrirPantalla(false);
        actividadExterna.limpiar();
        void marcaSegundoPlano.borrar();
        if (excedioSegundoPlano(salida, Date.now(), segundosFondo * 1000)) {
          salida = null;
          void cerrarPor('segundoPlano');
          return;
        }
        salida = null;
        control.alVolverAlFrente();
      } else {
        // Cámara, galería, mapas, artículos o llamadas: no es "salir de la app".
        if (actividadExterna.estaActiva()) return;
        setCubrirPantalla(true);
        if (salida === null) {
          salida = Date.now();
          void marcaSegundoPlano.guardar(salida); // Por si Android cierra la app mientras está minimizada.
        }
      }
    });
    return () => {
      suscripcion.remove();
      control.detener();
      setCubrirPantalla(false);
    };
  }, [autenticado, intentoUsuario, segundosFondo, cerrarPor]);

  const valor = useMemo<ValorSesion>(
    () => ({
      cargando,
      autenticado,
      usuario,
      motivoCierre,
      minutosInactividad: minutos,
      segundosSegundoPlano: segundosFondo,
      errorUsuario,
      recargarUsuario: () => setIntentoUsuario((n) => n + 1),
      cuentasRecientes,
      intencion,
      limpiarIntencion: () => setIntencion(null),
      cambiarDeCuenta: async (username) => {
        setIntencion(username ? { tipo: 'cambiar', username } : { tipo: 'nueva' });
        await cerrarPor(null);
      },
      olvidarCuenta: async (username) => {
        const nueva = cuentasRecientes.filter((c) => c.username !== username);
        setCuentasRecientes(nueva);
        await almacenCuentas.guardar(nueva);
      },
      iniciarSesion: async (username, password) => {
        const tokens = await servicioCuentasHttp.iniciarSesion(username, password);
        setMotivoCierre(null);
        await gestor.iniciar(tokens);
      },
      registrar: async (datos) => {
        await servicioCuentasHttp.registrar(datos);
        const tokens = await servicioCuentasHttp.iniciarSesion(datos.username, datos.password);
        setMotivoCierre(null);
        await gestor.iniciar(tokens);
      },
      cerrarSesion: () => cerrarPor(null),
    }),
    [cargando, autenticado, usuario, motivoCierre, minutos, segundosFondo, errorUsuario, cuentasRecientes, intencion, gestor, cerrarPor],
  );

  return (
    <Contexto.Provider value={valor}>
      {/* Cada toque en cualquier pantalla reinicia la cuenta de inactividad. */}
      <View
        style={{ flex: 1 }}
        onStartShouldSetResponderCapture={() => {
          temporizador.current.registrarActividad();
          return false; // No "roba" el toque: los botones siguen funcionando.
        }}
      >
        {children}
        {cubrirPantalla && autenticado ? (
          <View style={estilos.cubierta}>
            <Text style={estilos.cubiertaLogo}>🔥</Text>
            <Text style={estilos.cubiertaTitulo}>HESTIA</Text>
            <Text style={estilos.cubiertaTexto}>Contenido protegido</Text>
          </View>
        ) : null}
      </View>
    </Contexto.Provider>
  );
}

export function useSesion(): ValorSesion {
  const valor = useContext(Contexto);
  if (!valor) throw new Error('useSesion debe usarse dentro de <SesionProvider>.');
  return valor;
}

const estilos = StyleSheet.create({
  cubierta: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: Colores.primario,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cubiertaLogo: { fontSize: 56 },
  cubiertaTitulo: { fontFamily: Fuentes.titulo, fontSize: 32, color: Colores.doradoClaro, letterSpacing: 6, marginTop: 8 },
  cubiertaTexto: { color: '#FFFFFF', marginTop: 4 },
});
