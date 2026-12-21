/**
 * GPS (recurso nativo): dónde estaba el usuario al registrar la consulta y búsqueda de hospitales.
 * Rápido: usa primero la última ubicación conocida (instantánea) y, si no hay, pide una nueva
 * con precisión media y un límite de 10 s. El servicio recibe un "proveedor" (principios D y L).
 */
import * as Location from 'expo-location';

import {
  conLimite,
  ErrorPeriferico,
  explicarPermiso,
  pedirPermiso,
  recordarAviso,
  solicitarSinBloqueo,
  type EstadoPermiso,
} from '@/module/perifericos/logica/permisos';

export interface PuntoGps {
  latitud: number;
  longitud: number;
}

export interface ProveedorUbicacion {
  pedirPermiso(): Promise<EstadoPermiso>;
  leerPosicion(): Promise<PuntoGps>;
}

const aPunto = (p: Location.LocationObject): PuntoGps => ({ latitud: p.coords.latitude, longitud: p.coords.longitude });

const estado = (r: Location.LocationPermissionResponse) => ({ concedido: r.granted, puedePreguntar: r.canAskAgain });

/** Adaptador: única pieza que conoce expo-location. */
export const ubicacionExpo: ProveedorUbicacion = {
  pedirPermiso: () =>
    pedirPermiso({
      consultar: async () => estado(await Location.getForegroundPermissionsAsync()),
      explicar: () => explicarPermiso('ubicacion'),
      solicitar: async () => estado(await solicitarSinBloqueo(() => Location.requestForegroundPermissionsAsync())),
      ...recordarAviso('ubicacion'),
    }),
  async leerPosicion() {
    const ultima = await Location.getLastKnownPositionAsync({ maxAge: 5 * 60 * 1000 }).catch(() => null);
    if (ultima) return aPunto(ultima);
    const actual = await conLimite(
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      10000,
      'GPS sin respuesta',
    );
    return aPunto(actual);
  },
};

/** Pide permiso (con aviso en español) y lee la posición; cualquier falla da un mensaje claro. */
export async function obtenerPosicionActual(proveedor: ProveedorUbicacion = ubicacionExpo): Promise<PuntoGps> {
  const permiso = await proveedor.pedirPermiso();
  if (permiso === 'bloqueado') {
    throw new ErrorPeriferico('El permiso de ubicación está bloqueado. Actívalo en los Ajustes del teléfono.', true);
  }
  if (permiso === 'rechazado') {
    throw new ErrorPeriferico('Cancelaste el permiso de ubicación. La consulta se puede guardar sin GPS.');
  }
  if (permiso === 'denegado') {
    throw new ErrorPeriferico('No diste permiso de ubicación. La consulta se puede guardar sin GPS.');
  }
  try {
    return await proveedor.leerPosicion();
  } catch {
    throw new ErrorPeriferico('No se pudo leer el GPS. Revisa que la ubicación del teléfono esté encendida.');
  }
}

/** Para adelantar trabajo: solo lee la posición si el permiso YA está concedido (no muestra avisos). */
export async function posicionSiHayPermiso(): Promise<PuntoGps | null> {
  try {
    const permiso = await Location.getForegroundPermissionsAsync();
    if (!permiso.granted) return null;
    return await ubicacionExpo.leerPosicion();
  } catch {
    return null;
  }
}
