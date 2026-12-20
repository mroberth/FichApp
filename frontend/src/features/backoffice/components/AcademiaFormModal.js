import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { FormModal } from '../../../shared/components/FormModal';
import { Input } from '../../../shared/components/Input';
import { Select } from '../../../shared/components/Select';
import { ToggleCheck } from '../../../shared/components/ToggleCheck';
import { SPACING, TYPOGRAPHY } from '../../../shared/theme/tokens';
import { useTheme } from '../../../shared/theme/ThemeContext';
import {
  componerTelefonoVe,
  descomponerTelefonoVe,
  DIGITOS_ABONADO_VE,
  MAX_CLAVE,
  MAX_CORREO,
  MAX_NOMBRE,
  MAX_USUARIO,
  obtenerMaxCedula,
  obtenerReglaCedula,
  OPCIONES_PREFIJO_VE,
  OPCIONES_TIPO_CEDULA,
  sanitizarAbonadoVe,
  sanitizarCedula,
  sanitizarNombreUsuario,
  sanitizarSoloTexto,
} from '../../usuarios/validators/usuarioValidator';
import { backofficeService } from '../services/backofficeService';
import {
  componerRif,
  descomponerRif,
  MAX_NOMBRE_ACADEMIA,
  MAX_RIF_DIGITOS,
  OPCIONES_TIPO_RIF,
  OPCIONES_ZONA_HORARIA,
  REGLA_RIF,
  sanitizarNombreAcademia,
  sanitizarNumeroRif,
  validarFormularioAcademia,
} from '../validators/backofficeValidator';

const VALORES_INICIALES = {
  nombre: '',
  rifTipo: 'J',
  rifNumero: '',
  correo: '',
  telefonoPrefijo: '0412',
  telefonoAbonado: '',
  zonaHoraria: 'America/Caracas',
  logoUrl: '',
  incluirAdminInicial: true,
  adminNombre: '',
  adminApellido: '',
  adminTipoCedula: 'V',
  adminCedula: '',
  adminNombreUsuario: '',
  adminClave: '',
  adminCorreo: '',
  adminTelefonoPrefijo: '0412',
  adminTelefonoAbonado: '',
};

export function AcademiaFormModal({
  visible,
  academia = null,
  guardando = false,
  onGuardar,
  onCerrar,
}) {
  const { colors } = useTheme();
  const modoEdicion = Boolean(academia?.id);

  const [valores, setValores] = useState(VALORES_INICIALES);
  const [tocados, setTocados] = useState({});
  const [errorGeneral, setErrorGeneral] = useState('');
  const [disponibilidad, setDisponibilidad] = useState({
    verificando: false,
    nombre: '',
    documentoFiscal: '',
    adminNombreUsuario: '',
  });

  useEffect(() => {
    if (!visible) {
      return;
    }

    setErrorGeneral('');
    setTocados({});
    setDisponibilidad({
      verificando: false,
      nombre: '',
      documentoFiscal: '',
      adminNombreUsuario: '',
    });

    if (academia?.id) {
      const tel = descomponerTelefonoVe(academia.telefono);
      const rif = descomponerRif(academia.documento_fiscal);
      setValores({
        ...VALORES_INICIALES,
        nombre: academia.nombre || '',
        rifTipo: rif.tipo,
        rifNumero: rif.numero,
        correo: academia.correo || '',
        telefonoPrefijo: tel.prefijo,
        telefonoAbonado: tel.abonado,
        zonaHoraria: academia.zona_horaria || 'America/Caracas',
        logoUrl: academia.logo_url || '',
        incluirAdminInicial: false,
      });
    } else {
      setValores(VALORES_INICIALES);
    }
  }, [visible, academia]);

  const validacion = useMemo(
    () => validarFormularioAcademia(valores, { modoEdicion }),
    [valores, modoEdicion]
  );

  useEffect(() => {
    if (!visible) {
      return undefined;
    }

    const params = {};
    if (!validacion.errores.nombre && valores.nombre.trim()) {
      params.nombre = valores.nombre.trim();
    }
    const rifCompuesto = componerRif(valores.rifTipo, valores.rifNumero);
    if (!validacion.errores.rifNumero && rifCompuesto) {
      params.documentoFiscal = rifCompuesto;
    }
    if (
      !modoEdicion &&
      valores.incluirAdminInicial &&
      !validacion.errores.adminNombreUsuario &&
      valores.adminNombreUsuario.trim()
    ) {
      params.nombreUsuario = valores.adminNombreUsuario.trim();
    }

    if (academia?.id) {
      params.excluirId = academia.id;
    }

    if (!params.nombre && !params.documentoFiscal && !params.nombreUsuario) {
      setDisponibilidad({
        verificando: false,
        nombre: '',
        documentoFiscal: '',
        adminNombreUsuario: '',
      });
      return undefined;
    }

    let cancelado = false;
    setDisponibilidad((prev) => ({ ...prev, verificando: true }));

    const timer = setTimeout(async () => {
      try {
        const res = await backofficeService.verificarDisponibilidadAcademia(params);
        if (!cancelado) {
          setDisponibilidad({
            verificando: false,
            nombre:
              res?.nombre_disponible === false
                ? 'Ya existe una academia registrada con este nombre.'
                : '',
            documentoFiscal:
              res?.documento_fiscal_disponible === false
                ? 'Este documento fiscal ya está registrado en otra academia.'
                : '',
            adminNombreUsuario:
              res?.nombre_usuario_disponible === false
                ? 'Este nombre de usuario ya está en uso en la plataforma.'
                : '',
          });
        }
      } catch {
        if (!cancelado) {
          setDisponibilidad((prev) => ({ ...prev, verificando: false }));
        }
      }
    }, 400);

    return () => {
      cancelado = true;
      clearTimeout(timer);
    };
  }, [
    visible,
    modoEdicion,
    academia?.id,
    valores.nombre,
    valores.rifTipo,
    valores.rifNumero,
    valores.incluirAdminInicial,
    valores.adminNombreUsuario,
    validacion.errores.nombre,
    validacion.errores.rifNumero,
    validacion.errores.adminNombreUsuario,
  ]);

  const actualizar = (campo, valor) => {
    setErrorGeneral('');
    setTocados((prev) => ({ ...prev, [campo]: true }));
    setValores((prev) => ({ ...prev, [campo]: valor }));
  };

  const errorCampo = (campo, extra = '') => {
    if (extra) {
      return extra;
    }
    return tocados[campo] ? validacion.errores[campo] : '';
  };

  const telefonoDuplicado =
    !modoEdicion &&
    valores.incluirAdminInicial &&
    !validacion.errores.telefonoAbonado &&
    Boolean(valores.telefonoAbonado) &&
    Boolean(valores.adminTelefonoAbonado) &&
    componerTelefonoVe(valores.telefonoPrefijo, valores.telefonoAbonado) ===
      componerTelefonoVe(valores.adminTelefonoPrefijo, valores.adminTelefonoAbonado);

  const tieneConflictos = Boolean(
    disponibilidad.nombre ||
      disponibilidad.documentoFiscal ||
      telefonoDuplicado ||
      (!modoEdicion && valores.incluirAdminInicial && disponibilidad.adminNombreUsuario)
  );
  const puedeGuardar = validacion.esValido && !tieneConflictos && !disponibilidad.verificando;

  const manejarGuardar = async () => {
    if (!puedeGuardar) {
      return;
    }
    setErrorGeneral('');

    const payload = {
      nombre: valores.nombre.trim(),
      documento_fiscal: componerRif(valores.rifTipo, valores.rifNumero),
      correo: valores.correo.trim().toLowerCase() || null,
      telefono: componerTelefonoVe(valores.telefonoPrefijo, valores.telefonoAbonado),
      zona_horaria: valores.zonaHoraria,
      logo_url: valores.logoUrl.trim() || null,
    };

    if (!modoEdicion && valores.incluirAdminInicial) {
      payload.admin_inicial = {
        nombre: valores.adminNombre.trim(),
        apellido: valores.adminApellido.trim(),
        tipo_cedula: valores.adminTipoCedula,
        cedula: valores.adminCedula.trim(),
        nombre_usuario: valores.adminNombreUsuario.trim().toLowerCase(),
        clave: valores.adminClave,
        correo: valores.adminCorreo.trim().toLowerCase() || null,
        telefono: componerTelefonoVe(
          valores.adminTelefonoPrefijo,
          valores.adminTelefonoAbonado
        ),
      };
    }

    try {
      await onGuardar(payload);
    } catch (err) {
      setErrorGeneral(err?.message || 'No se pudo guardar la academia.');
    }
  };

  return (
    <FormModal
      visible={visible}
      titulo={modoEdicion ? 'Editar academia' : 'Nueva academia'}
      subtitulo={
        modoEdicion
          ? 'Actualiza los datos institucionales y de contacto.'
          : 'Registra el tenant y opcionalmente aprovisiona su administrador inicial.'
      }
      textoGuardar={modoEdicion ? 'Guardar cambios' : 'Crear academia'}
      guardando={guardando}
      puedeGuardar={puedeGuardar}
      errorGeneral={errorGeneral}
      onGuardar={manejarGuardar}
      onCerrar={onCerrar}
    >
      <Input
        etiqueta="Nombre de la academia"
        valor={valores.nombre}
        onChangeText={(txt) => actualizar('nombre', sanitizarNombreAcademia(txt))}
        placeholder="Ej. Academia Lara FC"
        regla="Entre 2 y 150 caracteres."
        error={errorCampo('nombre', disponibilidad.nombre)}
        maxLength={MAX_NOMBRE_ACADEMIA}
        mostrarContador
      />

      <View style={styles.filaDoble}>
        <View style={styles.columnaTipo}>
          <Select
            etiqueta="Tipo"
            valor={valores.rifTipo}
            opciones={OPCIONES_TIPO_RIF}
            onSeleccionar={(v) => actualizar('rifTipo', v)}
            tituloModal="Tipo de RIF"
          />
        </View>
        <View style={styles.columnaLarga}>
          <Input
            etiqueta="RIF (opcional)"
            valor={valores.rifNumero}
            onChangeText={(txt) => actualizar('rifNumero', sanitizarNumeroRif(txt))}
            placeholder="123456789"
            regla={REGLA_RIF}
            error={errorCampo('rifNumero', disponibilidad.documentoFiscal)}
            keyboardType="numeric"
            maxLength={MAX_RIF_DIGITOS}
            mostrarContador
          />
        </View>
      </View>

      <Input
        etiqueta="Correo institucional (opcional)"
        valor={valores.correo}
        onChangeText={(txt) => actualizar('correo', txt.trim().toLowerCase())}
        placeholder="contacto@academia.com"
        regla="Formato de correo válido."
        error={errorCampo('correo')}
        keyboardType="email-address"
        autoCapitalize="none"
        maxLength={MAX_CORREO}
        mostrarContador
      />

      <View style={styles.filaDoble}>
        <View style={styles.columnaCorta}>
          <Select
            etiqueta="Prefijo"
            valor={valores.telefonoPrefijo}
            opciones={OPCIONES_PREFIJO_VE}
            onSeleccionar={(v) => actualizar('telefonoPrefijo', v)}
            tituloModal="Prefijo móvil"
          />
        </View>
        <View style={styles.columnaLarga}>
          <Input
            etiqueta="Teléfono (opcional)"
            valor={valores.telefonoAbonado}
            onChangeText={(txt) => actualizar('telefonoAbonado', sanitizarAbonadoVe(txt))}
            placeholder="1234567"
            regla="7 dígitos de abonado."
            error={errorCampo('telefonoAbonado')}
            keyboardType="numeric"
            maxLength={DIGITOS_ABONADO_VE}
            mostrarContador
          />
        </View>
      </View>

      <Select
        etiqueta="Zona horaria"
        valor={valores.zonaHoraria}
        opciones={OPCIONES_ZONA_HORARIA}
        onSeleccionar={(v) => actualizar('zonaHoraria', v)}
        tituloModal="Seleccionar zona horaria"
        regla="Usada para cortes diarios y tasa BCV."
      />

      <Input
        etiqueta="URL del logotipo (opcional)"
        valor={valores.logoUrl}
        onChangeText={(txt) => actualizar('logoUrl', txt.trim())}
        placeholder="https://..."
        regla="Enlace público HTTPS de la insignia del club."
        error={errorCampo('logoUrl')}
        autoCapitalize="none"
        keyboardType="url"
        maxLength={300}
        mostrarContador
      />

      {!modoEdicion ? (
        <View style={[styles.bloqueAdmin, { borderTopColor: colors.borderSubtle }]}>
          <ToggleCheck
            etiqueta="Crear administrador inicial ahora"
            descripcion="Aprovisiona de una vez la cuenta principal que operará esta academia."
            valor={valores.incluirAdminInicial}
            onCambiar={(v) => actualizar('incluirAdminInicial', v)}
          />

          {valores.incluirAdminInicial ? (
            <View style={styles.camposAdmin}>
              <Text style={[TYPOGRAPHY.sectionTitle, { color: colors.textPrimary }]}>
                Administrador inicial
              </Text>

              <Input
                etiqueta="Nombre"
                valor={valores.adminNombre}
                onChangeText={(txt) => actualizar('adminNombre', sanitizarSoloTexto(txt))}
                placeholder="Ej. Carlos"
                regla="Solo letras. Máximo 50 caracteres."
                error={errorCampo('adminNombre')}
                maxLength={MAX_NOMBRE}
                mostrarContador
              />

              <Input
                etiqueta="Apellido"
                valor={valores.adminApellido}
                onChangeText={(txt) => actualizar('adminApellido', sanitizarSoloTexto(txt))}
                placeholder="Ej. Mendoza"
                regla="Solo letras. Máximo 50 caracteres."
                error={errorCampo('adminApellido')}
                maxLength={MAX_NOMBRE}
                mostrarContador
              />

              <View style={styles.filaDoble}>
                <View style={styles.columnaTipo}>
                  <Select
                    etiqueta="Tipo"
                    valor={valores.adminTipoCedula}
                    opciones={OPCIONES_TIPO_CEDULA}
                    onSeleccionar={(v) => {
                      actualizar('adminTipoCedula', v);
                      actualizar('adminCedula', sanitizarCedula(valores.adminCedula, v));
                    }}
                    tituloModal="Tipo de documento"
                  />
                </View>
                <View style={styles.columnaLarga}>
                  <Input
                    etiqueta="Cédula / Documento"
                    valor={valores.adminCedula}
                    onChangeText={(txt) =>
                      actualizar('adminCedula', sanitizarCedula(txt, valores.adminTipoCedula))
                    }
                    placeholder="21456789"
                    regla={obtenerReglaCedula(valores.adminTipoCedula)}
                    error={errorCampo('adminCedula')}
                    keyboardType={valores.adminTipoCedula === 'P' ? 'default' : 'numeric'}
                    autoCapitalize="characters"
                    maxLength={obtenerMaxCedula(valores.adminTipoCedula)}
                    mostrarContador
                  />
                </View>
              </View>

              <Input
                etiqueta="Nombre de usuario"
                valor={valores.adminNombreUsuario}
                onChangeText={(txt) =>
                  actualizar('adminNombreUsuario', sanitizarNombreUsuario(txt))
                }
                placeholder="Ej. lara_admin"
                regla="Entre 3 y 20 caracteres en minúsculas sin espacios."
                error={errorCampo('adminNombreUsuario', disponibilidad.adminNombreUsuario)}
                autoCapitalize="none"
                maxLength={MAX_USUARIO}
                mostrarContador
              />

              <Input
                etiqueta="Contraseña inicial"
                valor={valores.adminClave}
                onChangeText={(txt) => actualizar('adminClave', txt.replace(/\s/g, ''))}
                placeholder="Ej. Admin2026*"
                regla="8–32 caracteres: mayúscula, minúscula, número y símbolo."
                error={errorCampo('adminClave')}
                seguro
                autoCapitalize="none"
                maxLength={MAX_CLAVE}
                mostrarContador
              />

              <Input
                etiqueta="Correo del administrador (opcional)"
                valor={valores.adminCorreo}
                onChangeText={(txt) => actualizar('adminCorreo', txt.trim().toLowerCase())}
                placeholder="admin@academia.com"
                regla="Opcional. Formato de correo válido."
                error={errorCampo('adminCorreo')}
                keyboardType="email-address"
                autoCapitalize="none"
                maxLength={MAX_CORREO}
                mostrarContador
              />

              <View style={styles.filaDoble}>
                <View style={styles.columnaCorta}>
                  <Select
                    etiqueta="Prefijo"
                    valor={valores.adminTelefonoPrefijo}
                    opciones={OPCIONES_PREFIJO_VE}
                    onSeleccionar={(v) => actualizar('adminTelefonoPrefijo', v)}
                    tituloModal="Prefijo móvil"
                  />
                </View>
                <View style={styles.columnaLarga}>
                  <Input
                    etiqueta="Teléfono (opcional)"
                    valor={valores.adminTelefonoAbonado}
                    onChangeText={(txt) =>
                      actualizar('adminTelefonoAbonado', sanitizarAbonadoVe(txt))
                    }
                    placeholder="7654321"
                    regla="7 dígitos de abonado."
                    error={errorCampo(
                      'adminTelefonoAbonado',
                      telefonoDuplicado ? validacion.errores.adminTelefonoAbonado : ''
                    )}
                    keyboardType="numeric"
                    maxLength={DIGITOS_ABONADO_VE}
                    mostrarContador
                  />
                </View>
              </View>
            </View>
          ) : null}
        </View>
      ) : null}
    </FormModal>
  );
}

const styles = StyleSheet.create({
  filaDoble: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm,
  },
  columnaTipo: {
    width: 96,
  },
  columnaCorta: {
    width: 112,
  },
  columnaLarga: {
    flex: 1,
  },
  bloqueAdmin: {
    borderTopWidth: 1,
    paddingTop: SPACING.base,
    gap: SPACING.base,
  },
  camposAdmin: {
    gap: SPACING.base,
  },
});
