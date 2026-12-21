import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../auth/context/AuthContext';
import { usuarioService } from '../services/usuarioService';

export function useUsuarios() {
  const { usuario: usuarioActual, actualizarUsuarioLocal } = useAuth();
  const queryClient = useQueryClient();

  const [busqueda, setBusqueda] = useState('');
  const [filtroRol, setFiltroRol] = useState('todos');
  const [filtroEstado, setFiltroEstado] = useState('todos');

  const claveUsuarios = ['usuarios', usuarioActual?.id_academia || 'global'];

  const consulta = useQuery({
    queryKey: claveUsuarios,
    queryFn: () => usuarioService.listar(),
    enabled: Boolean(usuarioActual?.id_academia),
    staleTime: 60 * 1000,
  });

  const invalidarRelacionados = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['usuarios'] }),
      queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
    ]);
  };

  const mutacionCrear = useMutation({
    mutationFn: usuarioService.crear,
    onSuccess: async () => {
      await invalidarRelacionados();
    },
  });

  const mutacionActualizar = useMutation({
    mutationFn: ({ id, payload }) => usuarioService.actualizar(id, payload),
    onSuccess: async (usuarioActualizado) => {
      if (usuarioActualizado?.id) {
        queryClient.setQueryData(claveUsuarios, (listaActual) => {
          if (!Array.isArray(listaActual)) {
            return listaActual;
          }
          return listaActual.map((item) =>
            item.id === usuarioActualizado.id ? { ...item, ...usuarioActualizado } : item
          );
        });
      }

      if (usuarioActualizado && usuarioActualizado.id === usuarioActual?.id) {
        await actualizarUsuarioLocal({
          ...usuarioActual,
          nombre: usuarioActualizado.nombre,
          apellido: usuarioActualizado.apellido,
          nombre_usuario: usuarioActualizado.nombre_usuario || usuarioActual.nombre_usuario,
          correo: usuarioActualizado.correo,
          telefono: usuarioActualizado.telefono,
          rol: usuarioActualizado.rol_codigo || usuarioActualizado.rol || usuarioActual.rol,
        });
      }
      await invalidarRelacionados();
    },
  });

  const mutacionEstado = useMutation({
    mutationFn: ({ id, estado }) => usuarioService.cambiarEstado(id, estado),
    onSuccess: async () => {
      await invalidarRelacionados();
    },
  });

  const mutacionRestablecerClave = useMutation({
    mutationFn: ({ id, payload }) => usuarioService.restablecerClave(id, payload),
    onSuccess: async () => {
      await invalidarRelacionados();
    },
  });

  const usuarios = consulta.data || [];

  const usuariosFiltrados = useMemo(() => {
    const termino = busqueda.trim().toLowerCase();

    return usuarios.filter((item) => {
      const rolItem = item.rol_codigo || item.rol || '';
      if (filtroRol !== 'todos' && rolItem !== filtroRol) {
        return false;
      }
      if (filtroEstado !== 'todos' && item.estado !== filtroEstado) {
        return false;
      }
      if (!termino) {
        return true;
      }

      const campos = [
        `${item.nombre || ''} ${item.apellido || ''}`,
        item.nombre_usuario || '',
        `${item.tipo_cedula || ''}-${item.cedula || ''}`,
        item.cedula || '',
        item.correo || '',
        item.telefono || '',
      ];

      return campos.some((c) => c.toLowerCase().includes(termino));
    });
  }, [usuarios, busqueda, filtroRol, filtroEstado]);

  return {
    usuarioActual,
    usuarios,
    usuariosFiltrados,
    busqueda,
    setBusqueda,
    filtroRol,
    setFiltroRol,
    filtroEstado,
    setFiltroEstado,
    cargando: consulta.isLoading,
    refrescando: consulta.isRefetching && !consulta.isLoading,
    error: consulta.error,
    recargar: () => consulta.refetch(),
    crearUsuario: mutacionCrear.mutateAsync,
    actualizarUsuario: mutacionActualizar.mutateAsync,
    cambiarEstadoUsuario: mutacionEstado.mutateAsync,
    restablecerClaveUsuario: mutacionRestablecerClave.mutateAsync,
    guardando: mutacionCrear.isPending || mutacionActualizar.isPending,
    cambiandoEstado: mutacionEstado.isPending,
    restableciendoClave: mutacionRestablecerClave.isPending,
  };
}
