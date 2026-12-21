/**
 * Guarda en el almacén seguro CUÁNDO la app pasó a segundo plano.
 * Android puede cerrar la app mientras está minimizada; al volver a abrirla se revisa esta marca
 * y, si pasó más tiempo del permitido, la sesión NO se restaura (hay que volver a iniciar sesión).
 */
import * as SecureStore from 'expo-secure-store';

const CLAVE = 'hestia.salida';

export const marcaSegundoPlano = {
  async guardar(momento: number) {
    await SecureStore.setItemAsync(CLAVE, String(momento)).catch(() => undefined);
  },
  async leer(): Promise<number | null> {
    try {
      const valor = Number(await SecureStore.getItemAsync(CLAVE));
      return Number.isFinite(valor) && valor > 0 ? valor : null;
    } catch {
      return null;
    }
  },
  async borrar() {
    await SecureStore.deleteItemAsync(CLAVE).catch(() => undefined);
  },
};
