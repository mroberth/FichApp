import { useMemo } from 'react';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  deduplicarPorId,
  obtenerSiguienteOffset,
  PAGINACION_LIMITE_DEFAULT,
  recargarDesdePrimeraPagina,
} from '../../../shared/utils/paginacion';
import { finanzasService } from '../services/finanzasService';

export const FINANZAS_KEYS = {
  raiz: ['finanzas'],
  resumen: ['finanzas', 'resumen'],
  tasas: ['finanzas', 'tasas'],
  politicas: ['finanzas', 'politicas'],
  excepciones: ['finanzas', 'excepciones'],
  obligaciones: ['finanzas', 'obligaciones'],
  obligacionDetalle: (id) => ['finanzas', 'obligacion', id],
  pagos: ['finanzas', 'pagos'],
  pagoDetalle: (id) => ['finanzas', 'pago', id],
  saldosFavor: ['finanzas', 'saldo-favor'],
  estadoCuenta: (idRep) => ['finanzas', 'estado-cuenta', idRep],
  gastos: ['finanzas', 'gastos'],
};

function useInvalidarFinanzas() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: FINANZAS_KEYS.raiz });
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  };
}

export function useResumenFinanciero(filtros = {}) {
  const consulta = useQuery({
    queryKey: [...FINANZAS_KEYS.resumen, filtros],
    queryFn: () => finanzasService.obtenerResumen(filtros),
    staleTime: 60 * 1000,
  });

  return {
    resumen: consulta.data || null,
    cargando: consulta.isLoading,
    refrescando: consulta.isRefetching && !consulta.isLoading,
    error: consulta.error,
    recargar: () => consulta.refetch(),
  };
}

export function useConfiguracionFinanciera() {
  const invalidar = useInvalidarFinanzas();

  const tasasQuery = useQuery({
    queryKey: FINANZAS_KEYS.tasas,
    queryFn: () => finanzasService.listarTasas({ limite: 30 }),
    staleTime: 60 * 1000,
  });

  const politicasQuery = useQuery({
    queryKey: FINANZAS_KEYS.politicas,
    queryFn: () => finanzasService.listarPoliticas({ limite: 50 }),
    staleTime: 60 * 1000,
  });

  const excepcionesQuery = useQuery({
    queryKey: FINANZAS_KEYS.excepciones,
    queryFn: () => finanzasService.listarExcepciones({ limite: 100 }),
    staleTime: 60 * 1000,
  });

  const registrarTasaMutation = useMutation({
    mutationFn: (payload) => finanzasService.registrarTasaManual(payload),
    onSuccess: invalidar,
  });

  const sincronizarBcvMutation = useMutation({
    mutationFn: () => finanzasService.sincronizarTasaBcv(),
    onSuccess: invalidar,
  });

  const crearPoliticaMutation = useMutation({
    mutationFn: (payload) => finanzasService.crearPolitica(payload),
    onSuccess: invalidar,
  });

  const actualizarPoliticaMutation = useMutation({
    mutationFn: ({ id, payload }) => finanzasService.actualizarPolitica(id, payload),
    onSuccess: invalidar,
  });

  const crearExcepcionMutation = useMutation({
    mutationFn: (payload) => finanzasService.crearExcepcion(payload),
    onSuccess: invalidar,
  });

  const finalizarExcepcionMutation = useMutation({
    mutationFn: ({ id, vigenteHasta }) => finanzasService.finalizarExcepcion(id, vigenteHasta),
    onSuccess: invalidar,
  });

  return {
    tasaVigente: tasasQuery.data?.tasa_vigente || null,
    tasas: tasasQuery.data?.tasas || [],
    politicaVigente: politicasQuery.data?.politica_vigente || null,
    politicas: politicasQuery.data?.politicas || [],
    excepciones: excepcionesQuery.data?.excepciones || [],
    cargandoTasas: tasasQuery.isLoading,
    cargandoPoliticas: politicasQuery.isLoading,
    cargandoExcepciones: excepcionesQuery.isLoading,
    refrescando:
      (tasasQuery.isRefetching && !tasasQuery.isLoading) ||
      (politicasQuery.isRefetching && !politicasQuery.isLoading) ||
      (excepcionesQuery.isRefetching && !excepcionesQuery.isLoading),
    errorTasas: tasasQuery.error,
    errorPoliticas: politicasQuery.error,
    errorExcepciones: excepcionesQuery.error,
    recargarTodo: () => Promise.all([
      tasasQuery.refetch(),
      politicasQuery.refetch(),
      excepcionesQuery.refetch(),
    ]),
    registrarTasaManual: registrarTasaMutation.mutateAsync,
    registrandoTasa: registrarTasaMutation.isPending,
    sincronizarTasaBcv: sincronizarBcvMutation.mutateAsync,
    sincronizandoBcv: sincronizarBcvMutation.isPending,
    crearPolitica: crearPoliticaMutation.mutateAsync,
    actualizandoPolitica: crearPoliticaMutation.isPending || actualizarPoliticaMutation.isPending,
    actualizarPolitica: actualizarPoliticaMutation.mutateAsync,
    crearExcepcion: crearExcepcionMutation.mutateAsync,
    creandoExcepcion: crearExcepcionMutation.isPending,
    finalizarExcepcion: finalizarExcepcionMutation.mutateAsync,
    finalizandoExcepcion: finalizarExcepcionMutation.isPending,
  };
}

export function useObligaciones(filtros = {}) {
  const queryClient = useQueryClient();
  const invalidar = useInvalidarFinanzas();
  const limite = Number(filtros.limite ?? PAGINACION_LIMITE_DEFAULT);
  const { limite: _omitido, offset: _offsetOmitido, ...filtrosBase } = filtros;
  const queryKeyLista = useMemo(
    () => [...FINANZAS_KEYS.obligaciones, { ...filtrosBase, limite }],
    [filtrosBase.idJugador, filtrosBase.idRepresentante, filtrosBase.estado, filtrosBase.concepto, filtrosBase.periodoInicio, filtrosBase.q, limite]
  );

  const consulta = useInfiniteQuery({
    queryKey: queryKeyLista,
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      finanzasService.listarObligaciones({
        ...filtrosBase,
        limite,
        offset: pageParam,
      }),
    getNextPageParam: (ultimaPagina, todasLasPaginas) =>
      obtenerSiguienteOffset(ultimaPagina, todasLasPaginas, 'obligaciones'),
    staleTime: 60 * 1000,
  });

  const crearMutation = useMutation({
    mutationFn: (payload) => finanzasService.crearObligacion(payload),
    onSuccess: invalidar,
  });

  const generarLoteMutation = useMutation({
    mutationFn: (payload) => finanzasService.generarMensualidadesLote(payload),
    onSuccess: invalidar,
  });

  const ajustarMutation = useMutation({
    mutationFn: ({ idObligacion, payload }) =>
      finanzasService.aplicarAjusteObligacion(idObligacion, payload),
    onSuccess: invalidar,
  });

  const obligaciones = useMemo(
    () => deduplicarPorId(consulta.data?.pages, 'obligaciones'),
    [consulta.data?.pages]
  );
  const primeraPagina = consulta.data?.pages?.[0];

  return {
    tasaVigente: primeraPagina?.tasa_vigente || null,
    obligaciones,
    total: Number(primeraPagina?.total ?? 0),
    cargando: consulta.isLoading,
    refrescando: consulta.isRefetching && !consulta.isLoading && !consulta.isFetchingNextPage,
    cargandoMas: consulta.isFetchingNextPage,
    tieneMas: Boolean(consulta.hasNextPage),
    cargarMas: () => {
      if (consulta.hasNextPage && !consulta.isFetchingNextPage) {
        consulta.fetchNextPage();
      }
    },
    error: consulta.error,
    recargar: () => recargarDesdePrimeraPagina(queryClient, queryKeyLista, consulta.refetch),
    crearObligacion: crearMutation.mutateAsync,
    creandoObligacion: crearMutation.isPending,
    generarMensualidadesLote: generarLoteMutation.mutateAsync,
    generandoLote: generarLoteMutation.isPending,
    aplicarAjuste: ajustarMutation.mutateAsync,
    aplicandoAjuste: ajustarMutation.isPending,
  };
}

export function useObligacionDetalle(idObligacion) {
  return useQuery({
    queryKey: FINANZAS_KEYS.obligacionDetalle(idObligacion),
    queryFn: () => finanzasService.obtenerObligacionDetalle(idObligacion),
    enabled: Boolean(idObligacion),
    staleTime: 30 * 1000,
  });
}

export function useCobranzas(filtrosPagos = {}) {
  const queryClient = useQueryClient();
  const invalidar = useInvalidarFinanzas();
  const limite = Number(filtrosPagos.limite ?? PAGINACION_LIMITE_DEFAULT);
  const { limite: _omitido, offset: _offsetOmitido, ...filtrosBase } = filtrosPagos;
  const queryKeyPagos = useMemo(
    () => [...FINANZAS_KEYS.pagos, { ...filtrosBase, limite }],
    [filtrosBase.idRepresentante, filtrosBase.estado, filtrosBase.metodoPago, filtrosBase.moneda, filtrosBase.fechaDesde, filtrosBase.fechaHasta, limite]
  );

  const pagosQuery = useInfiniteQuery({
    queryKey: queryKeyPagos,
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      finanzasService.listarPagos({
        ...filtrosBase,
        limite,
        offset: pageParam,
      }),
    getNextPageParam: (ultimaPagina, todasLasPaginas) =>
      obtenerSiguienteOffset(ultimaPagina, todasLasPaginas, 'pagos'),
    staleTime: 60 * 1000,
  });

  const saldosQuery = useQuery({
    queryKey: FINANZAS_KEYS.saldosFavor,
    queryFn: () => finanzasService.listarSaldosFavor({ soloPositivos: true }),
    staleTime: 60 * 1000,
  });

  const tasaQuery = useQuery({
    queryKey: FINANZAS_KEYS.tasas,
    queryFn: () => finanzasService.listarTasas({ limite: 5 }),
    staleTime: 60 * 1000,
  });

  const registrarPagoMutation = useMutation({
    mutationFn: (payload) => finanzasService.registrarPago(payload),
    onSuccess: invalidar,
  });

  const revertirPagoMutation = useMutation({
    mutationFn: ({ idPago, motivoReversion }) =>
      finanzasService.revertirPago(idPago, motivoReversion),
    onSuccess: invalidar,
  });

  const aplicarSaldoMutation = useMutation({
    mutationFn: (payload) => finanzasService.aplicarSaldoFavor(payload),
    onSuccess: invalidar,
  });

  const revertirConsumoMutation = useMutation({
    mutationFn: ({ idMovimiento, motivo }) =>
      finanzasService.revertirConsumoSaldoFavor(idMovimiento, motivo),
    onSuccess: invalidar,
  });

  const pagos = useMemo(
    () => deduplicarPorId(pagosQuery.data?.pages, 'pagos'),
    [pagosQuery.data?.pages]
  );
  const totalPagos = Number(pagosQuery.data?.pages?.[0]?.total ?? 0);

  return {
    tasaVigente: tasaQuery.data?.tasa_vigente || null,
    pagos,
    totalPagos,
    saldosFavor: saldosQuery.data?.representantes || [],
    totalSaldoFavorUsd: saldosQuery.data?.total_saldo_favor_usd || '0.00',
    cargandoPagos: pagosQuery.isLoading,
    cargandoSaldos: saldosQuery.isLoading,
    cargandoMasPagos: pagosQuery.isFetchingNextPage,
    tieneMasPagos: Boolean(pagosQuery.hasNextPage),
    cargarMasPagos: () => {
      if (pagosQuery.hasNextPage && !pagosQuery.isFetchingNextPage) {
        pagosQuery.fetchNextPage();
      }
    },
    refrescando:
      (pagosQuery.isRefetching && !pagosQuery.isLoading && !pagosQuery.isFetchingNextPage) ||
      (saldosQuery.isRefetching && !saldosQuery.isLoading),
    errorPagos: pagosQuery.error,
    errorSaldos: saldosQuery.error,
    recargarTodo: () =>
      Promise.all([
        recargarDesdePrimeraPagina(queryClient, queryKeyPagos, pagosQuery.refetch),
        saldosQuery.refetch(),
        tasaQuery.refetch(),
      ]),
    registrarPago: registrarPagoMutation.mutateAsync,
    registrandoPago: registrarPagoMutation.isPending,
    revertirPago: revertirPagoMutation.mutateAsync,
    revirtiendoPago: revertirPagoMutation.isPending,
    aplicarSaldoFavor: aplicarSaldoMutation.mutateAsync,
    aplicandoSaldo: aplicarSaldoMutation.isPending,
    revertirConsumoSaldoFavor: revertirConsumoMutation.mutateAsync,
    revirtiendoConsumo: revertirConsumoMutation.isPending,
  };
}

export function usePagoDetalle(idPago) {
  return useQuery({
    queryKey: FINANZAS_KEYS.pagoDetalle(idPago),
    queryFn: () => finanzasService.obtenerPagoDetalle(idPago),
    enabled: Boolean(idPago),
    staleTime: 20 * 1000,
  });
}

export function useEstadoCuentaRepresentante(idRepresentante) {
  return useQuery({
    queryKey: FINANZAS_KEYS.estadoCuenta(idRepresentante),
    queryFn: () => finanzasService.obtenerEstadoCuentaRepresentante(idRepresentante),
    enabled: Boolean(idRepresentante),
    staleTime: 30 * 1000,
  });
}

export function useGastos(filtros = {}) {
  const invalidar = useInvalidarFinanzas();

  const gastosQuery = useQuery({
    queryKey: [...FINANZAS_KEYS.gastos, filtros],
    queryFn: () => finanzasService.listarGastos(filtros),
    staleTime: 60 * 1000,
  });

  const tasaQuery = useQuery({
    queryKey: FINANZAS_KEYS.tasas,
    queryFn: () => finanzasService.listarTasas({ limite: 5 }),
    staleTime: 60 * 1000,
  });

  const registrarMutation = useMutation({
    mutationFn: (payload) => finanzasService.registrarGasto(payload),
    onSuccess: invalidar,
  });

  const anularMutation = useMutation({
    mutationFn: ({ idGasto, motivoAnulacion }) =>
      finanzasService.anularGasto(idGasto, motivoAnulacion),
    onSuccess: invalidar,
  });

  return {
    tasaVigente: tasaQuery.data?.tasa_vigente || null,
    gastos: gastosQuery.data?.gastos || [],
    total: gastosQuery.data?.total ?? 0,
    cargando: gastosQuery.isLoading,
    refrescando: gastosQuery.isRefetching && !gastosQuery.isLoading,
    error: gastosQuery.error,
    recargar: () => Promise.all([gastosQuery.refetch(), tasaQuery.refetch()]),
    registrarGasto: registrarMutation.mutateAsync,
    registrandoGasto: registrarMutation.isPending,
    anularGasto: anularMutation.mutateAsync,
    anulandoGasto: anularMutation.isPending,
  };
}
