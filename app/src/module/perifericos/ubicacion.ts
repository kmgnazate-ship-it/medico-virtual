/**
 * GPS (recurso nativo): se guarda en la consulta dónde estaba el usuario.
 * El servicio recibe un "proveedor" (contrato): en las pruebas se usa uno falso (principios D y L).
 */
import * as Location from 'expo-location';

import { ErrorPeriferico, traducirPermiso, type EstadoPermiso } from './permisos';

export interface PuntoGps {
  latitud: number;
  longitud: number;
}

export interface ProveedorUbicacion {
  pedirPermiso(): Promise<EstadoPermiso>;
  leerPosicion(): Promise<PuntoGps>;
}

/** Adaptador: única clase que conoce expo-location. */
export const ubicacionExpo: ProveedorUbicacion = {
  async pedirPermiso() {
    const respuesta = await Location.requestForegroundPermissionsAsync();
    return traducirPermiso(respuesta.granted, respuesta.canAskAgain);
  },
  async leerPosicion() {
    const posicion = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    return { latitud: posicion.coords.latitude, longitud: posicion.coords.longitude };
  },
};

/** Pide permiso y lee la posición; cualquier falla se convierte en un mensaje claro. */
export async function obtenerPosicionActual(proveedor: ProveedorUbicacion = ubicacionExpo): Promise<PuntoGps> {
  const permiso = await proveedor.pedirPermiso();
  if (permiso === 'bloqueado') {
    throw new ErrorPeriferico('El permiso de ubicación está bloqueado. Actívalo en los Ajustes del teléfono.', true);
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
