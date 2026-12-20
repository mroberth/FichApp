import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { estructuraService } from '../../deportivo/services/estructuraService';
import { usuarioService } from '../../usuarios/services/usuarioService';

export function useCatalogosReportes() {
  const temporadasQuery = useQuery({
    queryKey: ['reportes', 'catalogos', 'temporadas'],
    queryFn: () => estructuraService.listarTemporadas(),
    staleTime: 5 * 60 * 1000,
  });

  const categoriasQuery = useQuery({
    queryKey: ['reportes', 'catalogos', 'categorias'],
    queryFn: () => estructuraService.listarCategorias(),
    staleTime: 5 * 60 * 1000,
  });

  const equiposQuery = useQuery({
    queryKey: ['reportes', 'catalogos', 'equipos'],
    queryFn: () => estructuraService.listarEquipos(),
    staleTime: 5 * 60 * 1000,
  });

  const entrenadoresQuery = useQuery({
    queryKey: ['reportes', 'catalogos', 'entrenadores'],
    queryFn: () => usuarioService.listar({ rol: 'entrenador' }),
    staleTime: 5 * 60 * 1000,
  });

  const opcionesTemporada = useMemo(() => {
    const lista = temporadasQuery.data || [];
    return [{ valor: '', etiqueta: 'Activa / Todas' }].concat(
      lista.map((t) => ({ valor: t.id, etiqueta: t.nombre }))
    );
  }, [temporadasQuery.data]);

  const opcionesCategoria = useMemo(() => {
    const lista = categoriasQuery.data || [];
    return [{ valor: '', etiqueta: 'Todas las categorías' }].concat(
      lista.map((c) => ({
        valor: c.id,
        etiqueta: c.nombre,
        descripcion: c.modalidad === 'futbol_sala' ? 'Fútbol sala' : 'Fútbol campo',
      }))
    );
  }, [categoriasQuery.data]);

  const opcionesEquipo = useMemo(() => {
    const lista = equiposQuery.data || [];
    return [{ valor: '', etiqueta: 'Todos los equipos' }].concat(
      lista.map((e) => ({
        valor: e.id,
        etiqueta: e.nombre,
        descripcion: e.categoria_nombre || '',
      }))
    );
  }, [equiposQuery.data]);

  const opcionesEntrenador = useMemo(() => {
    const lista = entrenadoresQuery.data || [];
    return [{ valor: '', etiqueta: 'Todos los entrenadores' }].concat(
      lista.map((u) => ({
        valor: u.id,
        etiqueta: `${u.nombre} ${u.apellido}`.trim(),
      }))
    );
  }, [entrenadoresQuery.data]);

  return {
    temporadas: temporadasQuery.data || [],
    categorias: categoriasQuery.data || [],
    equipos: equiposQuery.data || [],
    entrenadores: entrenadoresQuery.data || [],
    opcionesTemporada,
    opcionesCategoria,
    opcionesEquipo,
    opcionesEntrenador,
  };
}
