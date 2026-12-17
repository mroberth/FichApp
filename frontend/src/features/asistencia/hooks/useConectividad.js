import { useEffect, useRef, useState } from 'react';
import NetInfo from '@react-native-community/netinfo';

function interpretarConectividad(estado) {
  if (!estado) {
    return true;
  }
  if (estado.isConnected === false) {
    return false;
  }
  if (estado.isInternetReachable === false) {
    return false;
  }
  return Boolean(estado.isConnected);
}

export function useConectividad({ onReconectar } = {}) {
  const [enLinea, setEnLinea] = useState(true);
  const [tipoRed, setTipoRed] = useState('unknown');
  const [verificando, setVerificando] = useState(true);
  const anteriorRef = useRef(true);
  const onReconectarRef = useRef(onReconectar);

  useEffect(() => {
    onReconectarRef.current = onReconectar;
  }, [onReconectar]);

  useEffect(() => {
    let activo = true;

    const aplicarEstado = (estado) => {
      if (!activo) {
        return;
      }
      const conectado = interpretarConectividad(estado);
      const estabaDesconectado = anteriorRef.current === false;
      anteriorRef.current = conectado;

      setEnLinea(conectado);
      setTipoRed(estado?.type || 'unknown');
      setVerificando(false);

      if (estabaDesconectado && conectado && typeof onReconectarRef.current === 'function') {
        onReconectarRef.current();
      }
    };

    NetInfo.fetch()
      .then(aplicarEstado)
      .catch(() => {
        if (activo) {
          setVerificando(false);
        }
      });

    const unsubscribe = NetInfo.addEventListener(aplicarEstado);

    return () => {
      activo = false;
      unsubscribe();
    };
  }, []);

  return {
    enLinea,
    tipoRed,
    verificando,
  };
}
