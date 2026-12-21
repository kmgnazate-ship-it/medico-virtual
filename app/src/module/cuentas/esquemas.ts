/**
 * ESQUEMAS DE VALIDACIÓN (zod): reglas de cada formulario en UN solo lugar.
 * Son una comodidad para el usuario: el servidor SIEMPRE vuelve a validar.
 */
import { z } from 'zod';

export const esquemaLogin = z.object({
  username: z.string().trim().min(1, 'Escribe tu usuario.'),
  password: z.string().min(1, 'Escribe tu contraseña.'),
});

export const esquemaRegistro = z
  .object({
    username: z
      .string()
      .trim()
      .min(3, 'Mínimo 3 caracteres.')
      .max(150, 'Máximo 150 caracteres.')
      .regex(/^[\w.@+-]+$/, 'Solo letras, números y @ . + - _ (sin espacios).'),
    email: z.string().trim().min(1, 'Escribe tu correo.').pipe(z.email('Correo no válido.')),
    password: z.string().min(8, 'Mínimo 8 caracteres.').max(128, 'Máximo 128 caracteres.'),
    confirmar: z.string().min(1, 'Repite la contraseña.'),
  })
  .refine((datos) => datos.password === datos.confirmar, {
    message: 'Las contraseñas no coinciden.',
    path: ['confirmar'],
  });

export type CamposLogin = z.infer<typeof esquemaLogin>;
export type CamposRegistro = z.infer<typeof esquemaRegistro>;

/** Valida con un esquema y devuelve { datos } o { errores: {campo: mensaje} }. */
export function validar<T>(
  esquema: z.ZodType<T>,
  valores: unknown,
): { datos: T; errores: null } | { datos: null; errores: Record<string, string> } {
  const resultado = esquema.safeParse(valores);
  if (resultado.success) return { datos: resultado.data, errores: null };
  const errores: Record<string, string> = {};
  for (const problema of resultado.error.issues) {
    const campo = String(problema.path[0] ?? 'general');
    if (!errores[campo]) errores[campo] = problema.message;
  }
  return { datos: null, errores };
}
