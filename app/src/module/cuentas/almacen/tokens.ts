/**
 * TOKENS Y ALMACÉN SEGURO
 * Los tokens se guardan en SecureStore (almacén CIFRADO del teléfono: Keystore en Android),
 * nunca en AsyncStorage (texto plano).
 */
import * as SecureStore from 'expo-secure-store';

export interface Tokens {
  access: string;
  refresh: string;
}

/** Contrato del almacén: el gestor de sesión no sabe si es SecureStore o una prueba (principio D). */
export interface AlmacenTokens {
  leer(): Promise<Tokens | null>;
  guardar(tokens: Tokens): Promise<void>;
  borrar(): Promise<void>;
}

const CLAVE = 'hestia.tokens';

export const almacenSeguro: AlmacenTokens = {
  async leer() {
    try {
      const texto = await SecureStore.getItemAsync(CLAVE);
      if (!texto) return null;
      const datos = JSON.parse(texto) as Partial<Tokens>;
      return datos.access && datos.refresh ? { access: datos.access, refresh: datos.refresh } : null;
    } catch {
      return null; // Dato dañado: se trata como "sin sesión".
    }
  },
  async guardar(tokens) {
    await SecureStore.setItemAsync(CLAVE, JSON.stringify(tokens));
  },
  async borrar() {
    await SecureStore.deleteItemAsync(CLAVE);
  },
};
