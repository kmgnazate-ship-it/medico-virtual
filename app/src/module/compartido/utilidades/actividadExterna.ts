/**
 * ACTIVIDADES EXTERNAS: cámara, galería, mapas, llamadas, navegador o Ajustes.
 *
 * Al abrirlas, Android pone Hestia en segundo plano. Eso NO es "salir de la app", así que el
 * bloqueo de seguridad por segundo plano no debe cerrar la sesión. Antes de abrir una de estas
 * actividades se deja una marca (en memoria y en el almacén seguro, por si Android cierra la app
 * mientras tanto); la marca se borra al volver a Hestia.
 */
import * as SecureStore from 'expo-secure-store';
import { AppState, Linking } from 'react-native';

const CLAVE = 'hestia.externa';
/** Si Android cerró la app durante la actividad externa, se respeta la marca hasta 30 minutos. */
export const VIGENCIA_MARCA_MS = 30 * 60 * 1000;

let activa = false;

export const actividadExterna = {
  estaActiva: () => activa,

  /** Llamar justo ANTES de abrir la cámara, la galería, un enlace, etc. */
  marcar() {
    activa = true;
    void SecureStore.setItemAsync(CLAVE, String(Date.now())).catch(() => undefined);
    // Si no llegó a salir de la app (por ejemplo, el enlace falló), se quita la marca.
    setTimeout(() => {
      if (AppState.currentState === 'active') actividadExterna.limpiar();
    }, 4000);
  },

  /** Al volver a Hestia. */
  limpiar() {
    activa = false;
    void SecureStore.deleteItemAsync(CLAVE).catch(() => undefined);
  },

  /** Al abrir la app: ¿Android la cerró mientras el usuario estaba en la cámara o la galería? */
  async habiaActividadAlArrancar(): Promise<boolean> {
    try {
      const momento = Number(await SecureStore.getItemAsync(CLAVE));
      await SecureStore.deleteItemAsync(CLAVE);
      return Number.isFinite(momento) && momento > 0 && Date.now() - momento < VIGENCIA_MARCA_MS;
    } catch {
      return false;
    }
  },
};

/** Abre un enlace (mapa, artículo, teléfono) sin que se active el bloqueo por segundo plano. */
export async function abrirExterno(url: string) {
  actividadExterna.marcar();
  try {
    await Linking.openURL(url);
  } catch {
    actividadExterna.limpiar();
  }
}

export const llamar = (numero: string) => abrirExterno(`tel:${numero.replace(/[^\d+]/g, '')}`);

export async function abrirAjustes() {
  actividadExterna.marcar();
  await Linking.openSettings().catch(() => actividadExterna.limpiar());
}
