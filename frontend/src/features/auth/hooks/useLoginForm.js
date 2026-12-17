import { useEffect, useMemo, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { sessionStorage } from '../../../shared/storage/sessionStorage';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/authService';
import {
  sanitizarNombreUsuario,
  validarClave,
  validarFormularioLogin,
  validarNombreUsuario,
} from '../validators/loginValidator';

const CODIGOS_BLOQUEO = new Set([
  'CUENTA_BLOQUEADA_TEMPORALMENTE',
  'LIMITE_PETICIONES_EXCEDIDO',
]);

export function useLoginForm() {
  const { establecerSesion } = useAuth();

  const [nombreUsuario, setNombreUsuario] = useState('');
  const [clave, setClave] = useState('');
  const [recordarUsuario, setRecordarUsuario] = useState(false);
  const [tocado, setTocado] = useState({ nombreUsuario: false, clave: false });
  const [alerta, setAlerta] = useState(null);
  const [intentosFallidos, setIntentosFallidos] = useState(0);

  useEffect(() => {
    let activo = true;

    async function cargarUsuarioRecordado() {
      const guardado = await sessionStorage.obtenerUsuarioRecordado();
      if (activo && guardado) {
        setNombreUsuario(sanitizarNombreUsuario(guardado));
        setRecordarUsuario(true);
      }
    }

    cargarUsuarioRecordado();

    return () => {
      activo = false;
    };
  }, []);

  const mutacionLogin = useMutation({
    mutationFn: authService.iniciarSesion,
    onSuccess: async (datos) => {
      setAlerta(null);
      setIntentosFallidos(0);
      if (recordarUsuario) {
        await sessionStorage.guardarUsuarioRecordado(nombreUsuario);
      } else {
        await sessionStorage.limpiarUsuarioRecordado();
      }
      await establecerSesion(datos);
    },
    onError: (error) => {
      const esBloqueo = CODIGOS_BLOQUEO.has(error?.codigo) || error?.status === 429;
      if (error?.codigo === 'CREDENCIALES_INVALIDAS' || error?.status === 401) {
        setIntentosFallidos((cantidad) => cantidad + 1);
      }
      setAlerta({
        tipo: esBloqueo ? 'warning' : 'danger',
        titulo: esBloqueo ? 'Acceso bloqueado temporalmente' : 'No se pudo iniciar sesión',
        mensaje:
          error?.mensaje ||
          error?.message ||
          'Verifica tus credenciales e intenta nuevamente.',
      });
    },
  });

  const validacion = useMemo(
    () => validarFormularioLogin({ nombreUsuario, clave }),
    [nombreUsuario, clave]
  );

  const cambiarNombreUsuario = (texto) => {
    const limpio = sanitizarNombreUsuario(texto);
    if (limpio !== nombreUsuario) {
      setIntentosFallidos(0);
    }
    setNombreUsuario(limpio);
    if (!tocado.nombreUsuario) {
      setTocado((prev) => ({ ...prev, nombreUsuario: true }));
    }
    if (alerta) {
      setAlerta(null);
    }
  };

  const cambiarClave = (texto) => {
    setClave(texto);
    if (!tocado.clave) {
      setTocado((prev) => ({ ...prev, clave: true }));
    }
    if (alerta) {
      setAlerta(null);
    }
  };

  const alternarRecordarUsuario = (nuevoValor) => {
    setRecordarUsuario(Boolean(nuevoValor));
  };

  const enviar = () => {
    setTocado({ nombreUsuario: true, clave: true });
    if (!validacion.esValido || mutacionLogin.isPending) {
      return;
    }
    setAlerta(null);
    mutacionLogin.mutate({ nombreUsuario, clave });
  };

  const erroresVisibles = {
    nombreUsuario: tocado.nombreUsuario ? validarNombreUsuario(nombreUsuario) : '',
    clave: tocado.clave ? validarClave(clave) : '',
  };

  return {
    nombreUsuario,
    clave,
    recordarUsuario,
    errores: erroresVisibles,
    alerta,
    intentosFallidos,
    puedeEnviar: validacion.esValido && !mutacionLogin.isPending,
    enviando: mutacionLogin.isPending,
    cambiarNombreUsuario,
    cambiarClave,
    alternarRecordarUsuario,
    enviar,
  };
}
