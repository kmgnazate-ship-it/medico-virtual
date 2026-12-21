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
import { AppState, View } from 'react-native';

import { configurarAutorizacion } from '@/module/compartido/api/clienteHttp';

import type { GestorSesion } from './gestorSesion';
import { agregarCuenta, almacenCuentas, type CuentaReciente } from './cuentasRecientes';
import { crearTemporizadorInactividad, minutosInactividad } from './inactividad';
import { gestorSesion } from './sesion';
import { servicioCuentasHttp, type DatosRegistro, type Usuario } from './servicioCuentasHttp';

export type MotivoCierre = 'inactividad' | 'expirada' | null;
/** Qué quiere hacer el usuario al volver al login: entrar con una cuenta guardada o crear otra. */
export type Intencion = { tipo: 'cambiar'; username: string } | { tipo: 'nueva' } | null;

interface ValorSesion {
  cargando: boolean;
  autenticado: boolean;
  usuario: Usuario | null;
  /** Por qué se cerró la sesión la última vez (para avisar en el login). */
  motivoCierre: MotivoCierre;
  minutosInactividad: number;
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
  const minutos = minutosInactividad();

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
    gestor.restaurar().finally(() => setCargando(false));
    return () => {
      dejarDeEscuchar();
      configurarAutorizacion(null);
    };
  }, [gestor, cerrarPor]);

  // Con sesión: se cuenta la inactividad y se cargan los datos del usuario.
  useEffect(() => {
    const control = temporizador.current;
    if (!autenticado) {
      control.detener();
      return;
    }
    control.iniciar();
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
      .catch(() => undefined); // Si falla (sin red) la app sigue funcionando.
    const suscripcion = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') control.alVolverAlFrente();
    });
    return () => {
      suscripcion.remove();
      control.detener();
    };
  }, [autenticado]);

  const valor = useMemo<ValorSesion>(
    () => ({
      cargando,
      autenticado,
      usuario,
      motivoCierre,
      minutosInactividad: minutos,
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
    [cargando, autenticado, usuario, motivoCierre, minutos, cuentasRecientes, intencion, gestor, cerrarPor],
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
      </View>
    </Contexto.Provider>
  );
}

export function useSesion(): ValorSesion {
  const valor = useContext(Contexto);
  if (!valor) throw new Error('useSesion debe usarse dentro de <SesionProvider>.');
  return valor;
}
