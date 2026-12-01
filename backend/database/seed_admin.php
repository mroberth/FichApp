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
    $pdo = Database::obtenerInstancia()->obtenerPdo();

    // 1. Asegurar roles base
    $pdo->exec("
        INSERT INTO seguridad.rol (codigo, nombre, descripcion) VALUES
            ('superadmin', 'Superadministrador', 'Control global de la plataforma SaaS y gestión de tenants'),
            ('administrador', 'Administrador de Academia', 'Gestión integral deportiva, directiva, cobranza y caja'),
            ('entrenador', 'Entrenador / Cuerpo Técnico', 'Gestión de planteles asignados y asistencia en cancha')
        ON CONFLICT (codigo) DO NOTHING;
    ");

    // 2. Asegurar academia piloto (Obelisco FC)
    $stmt = $pdo->prepare("SELECT id FROM seguridad.academia WHERE nombre = 'Obelisco FC' LIMIT 1");
    $stmt->execute();
    $idAcademia = $stmt->fetchColumn();

    if (!$idAcademia) {
        $stmt = $pdo->prepare("
            INSERT INTO seguridad.academia (nombre, documento_fiscal, estado)
            VALUES ('Obelisco FC', 'J-12345678-9', 'activo')
            RETURNING id
        ");
        $stmt->execute();
        $idAcademia = $stmt->fetchColumn();
        echo " [+] Academia 'Obelisco FC' creada (ID: {$idAcademia})\n";
    } else {
        echo " [✓] Academia 'Obelisco FC' encontrada (ID: {$idAcademia})\n";
    }

    // 3. Obtener ID del rol administrador
    $stmt = $pdo->prepare("SELECT id FROM seguridad.rol WHERE codigo = 'administrador' LIMIT 1");
    $stmt->execute();
    $idRol = (int)$stmt->fetchColumn();

    // 4. Crear o sincronizar usuario obelisco_admin
    $clavePlana = 'Admin2026*';
    $claveHash = password_hash($clavePlana, PASSWORD_BCRYPT);

    // Buscar si ya existe por nombre_usuario o por la cédula asignada
    $stmt = $pdo->prepare("
        SELECT id, nombre_usuario, tipo_cedula, cedula 
        FROM seguridad.usuario 
        WHERE LOWER(nombre_usuario) = 'obelisco_admin'
           OR (id_academia = :id_academia AND tipo_cedula = 'V' AND cedula = '12345678')
        LIMIT 1
    ");
    $stmt->execute(['id_academia' => $idAcademia]);
    $usuarioExistente = $stmt->fetch(PDO::FETCH_ASSOC);

    if ($usuarioExistente) {
        $stmt = $pdo->prepare("
            UPDATE seguridad.usuario
            SET nombre_usuario = 'obelisco_admin',
                clave_hash = :clave_hash,
                estado = 'activo',
                id_academia = :id_academia,
                id_rol = :id_rol
            WHERE id = :id
        ");
        $stmt->execute([
            'clave_hash' => $claveHash,
            'id_academia' => $idAcademia,
            'id_rol' => $idRol,
            'id' => $usuarioExistente['id']
        ]);
        echo " [✓] Usuario existente (antiguo usuario: '{$usuarioExistente['nombre_usuario']}') actualizado a 'obelisco_admin' con la contraseña '{$clavePlana}'\n";
    } else {
        $stmt = $pdo->prepare("
            INSERT INTO seguridad.usuario (
                id_academia, id_rol, nombre, apellido, tipo_cedula, cedula,
                nombre_usuario, correo, telefono, clave_hash, estado
            ) VALUES (
                :id_academia, :id_rol, 'Administrador', 'Obelisco', 'V', '12345678',
                'obelisco_admin', 'admin@obeliscofc.com', '+584121234567', :clave_hash, 'activo'
            )
        ");
        $stmt->execute([
            'id_academia' => $idAcademia,
            'id_rol' => $idRol,
            'clave_hash' => $claveHash
        ]);
        echo " [+] Usuario 'obelisco_admin' creado exitosamente con contraseña '{$clavePlana}'\n";
    }

    // 5. Limpiar cualquier bloqueo previo por rate limit para este usuario
    $stmt = $pdo->prepare("DELETE FROM seguridad.rate_limit WHERE clave = 'login:user:obelisco_admin'");
    $stmt->execute();
    echo " [✓] Rate limit reseteado para 'obelisco_admin'\n";

    echo "\n Listo para iniciar sesión en Postman.\n";

} catch (\Throwable $e) {
    echo " [X] Error: " . $e->getMessage() . "\n";
    exit(1);
}
