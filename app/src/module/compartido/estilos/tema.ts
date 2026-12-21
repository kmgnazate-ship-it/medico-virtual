/**
 * TEMA "HESTIA": diosa griega del hogar y del fuego sagrado.
 * Paleta inspirada en el fuego del hogar (terracota y ámbar), el mármol y el oro de los templos griegos.
 * Tipografía: Cinzel (letras de inscripciones romanas/griegas) para títulos y Lora para textos destacados.
 */
export const Colores = {
  primario: '#8C3B1E', // Terracota (fuego del hogar)
  primarioOscuro: '#6B2C16',
  primarioClaro: '#F5E6D3', // Arcilla clara
  dorado: '#B8892B', // Oro de templo
  doradoClaro: '#E9D3A2',
  borde: '#DCCDB2',
  fondo: '#F8F4EC', // Mármol cálido
  tarjeta: '#FFFDF8',
  texto: '#2A1F16',
  textoSuave: '#5C4A3A',
  textoTenue: '#8A7765',
  exito: '#3F7D4E', // Olivo
  exitoFondo: '#EEF5EC',
  peligro: '#B3261E',
  peligroFondo: '#FBECEA',
  aviso: '#B7791F',
  avisoFondo: '#FDF6E7',
} as const;

export const Fuentes = {
  titulo: 'Cinzel_700Bold',
  tituloSuave: 'Cinzel_600SemiBold',
  texto: 'Lora_400Regular',
  textoNegrita: 'Lora_700Bold',
  textoCursiva: 'Lora_400Regular_Italic',
} as const;

export const Espacio = { uno: 4, dos: 8, tres: 12, cuatro: 16, cinco: 20, seis: 24 } as const;
