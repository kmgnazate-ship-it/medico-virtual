/**
 * GALERÍA Y CÁMARA (recurso nativo) con permiso.
 * La foto se reduce a 900 px y se comprime a JPEG antes de enviarla a la API (base64).
 * El servicio recibe un "proveedor" (contrato): en las pruebas se usa uno falso.
 */
import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

import { actividadExterna } from '@/module/compartido/utilidades/actividadExterna';
import {
  ErrorPeriferico,
  explicarPermiso,
  pedirPermiso,
  recordarAviso,
  solicitarSinBloqueo,
  type EstadoPermiso,
} from '@/module/perifericos/logica/permisos';

export type OrigenFoto = 'galeria' | 'camara';

export const MAXIMO_FOTO = 790_000; // Igual que el límite del backend (con margen).

export interface ProveedorFotos {
  pedirPermiso(origen: OrigenFoto): Promise<EstadoPermiso>;
  /** URI local de la imagen elegida, o null si el usuario canceló. */
  elegir(origen: OrigenFoto): Promise<string | null>;
  /** Devuelve "data:image/jpeg;base64,..." con el ancho y la calidad indicados. */
  comprimir(uri: string, ancho: number, calidad: number): Promise<string>;
}

export const fotosExpo: ProveedorFotos = {
  pedirPermiso(origen) {
    const estado = (r: { granted: boolean; canAskAgain: boolean }) => ({ concedido: r.granted, puedePreguntar: r.canAskAgain });
    return pedirPermiso({
      consultar: async () =>
        estado(
          origen === 'camara'
            ? await ImagePicker.getCameraPermissionsAsync()
            : await ImagePicker.getMediaLibraryPermissionsAsync(),
        ),
      explicar: () => explicarPermiso(origen === 'camara' ? 'camara' : 'galeria'),
      solicitar: async () =>
        estado(
          await solicitarSinBloqueo(() =>
            origen === 'camara'
              ? ImagePicker.requestCameraPermissionsAsync()
              : ImagePicker.requestMediaLibraryPermissionsAsync(),
          ),
        ),
      ...recordarAviso(origen === 'camara' ? 'camara' : 'galeria'),
    });
  },
  async elegir(origen) {
    const opciones: ImagePicker.ImagePickerOptions = {
      mediaTypes: ['images'],
      // Sin pantalla de recorte: menos memoria, así Android no cierra Hestia mientras tanto.
      allowsEditing: false,
      quality: 0.8,
    };
    // La cámara y la galería sacan un momento a Hestia: no debe activarse el bloqueo de seguridad.
    actividadExterna.marcar();
    const resultado =
      origen === 'camara'
        ? await ImagePicker.launchCameraAsync(opciones)
        : await ImagePicker.launchImageLibraryAsync(opciones);
    if (resultado.canceled || !resultado.assets?.length) return null;
    return resultado.assets[0].uri;
  },
  async comprimir(uri, ancho, calidad) {
    const imagen = await ImageManipulator.manipulateAsync(uri, [{ resize: { width: ancho } }], {
      compress: calidad,
      format: ImageManipulator.SaveFormat.JPEG,
      base64: true,
    });
    return `data:image/jpeg;base64,${imagen.base64 ?? ''}`;
  },
};

const NOMBRE: Record<OrigenFoto, string> = { galeria: 'la galería', camara: 'la cámara' };

/** Pide permiso, deja elegir la foto y la comprime. null = el usuario canceló. */
export async function obtenerFoto(origen: OrigenFoto, proveedor: ProveedorFotos = fotosExpo): Promise<string | null> {
  const permiso = await proveedor.pedirPermiso(origen);
  if (permiso === 'rechazado') return null; // Eligió "No aceptar" en el aviso: se cancela sin error.
  if (permiso === 'bloqueado') {
    throw new ErrorPeriferico(`El permiso de ${NOMBRE[origen]} está bloqueado. Actívalo en los Ajustes del teléfono.`, true);
  }
  if (permiso === 'denegado') {
    throw new ErrorPeriferico(`No diste permiso para usar ${NOMBRE[origen]}. La consulta se puede guardar sin foto.`);
  }
  let uri: string | null;
  try {
    uri = await proveedor.elegir(origen);
  } catch {
    throw new ErrorPeriferico(`No se pudo abrir ${NOMBRE[origen]}.`);
  }
  if (!uri) return null;

  // Primero calidad normal; si aún pesa mucho, se reduce más.
  for (const [ancho, calidad] of [
    [900, 0.5],
    [700, 0.35],
    [500, 0.25],
  ] as const) {
    const datos = await proveedor.comprimir(uri, ancho, calidad);
    if (datos.length <= MAXIMO_FOTO) return datos;
  }
  throw new ErrorPeriferico('La foto es demasiado grande. Elige otra.');
}
