# 🛠️ Skills.md — Procedimientos y Recetas de Código Reutilizables

Patrones y recetas estándar que el agente debe seguir obligatoriamente para generar código consistente en **FichApp**.

---

## 1. Receta: Data Transfer Object (DTO)
Los DTOs validan formato, tipos y presencia de campos antes de llegar al servicio. Son clases `readonly` inmutables.

```php
<?php

declare(strict_types=1);

namespace App\DTOs;

use App\Core\ExcepcionApi;
use App\Core\ErrorCodes;

final readonly class LoginDTO
{
    public function __construct(
        public string $nombreUsuario,
        public string $clave
    ) {}

    public static function desdePeticion(array $payload): self
    {
        $nombreUsuario = trim((string)($payload['nombre_usuario'] ?? ''));
        $clave = (string)($payload['clave'] ?? '');

        if ($nombreUsuario === '' || $clave === '') {
            throw new ExcepcionApi(
                'El nombre de usuario y la contraseña son requeridos.',
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        return new self(
            nombreUsuario: strtolower($nombreUsuario),
            clave: $clave
        );
    }
}
```

---

## 2. Receta: Controlador sin Clases (Despachador Funcional)
Los controladores extraen el payload JSON de la petición HTTP, instancian el DTO, ejecutan el servicio y emiten respuesta. Cero consultas SQL o lógica pesada aquí.

```php
<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\Respuesta;
use App\DTOs\LoginDTO;
use App\Services\AuthService;

function login(array $peticion, AuthService $authService): void
{
    $dto = LoginDTO::desdePeticion($peticion['body'] ?? []);
    $resultado = $authService->autenticar($dto);
    
    Respuesta::exito($resultado, 200);
}

function logout(array $peticion, AuthService $authService): void
{
    $token = $peticion['token_bearer'] ?? '';
    $authService->cerrarSesion($token);

    Respuesta::exito(['mensaje' => 'Sesión cerrada exitosamente.'], 200);
}
```

---

## 3. Receta: Repositorio PDO
Consultas SQL preparadas con tipos nativos de PDO. Siempre filtran por `id_academia` en tablas de negocio.

```php
<?php

declare(strict_types=1);

namespace App\Repositories;

use PDO;

final class UsuarioRepository
{
    public function __construct(private PDO $db) {}

    public function buscarPorNombreUsuario(string $nombreUsuario): ?array
    {
        $sql = "SELECT u.id, u.id_academia, u.id_rol, u.nombre, u.apellido, 
                       u.tipo_cedula, u.cedula, u.nombre_usuario, u.clave_hash, 
                       u.estado, r.codigo AS rol_codigo
                FROM seguridad.usuario u
                INNER JOIN seguridad.rol r ON r.id = u.id_rol
                WHERE LOWER(u.nombre_usuario) = LOWER(:nombre_usuario)
                LIMIT 1";

        $stmt = $this->db->prepare($sql);
        $stmt->execute(['nombre_usuario' => $nombreUsuario]);
        $registro = $stmt->fetch(PDO::FETCH_ASSOC);

        return $registro ?: null;
    }
}
```

---

## 4. Receta: Servicio de Dominio y Transacciones
Orquesta la lógica del caso de uso, valida reglas de negocio, maneja transacciones PDO y audita.

```php
<?php

declare(strict_types=1);

namespace App\Services;

use App\Core\Database;
use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;
use App\DTOs\LoginDTO;
use App\Repositories\RateLimitRepository;
use App\Repositories\SesionTokenRepository;
use App\Repositories\UsuarioRepository;

final class AuthService
{
    public function __construct(
        private UsuarioRepository $usuarioRepo,
        private SesionTokenRepository $sesionRepo,
        private RateLimitService $rateLimitService,
        private Database $db
    ) {}

    public function autenticar(LoginDTO $dto): array
    {
        $claveLockout = 'login:user:' . $dto->nombreUsuario;

        if ($this->rateLimitService->estaBloqueado($claveLockout)) {
            throw new ExcepcionApi(
                'Tu cuenta ha sido bloqueada temporalmente por intentos fallidos. Intenta más tarde.',
                ErrorCodes::CUENTA_BLOQUEADA_TEMPORALMENTE,
                429
            );
        }

        $usuario = $this->usuarioRepo->buscarPorNombreUsuario($dto->nombreUsuario);

        if (!$usuario || !password_verify($dto->clave, $usuario['clave_hash'])) {
            $this->rateLimitService->registrarFallo($claveLockout, maxIntentos: 5, minutosBloqueo: 15);
            throw new ExcepcionApi(
                'Credenciales de acceso incorrectas.',
                ErrorCodes::CREDENCIALES_INVALIDAS,
                401
            );
        }

        if ($usuario['estado'] !== 'activo') {
            throw new ExcepcionApi(
                'El usuario no tiene acceso activo al sistema.',
                ErrorCodes::USUARIO_INACTIVO,
                403
            );
        }

        // Éxito: limpiar contador de fallos
        $this->rateLimitService->limpiar($claveLockout);

        // Generar token Bearer criptográfico y persistir en sesion_token
        $tokenPlano = bin2hex(random_bytes(32));
        $tokenHash = hash('sha256', $tokenPlano);

        $this->sesionRepo->crear([
            'id_usuario' => $usuario['id'],
            'token_hash' => $tokenHash,
            'ip_origen' => $_SERVER['REMOTE_ADDR'] ?? null,
            'user_agent' => $_SERVER['HTTP_USER_AGENT'] ?? null,
            'expira_en' => date('Y-m-d H:i:s', strtotime('+30 days'))
        ]);

        return [
            'token' => $tokenPlano,
            'usuario' => [
                'id' => $usuario['id'],
                'nombre' => $usuario['nombre'],
                'apellido' => $usuario['apellido'],
                'nombre_usuario' => $usuario['nombre_usuario'],
                'rol' => $usuario['rol_codigo'],
                'id_academia' => $usuario['id_academia']
            ]
        ];
    }
}
```

---

## 5. Receta: Validación Asíncrona con Debounce en Formularios (Frontend)
Permite verificar duplicados (cédula, usuario, correo, teléfono) contra endpoints `/disponibilidad` sin saturar la red ni bloquear la escritura del usuario.

```javascript
// Timers en refs para evitar solapamientos
const timerDebounce = useRef(null);

const manejarCambioInput = (texto) => {
  const sanitizado = sanitizarTexto(texto);
  setValor(sanitizado);
  setAviso(null);

  const res = validarSintaxis(sanitizado);
  if (!res.valido) {
    setError(res.mensaje);
    if (timerDebounce.current) clearTimeout(timerDebounce.current);
    setVerificando(false);
    return;
  }

  setError(null);

  // Debounce de 400ms antes del llamado HTTP
  if (timerDebounce.current) clearTimeout(timerDebounce.current);
  setVerificando(true);

  timerDebounce.current = setTimeout(async () => {
    try {
      const resp = await servicio.verificarDisponibilidad({ campo: sanitizado });
      if (resp && resp.disponible === false) {
        setError('El valor ya se encuentra registrado.');
        setAviso(null);
      } else if (resp && resp.disponible === true) {
        setError(null);
        setAviso('✓ Disponible');
      }
    } catch {
      // Manejo de error de red silencioso sin bloquear al usuario
    } finally {
      setVerificando(false);
    }
  }, 400);
};
```

---

## 6. Receta: Selector Desplegable Modal (`Select.js` en Frontend)
Permite seleccionar opciones discretas (tipo de documento, prefijo telefónico, modalidad) sin ocupar espacio horizontal excesivo ni requerir librerías externas.

```javascript
import { Select } from '../components/Select';

<Select
  valor={valorSeleccionado}
  opciones={[
    { valor: 'V', etiqueta: 'V — Venezolano', etiquetaCorta: 'V' },
    { valor: 'E', etiqueta: 'E — Extranjero', etiquetaCorta: 'E' },
  ]}
  onSeleccionar={(nuevoValor) => setValorSeleccionado(nuevoValor)}
  tituloModal="Tipo de Documento"
  anchoBoton={78} // Ancho fijo compacto para botones en línea con inputs
/>
```

---

## 7. Receta: Pantalla CRUD Estandarizada (`ListCrudScreen` en Frontend)
Toda pantalla de listado y gestión CRUD en `src/screens/` debe ensamblarse exclusivamente con los bloques estructurales base (prohibido escribir cabeceras, `<Modal>`, `<Svg>` o tarjetas ad-hoc):

```javascript
import { View, FlatList, RefreshControl, StyleSheet } from 'react-native';
import { ScreenHeader } from '../components/ScreenHeader';
import { SearchFilterBar } from '../components/SearchFilterBar';
import { DataCard } from '../components/DataCard';
import { StateView } from '../components/StateView';
import { FloatingActionButton } from '../components/FloatingActionButton';
import { ConfirmBottomSheet } from '../components/ConfirmBottomSheet';
import { Toast } from '../components/Toast';
import { COLORS, SPACING } from '../theme/tokens';

return (
  <View style={styles.pantalla}>
    <Toast visible={toast.visible} mensaje={toast.mensaje} tipo={toast.tipo} onCerrar={ocultarToast} />

    <ScreenHeader
      variante="compact"
      titulo="Nombre del Módulo"
      subtitulo={usuarioActual?.academia_nombre || 'Obelisco FC'}
      onVolver={onVolver}
      onCerrarSesion={onCerrarSesion}
    />

    <SearchFilterBar
      busqueda={busqueda}
      onCambiarBusqueda={setBusqueda}
      placeholder="Buscar registro..."
      selectores={[
        { etiqueta: 'Estado', valor: filtroEstado, opciones: OPCIONES_ESTADO, onSeleccionar: setFiltroEstado },
      ]}
    />

    {cargando && !refrescando ? (
      <StateView tipo="loading" titulo="Cargando registros..." />
    ) : (
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listaContenido}
        refreshControl={<RefreshControl refreshing={refrescando} onRefresh={refrescar} colors={[COLORS.brandPrimary]} />}
        ListEmptyComponent={
          <StateView
            tipo="empty"
            titulo="Sin registros"
            mensaje="Presiona (+) para crear el primero."
          />
        }
        renderItem={({ item }) => (
          <DataCard
            titulo={item.nombre}
            subtitulo={item.subtitulo}
            badgeEstado={{ texto: item.estado, variante: 'success', onPress: () => confirmarEstado(item) }}
            detalles={[{ etiqueta: 'Dato 1', valor: item.valor1 }]}
            acciones={[{ titulo: 'Editar', onPress: () => abrirEditar(item) }]}
          />
        )}
      />
    )}

    <FloatingActionButton onPress={abrirCrear} accessibilityLabel="Crear registro" />
  </View>
);

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: COLORS.bgCanvas },
  listaContenido: { padding: SPACING.base, paddingBottom: 130, gap: SPACING.md },
});
```

---

## 8. Receta: Tarjeta Estandarizada (`DataCard` en Frontend)
Regla estricta de 3 zonas: máximo 4 datos clave y máximo 2 botones en el pie. Si existe una 3ra acción secundaria (ej. Activar/Inactivar), vive al tocar `badgeEstado` o dentro del `FormModal` de edición:

```javascript
<DataCard
  avatarTexto="SM"
  titulo="Santiago Morales"
  subtitulo="Sin cédula • 10 años"
  badgeEstado={{
    texto: 'ACTIVO',
    variante: 'success',
    onPress: () => abrirConfirmacionEstado(item),
  }}
  badgesSecundarios={[
    { texto: 'Masculino', variante: 'neutral' },
    { texto: 'Ficha al día', variante: 'success' },
  ]}
  acciones={[
    { titulo: 'Ficha Médica', variante: 'primarySoft', icono: 'corazon', onPress: () => abrirFicha(item) },
    { titulo: 'Editar', variante: 'outline', icono: 'editar', onPress: () => abrirEditar(item) },
  ]}
/>
```

---

## 9. Receta: Formulario Modal Único (`FormModal` en Frontend)
Todo formulario de creación o edición usa `FormModal` (Bottom Sheet) combinado con `Input`, `Select`, `ToggleCheck` y `CalendarPickerModal`:

```javascript
<FormModal
  visible={modalVisible}
  titulo={modoEdicion ? 'Editar Registro' : 'Nuevo Registro'}
  subtitulo="Campos obligatorios marcados con *"
  textoGuardar={modoEdicion ? 'Guardar Cambios' : 'Registrar'}
  cargando={guardando}
  deshabilitadoGuardar={!formularioValido}
  errorGeneral={errorGeneral}
  onGuardar={manejarGuardar}
  onCerrar={() => setModalVisible(false)}
>
  <Input
    label="Nombre *"
    value={nombre}
    onChangeText={setNombre}
    maxLength={50}
    mostrarContador={true}
  />

  <Select
    valor={genero}
    opciones={OPCIONES_GENERO}
    onSeleccionar={setGenero}
    tituloModal="Seleccionar Género"
  />

  <ToggleCheck
    etiqueta="¿Posee Cédula de Identidad?"
    valor={poseeCedula}
    onCambiar={setPoseeCedula}
  />
</FormModal>
```
