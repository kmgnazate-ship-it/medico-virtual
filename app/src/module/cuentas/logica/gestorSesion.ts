/**
 * GESTOR DE SESIÓN (TypeScript puro, sin React: se prueba sin pantalla).
 * Guarda los tokens en memoria y en el almacén seguro, y evita renovaciones duplicadas:
 * si varias peticiones reciben 401 a la vez, se hace UNA sola renovación ("single-flight").
 */
import type { AlmacenTokens, Tokens } from '@/module/cuentas/almacen/tokens';

export type RenovarRemoto = (refresh: string) => Promise<Tokens>;

export class GestorSesion {
  private tokens: Tokens | null = null;
  private oyentes = new Set<(autenticado: boolean) => void>();
  private renovacionEnCurso: Promise<boolean> | null = null;

  constructor(
    private readonly almacen: AlmacenTokens,
    private readonly renovarRemoto: RenovarRemoto,
  ) {}

  async restaurar(): Promise<boolean> {
    this.tokens = await this.almacen.leer();
    this.avisar();
    return this.tokens !== null;
  }

  async iniciar(tokens: Tokens): Promise<void> {
    this.tokens = tokens;
    await this.almacen.guardar(tokens);
    this.avisar();
  }

  async cerrar(): Promise<void> {
    this.tokens = null;
    await this.almacen.borrar();
    this.avisar();
  }

  obtenerAcceso(): string | null {
    return this.tokens?.access ?? null;
  }

  estaAutenticado(): boolean {
    return this.tokens !== null;
  }

  renovar(): Promise<boolean> {
    if (!this.renovacionEnCurso) {
      this.renovacionEnCurso = this.ejecutarRenovacion().finally(() => {
        this.renovacionEnCurso = null;
      });
    }
    return this.renovacionEnCurso;
  }

  suscribir(oyente: (autenticado: boolean) => void): () => void {
    this.oyentes.add(oyente);
    return () => {
      this.oyentes.delete(oyente);
    };
  }

  private async ejecutarRenovacion(): Promise<boolean> {
    if (!this.tokens) return false;
    try {
      const nuevos = await this.renovarRemoto(this.tokens.refresh);
      // Con ROTATE_REFRESH_TOKENS, Django también entrega un refresh nuevo.
      this.tokens = { access: nuevos.access, refresh: nuevos.refresh || this.tokens.refresh };
      await this.almacen.guardar(this.tokens);
      return true;
    } catch {
      return false;
    }
  }

  private avisar() {
    const autenticado = this.tokens !== null;
    this.oyentes.forEach((oyente) => oyente(autenticado));
  }
}
