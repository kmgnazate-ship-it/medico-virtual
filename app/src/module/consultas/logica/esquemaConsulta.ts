/** Validación del formulario de edición (las mismas reglas básicas que aplica Django). */
import { z } from 'zod';

export const esquemaEdicion = z.object({
  urgencia: z.enum(['baja', 'media', 'alta'], { error: 'Elige una urgencia.' }),
  notas: z.string().trim().max(500, 'Máximo 500 caracteres.'),
});

export type CamposEdicion = z.infer<typeof esquemaEdicion>;
