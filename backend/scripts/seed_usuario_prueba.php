<?php

declare(strict_types=1);

define('BASE_PATH', dirname(__DIR__) . '/');

require_once BASE_PATH . 'vendor/autoload.php';

if (file_exists(BASE_PATH . '.env')) {
    $dotenv = Dotenv\Dotenv::createImmutable(BASE_PATH);
    $dotenv->load();
}

require_once BASE_PATH . 'app/bootstrap.php';

use App\Core\Database;

try {
    $db = Database::obtenerInstancia();
    $pdo = $db->obtenerPdo();

    echo "==> Conectado exitosamente a PostgreSQL (" . env('DB_NAME') . ")\n";

    // 1. Verificar o crear academia piloto (Obelisco FC)
    $stmtAcademia = $pdo->prepare("SELECT id FROM seguridad.academia WHERE nombre = :nombre LIMIT 1");
    $stmtAcademia->execute(['nombre' => 'Obelisco FC']);
    $academia = $stmtAcademia->fetch();

    if (!$academia) {
        $stmtInsertAcademia = $pdo->prepare("
            INSERT INTO seguridad.academia (nombre, documento_fiscal, estado, zona_horaria)
            VALUES (:nombre, :rif, 'activo', 'America/Caracas')
            RETURNING id
        ");
        $stmtInsertAcademia->execute([
            'nombre' => 'Obelisco FC',
            'rif' => 'J-12345678-0'
        ]);
        $academiaId = $stmtInsertAcademia->fetchColumn();
        echo "==> Academia creada: Obelisco FC (ID: {$academiaId})\n";
    } else {
        $academiaId = $academia['id'];
        echo "==> Academia existente: Obelisco FC (ID: {$academiaId})\n";
    }

    // 2. Obtener rol de administrador
    $stmtRol = $pdo->prepare("SELECT id FROM seguridad.rol WHERE codigo = 'administrador' LIMIT 1");
    $stmtRol->execute();
    $idRolAdmin = $stmtRol->fetchColumn();

    if (!$idRolAdmin) {
        throw new RuntimeException("El rol 'administrador' no existe en seguridad.rol. Asegúrate de haber importado databases/fichapp_schema.sql.");
    }

    // 3. Crear usuario administrador de prueba
    $nombreUsuario = 'admin';
    $clavePlana = 'Admin123*';
    $claveHash = password_hash($clavePlana, PASSWORD_BCRYPT, ['cost' => 12]);

    $stmtUsuario = $pdo->prepare("
        SELECT id FROM seguridad.usuario 
        WHERE LOWER(nombre_usuario) = LOWER(:usuario) 
          AND id_academia = :id_academia
        LIMIT 1
    ");
    $stmtUsuario->execute([
        'usuario' => $nombreUsuario,
        'id_academia' => $academiaId
    ]);
    $usuarioExistente = $stmtUsuario->fetch();

    if ($usuarioExistente) {
        // Actualizar clave para asegurar acceso
        $stmtUpdate = $pdo->prepare("
            UPDATE seguridad.usuario 
            SET clave_hash = :clave_hash, estado = 'activo'
            WHERE id = :id
        ");
        $stmtUpdate->execute([
            'clave_hash' => $claveHash,
            'id' => $usuarioExistente['id']
        ]);
        echo "==> Usuario '{$nombreUsuario}' actualizado con nueva clave.\n";
    } else {
        $stmtInsertUser = $pdo->prepare("
            INSERT INTO seguridad.usuario (
                id_academia, id_rol, nombre, apellido, tipo_cedula,
                cedula, nombre_usuario, correo, telefono, clave_hash, estado
            ) VALUES (
                :id_academia, :id_rol, :nombre, :apellido, :tipo_cedula,
                :cedula, :nombre_usuario, :correo, :telefono, :clave_hash, 'activo'
            )
        ");
        $stmtInsertUser->execute([
            'id_academia' => $academiaId,
            'id_rol' => $idRolAdmin,
            'nombre' => 'Administrador',
            'apellido' => 'Obelisco',
            'tipo_cedula' => 'V',
            'cedula' => '12345678',
            'nombre_usuario' => $nombreUsuario,
            'correo' => 'admin@obeliscofc.com',
            'telefono' => '04141234567',
            'clave_hash' => $claveHash
        ]);
        echo "==> Usuario '{$nombreUsuario}' creado exitosamente.\n";
    }

    echo "\n--------------------------------------------------\n";
    echo "CREDENCIALES DE PRUEBA LISTAS PARA POSTMAN:\n";
    echo "URL:            http://localhost:8080/api/v1/auth/login\n";
    echo "Método:         POST\n";
    echo "nombre_usuario: {$nombreUsuario}\n";
    echo "clave:          {$clavePlana}\n";
    echo "--------------------------------------------------\n";

} catch (Throwable $e) {
    echo "ERROR: " . $e->getMessage() . "\n";
    exit(1);
}
