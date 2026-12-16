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

## 5. Receta: Validación Asíncrona con Debounce en Formularios (Frontend v2)
Permite verificar duplicados (cédula, usuario, correo, teléfono) contra endpoints `/disponibilidad` mediante `useEffect` con limpieza de timer (400ms), evitando saturar el `RateLimitMiddleware`:

```javascript
useEffect(() => {
  if (!visible) return undefined;

  const params = {};
  if (!validacion.errores.cedula && valores.cedula) {
    params.tipoCedula = valores.tipoCedula;
    params.cedula = valores.cedula;
  }
  if (!Object.keys(params).length) return undefined;

  let cancelado = false;
  setDisponibilidad((prev) => ({ ...prev, verificando: true }));

  const timer = setTimeout(async () => {
    try {
      const res = await servicio.verificarDisponibilidad(params);
      if (!cancelado) {
        setDisponibilidad({
          verificando: false,
          cedula: res?.cedula_disponible === false ? 'Esta cédula ya está registrada.' : '',
        });
      }
    } catch {
      if (!cancelado) setDisponibilidad((prev) => ({ ...prev, verificando: false }));
    }
  }, 400);

  return () => {
    cancelado = true;
    clearTimeout(timer);
  };
}, [visible, valores.tipoCedula, valores.cedula, validacion.errores.cedula]);
```

---

## 6. Receta: Selector Desplegable Modal (`Select` en `src/shared/components/Select.js`)
Permite seleccionar opciones discretas (tipo de documento, prefijo telefónico, modalidad, rol) en un Bottom Sheet ergonómico:

```javascript
import { Select } from '../../../shared/components/Select';

<Select
  etiqueta="Tipo"
  valor={valores.tipoCedula}
  opciones={[
    { valor: 'V', etiqueta: 'V', descripcion: 'Venezolano' },
    { valor: 'E', etiqueta: 'E', descripcion: 'Extranjero' },
  ]}
  onSeleccionar={(nuevoValor) => actualizarCampo('tipoCedula', nuevoValor)}
  tituloModal="Tipo de documento"
/>
```

---

## 7. Receta: Pantalla CRUD Estandarizada (`ListCrudScreen` en `src/features/<modulo>/screens/`)
Toda pantalla de listado y gestión CRUD se ensambla exclusivamente con los bloques compartidos de `src/shared/components/` y colores vía `useTheme()`:

```javascript
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ConfirmBottomSheet } from '../../../shared/components/ConfirmBottomSheet';
import { DataCard } from '../../../shared/components/DataCard';
import { FloatingActionButton } from '../../../shared/components/FloatingActionButton';
import { ScreenHeader } from '../../../shared/components/ScreenHeader';
import { SearchFilterBar } from '../../../shared/components/SearchFilterBar';
import { StateView } from '../../../shared/components/StateView';
import { Toast } from '../../../shared/components/Toast';
import { SPACING } from '../../../shared/theme/tokens';
import { useTheme } from '../../../shared/theme/ThemeContext';

const { colors } = useTheme();
const router = useRouter();

return (
  <View style={[styles.pantalla, { backgroundColor: colors.bgCanvas }]}>
    <ScreenHeader
      variante="compact"
      titulo="Nombre del Módulo"
      subtitulo="Subtítulo contextual"
      onVolver={() => router.navigate('/(app)/deportivo')}
    />

    <SearchFilterBar
      busqueda={busqueda}
      onCambiarBusqueda={setBusqueda}
      placeholder="Buscar registro..."
      filtros={FILTROS}
      filtroActivo={filtroActivo}
      onCambiarFiltro={setFiltroActivo}
      filtroExtra={<Select valor={estado} opciones={OPCIONES_ESTADO} onSeleccionar={setEstado} />}
    />

    {cargando ? (
      <StateView estado="loading" titulo="Cargando registros..." />
    ) : (
      <FlatList
        data={items}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listaContenido}
        refreshControl={
          <RefreshControl refreshing={refrescando} onRefresh={recargar} colors={[colors.brandInteractive]} />
        }
        ListEmptyComponent={
          <StateView estado="empty" titulo="Sin registros" mensaje="Presiona (+) para crear el primero." />
        }
        renderItem={({ item }) => (
          <DataCard
            iniciales="SM"
            titulo={item.nombre}
            subtitulo={item.subtitulo}
            badgeEtiqueta="Activo"
            badgeVariante="exito"
            onBadgePress={() => solicitarCambioEstado(item)}
            datosClave={[{ id: 'dato1', etiqueta: 'Dato', valor: item.valor1 }]}
            acciones={[{ id: 'editar', etiqueta: 'Editar', variante: 'primario', onPress: () => abrirEditar(item) }]}
          />
        )}
      />
    )}

    <FloatingActionButton onPress={abrirCrear} accessibilityLabel="Crear registro" />
    <Toast visible={toast.visible} mensaje={toast.mensaje} variante={toast.variante} onCerrar={cerrarToast} />
  </View>
);

const styles = StyleSheet.create({
  pantalla: { flex: 1 },
  listaContenido: { paddingHorizontal: SPACING.lg, paddingTop: SPACING.base, paddingBottom: 170 },
});
```

---

## 8. Receta: Tarjeta Estandarizada (`DataCard` en `src/shared/components/DataCard.js`)
Regla estricta de 3 zonas: máximo 2 datos clave visibles (`datosClave`) y máximo 2 botones en el pie (`acciones`). Toda 3ra acción secundaria vive tocando el `Badge` (`onBadgePress`) o dentro del `FormModal` de edición:

```javascript
<DataCard
  iniciales="SM"
  titulo="Santiago Morales"
  subtitulo="Sin cédula · 10 años"
  badgeEtiqueta="Activo"
  badgeVariante="exito"
  onBadgePress={() => abrirConfirmacionEstado(item)}
  datosClave={[
    { id: 'cat', etiqueta: 'Categoría', valor: 'Sub-11 Campo' },
    { id: 'tel', etiqueta: 'Emergencia', valor: '04141234567' },
  ]}
  acciones={[
    { id: 'ficha', etiqueta: 'Ficha médica', variante: 'primario', onPress: () => abrirFicha(item) },
    { id: 'editar', etiqueta: 'Editar', variante: 'secundario', onPress: () => abrirEditar(item) },
  ]}
/>
```

---

## 9. Receta: Formulario Modal Único (`FormModal` en `src/shared/components/FormModal.js`)
Todo formulario de creación o edición usa `FormModal` combinado con `Input`, `Select` y `ToggleCheck` (contrato único en español):

```javascript
<FormModal
  visible={modalVisible}
  titulo={modoEdicion ? 'Editar registro' : 'Nuevo registro'}
  subtitulo="Completa los datos requeridos."
  textoGuardar={modoEdicion ? 'Guardar cambios' : 'Crear registro'}
  guardando={guardando}
  puedeGuardar={puedeGuardar}
  errorGeneral={errorGeneral}
  onGuardar={manejarGuardar}
  onCerrar={() => setModalVisible(false)}
>
  <Input
    etiqueta="Nombre"
    valor={nombre}
    onChangeText={setNombre}
    regla="Solo letras. Máximo 50 caracteres."
    error={errores.nombre}
    maxLength={50}
    mostrarContador
  />

  <Select
    etiqueta="Género"
    valor={genero}
    opciones={OPCIONES_GENERO}
    onSeleccionar={setGenero}
    tituloModal="Seleccionar género"
  />

  <ToggleCheck
    etiqueta="Posee cédula de identidad"
    valor={poseeCedula}
    onCambiar={setPoseeCedula}
  />
</FormModal>
```
