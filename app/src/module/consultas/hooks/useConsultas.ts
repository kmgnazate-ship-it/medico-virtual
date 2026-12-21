/**
 * HOOK DE LA LISTA: búsqueda contra la API (con espera de 0,4 s al escribir),
 * filtro por urgencia, recarga al deslizar, más páginas al llegar al final y errores.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

import { mensajeDeError } from '@/module/compartido/utilidades/errores';

import { servicioConsultas, type ServicioConsultas } from '@/module/consultas/servicios/servicioConsultasHttp';
import type { Consulta, Urgencia } from '@/module/consultas/logica/tipos';

export function useConsultas(servicio: ServicioConsultas = servicioConsultas) {
  const [texto, setTexto] = useState('');
  const [urgencia, setUrgencia] = useState<Urgencia | null>(null);
  const [consultas, setConsultas] = useState<Consulta[]>([]);
  const [total, setTotal] = useState(0);
  const [pagina, setPagina] = useState(1);
  const [hayMas, setHayMas] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [recargando, setRecargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const peticionActual = useRef(0);

  const cargar = useCallback(
    async (numeroPagina: number, modo: 'inicial' | 'recarga' | 'mas') => {
      const id = ++peticionActual.current; // Ignora respuestas viejas si el usuario siguió escribiendo.
      if (modo === 'recarga') setRecargando(true);
      else if (modo === 'inicial') setCargando(true);
      setError(null);
      try {
        const resultado = await servicio.listar({ texto, urgencia, pagina: numeroPagina });
        if (id !== peticionActual.current) return;
        setConsultas((previas) => (numeroPagina === 1 ? resultado.results : [...previas, ...resultado.results]));
        setTotal(resultado.count);
        setPagina(numeroPagina);
        setHayMas(Boolean(resultado.next));
      } catch (fallo) {
        if (id === peticionActual.current) setError(mensajeDeError(fallo));
      } finally {
        if (id === peticionActual.current) {
          setCargando(false);
          setRecargando(false);
        }
      }
    },
    [servicio, texto, urgencia],
  );

  // Busca 400 ms después de que el usuario deja de escribir (debounce).
  useEffect(() => {
    const espera = setTimeout(() => void cargar(1, 'inicial'), 400);
    return () => clearTimeout(espera);
  }, [cargar]);

  return {
    texto,
    setTexto,
    urgencia,
    setUrgencia,
    consultas,
    total,
    cargando,
    recargando,
    error,
    recargar: () => cargar(1, 'recarga'),
    cargarMas: () => {
      if (hayMas && !cargando && !recargando) void cargar(pagina + 1, 'mas');
    },
    quitarDeLaLista: (id: string) => {
      setConsultas((previas) => previas.filter((c) => c.id !== id));
      setTotal((t) => Math.max(0, t - 1));
    },
  };
}
