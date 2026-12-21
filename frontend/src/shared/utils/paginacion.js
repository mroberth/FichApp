export const PAGINACION_LIMITE_DEFAULT = 30;

export function deduplicarPorId(paginas = [], claveLista, claveId = 'id') {
  const vistos = new Set();
  const resultado = [];

  for (const pagina of paginas || []) {
    const lista = Array.isArray(pagina?.[claveLista]) ? pagina[claveLista] : [];
    for (const item of lista) {
      const id = item?.[claveId];
      const key = id !== undefined && id !== null ? String(id) : null;
      if (key !== null) {
        if (vistos.has(key)) {
          continue;
        }
        vistos.add(key);
      }
      resultado.push(item);
    }
  }

  return resultado;
}

export function obtenerSiguienteOffset(ultimaPagina, todasLasPaginas, claveLista) {
  const listaUltima = Array.isArray(ultimaPagina?.[claveLista])
    ? ultimaPagina[claveLista]
    : [];
  if (listaUltima.length === 0) {
    return undefined;
  }

  const total = Number(ultimaPagina?.total ?? 0);
  let acumulados = 0;
  for (const pagina of todasLasPaginas || []) {
    const lista = Array.isArray(pagina?.[claveLista]) ? pagina[claveLista] : [];
    acumulados += lista.length;
  }

  if (total > 0 && acumulados >= total) {
    return undefined;
  }

  const limitePagina = Number(ultimaPagina?.limite ?? 0);
  if (limitePagina > 0 && listaUltima.length < limitePagina) {
    return undefined;
  }

  return acumulados;
}

export async function recargarDesdePrimeraPagina(queryClient, queryKey, refetch) {
  queryClient.setQueryData(queryKey, (actual) => {
    if (!actual || !Array.isArray(actual.pages) || actual.pages.length <= 1) {
      return actual;
    }
    return {
      pages: actual.pages.slice(0, 1),
      pageParams: Array.isArray(actual.pageParams) ? actual.pageParams.slice(0, 1) : [0],
    };
  });
  return refetch();
}
