<?php

declare(strict_types=1);

date_default_timezone_set('America/Caracas');

define('BASE_PATH', dirname(__DIR__) . '/');

require_once BASE_PATH . 'vendor/autoload.php';

if (file_exists(BASE_PATH . '.env')) {
    $dotenv = Dotenv\Dotenv::createImmutable(BASE_PATH);
    $dotenv->load();
}

require_once BASE_PATH . 'app/bootstrap.php';

use App\Core\Database;
use App\Core\DecimalMath;

/**
 * Seeder de datos realistas de demostración para Obelisco FC (Barquisimeto, VE).
 * Alimenta los 3 reportes estadísticos: Financiero, Asistencia (L/M/V) y Deportivo.
 *
 * Uso:
 *   php backend/database/seed_demo_obelisco.php
 *
 * Requisitos previos:
 *   php backend/database/seed_admin.php
 */

const CLAVE_ENTRENADOR_DEMO = 'Coach2026*';
const MARCADOR_IDEMPOTENCIA = 'DEMO-OBELISCO-';

const MESES_ES = [
    1 => 'Enero', 2 => 'Febrero', 3 => 'Marzo', 4 => 'Abril',
    5 => 'Mayo', 6 => 'Junio', 7 => 'Julio', 8 => 'Agosto',
    9 => 'Septiembre', 10 => 'Octubre', 11 => 'Noviembre', 12 => 'Diciembre',
];

function enteroDeterminista(string $semilla, int $min, int $max): int
{
    $hash = (int)sprintf('%u', crc32($semilla));
    return $min + ($hash % ($max - $min + 1));
}

function slugCorreo(string $texto): string
{
    $mapa = [
        'á' => 'a', 'é' => 'e', 'í' => 'i', 'ó' => 'o', 'ú' => 'u', 'ñ' => 'n',
        'Á' => 'a', 'É' => 'e', 'Í' => 'i', 'Ó' => 'o', 'Ú' => 'u', 'Ñ' => 'n',
    ];
    $limpio = strtr(mb_strtolower(trim($texto)), $mapa);
    $limpio = preg_replace('/[^a-z0-9]+/', '', $limpio) ?? 'familia';
    return $limpio !== '' ? $limpio : 'familia';
}

function generarFechaNacimiento(int $anio, string $claveSemilla, int $edadMinima = 3): string
{
    $hoy = new DateTimeImmutable('today');
    $mes = enteroDeterminista($claveSemilla . '-mes', 1, 12);
    $ultimoDia = (int)date('t', strtotime(sprintf('%04d-%02d-01', $anio, $mes)));
    $dia = enteroDeterminista($claveSemilla . '-dia', 1, min(28, $ultimoDia));
    $fecha = new DateTimeImmutable(sprintf('%04d-%02d-%02d', $anio, $mes, $dia));

    // Garantizar edad mínima de 3 años cumplidos (regla de negocio de inscripción)
    $limiteMaximo = $hoy->modify("-{$edadMinima} years");
    if ($fecha > $limiteMaximo) {
        $fecha = $limiteMaximo->modify('-' . enteroDeterminista($claveSemilla . '-adj', 15, 240) . ' days');
    }

    return $fecha->format('Y-m-d');
}

function generarReferencia(string $metodo, string $semilla): ?string
{
    return match ($metodo) {
        'pago_movil' => str_pad((string)enteroDeterminista($semilla, 100000, 999999), 6, '0', STR_PAD_LEFT),
        'transferencia_bancaria' => str_pad((string)enteroDeterminista($semilla, 10000000, 99999999), 8, '0', STR_PAD_LEFT),
        'zelle' => 'ZLL-' . enteroDeterminista($semilla, 100000, 999999),
        default => null,
    };
}

function elegirMetodoPago(string $semilla): array
{
    $peso = enteroDeterminista($semilla . '-metodo', 1, 100);
    if ($peso <= 45) {
        return ['pago_movil', 'VES'];
    }
    if ($peso <= 60) {
        return ['transferencia_bancaria', 'VES'];
    }
    if ($peso <= 82) {
        return ['efectivo_usd', 'USD'];
    }
    if ($peso <= 94) {
        return ['zelle', 'USD'];
    }
    return ['efectivo_ves', 'VES'];
}

function obtenerDiasEntrenamientoLMV(DateTimeImmutable $hoy, int $semanasAtras = 8): array
{
    $inicio = $hoy->modify("-{$semanasAtras} weeks");
    $fechas = [];
    $cursor = $inicio;
    while ($cursor <= $hoy) {
        $diaSemana = (int)$cursor->format('N'); // 1=Lunes, 3=Miércoles, 5=Viernes
        if (in_array($diaSemana, [1, 3, 5], true)) {
            $fechas[] = $cursor->format('Y-m-d');
        }
        $cursor = $cursor->modify('+1 day');
    }
    return $fechas;
}

try {
    $pdo = Database::obtenerInstancia()->obtenerPdo();

    // 1. Verificar academia piloto y usuario administrador
    $stmt = $pdo->prepare("SELECT id, nombre FROM seguridad.academia WHERE nombre = 'Obelisco FC' LIMIT 1");
    $stmt->execute();
    $academia = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$academia) {
        echo " [X] No se encontró la academia 'Obelisco FC'. Ejecuta primero:\n";
        echo "     php backend/database/seed_admin.php\n";
        exit(1);
    }
    $idAcademia = (string)$academia['id'];

    $stmt = $pdo->prepare("
        SELECT u.id, u.nombre_usuario
        FROM seguridad.usuario u
        INNER JOIN seguridad.rol r ON r.id = u.id_rol
        WHERE u.id_academia = :id_academia
          AND r.codigo = 'administrador'
          AND u.estado = 'activo'
        ORDER BY CASE WHEN LOWER(u.nombre_usuario) = 'obelisco_admin' THEN 0 ELSE 1 END, u.creado_en ASC
        LIMIT 1
    ");
    $stmt->execute(['id_academia' => $idAcademia]);
    $admin = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$admin) {
        echo " [X] No se encontró un administrador activo para 'Obelisco FC'. Ejecuta primero:\n";
        echo "     php backend/database/seed_admin.php\n";
        exit(1);
    }
    $idAdmin = (string)$admin['id'];

    // 2. Verificar idempotencia antes de tocar la BD
    $stmt = $pdo->prepare("
        SELECT COUNT(*)::INT
        FROM negocio.pago
        WHERE id_academia = :id_academia
          AND clave_idempotencia LIKE :prefijo
    ");
    $stmt->execute([
        'id_academia' => $idAcademia,
        'prefijo' => MARCADOR_IDEMPOTENCIA . '%',
    ]);
    $pagosDemoExistentes = (int)$stmt->fetchColumn();

    if ($pagosDemoExistentes > 0) {
        echo " [✓] Los datos de demostración de Obelisco FC ya están cargados ({$pagosDemoExistentes} pagos demo encontrados).\n";
        echo "     No se realizaron inserciones duplicadas.\n";
        exit(0);
    }

    $stmt = $pdo->prepare("SELECT id FROM seguridad.rol WHERE codigo = 'entrenador' LIMIT 1");
    $stmt->execute();
    $idRolEntrenador = $stmt->fetchColumn();
    if (!$idRolEntrenador) {
        echo " [X] No existe el rol 'entrenador'. Ejecuta primero:\n";
        echo "     php backend/database/seed_admin.php\n";
        exit(1);
    }
    $idRolEntrenador = (int)$idRolEntrenador;

    echo " [i] Iniciando carga de datos de demostración para Obelisco FC (ID: {$idAcademia})...\n";

    $hoy = new DateTimeImmutable('today');
    $anioActual = (int)$hoy->format('Y');
    $mesActual = (int)$hoy->format('n');
    $diaHoy = (int)$hoy->format('j');

    $pdo->beginTransaction();

    // -------------------------------------------------------------------------
    // 3. Temporada activa (estándar FVF Venezuela)
    // -------------------------------------------------------------------------
    $periodoTemp = $mesActual >= 7 ? 'clausura' : 'apertura';
    $etiquetaTemp = $periodoTemp === 'clausura' ? 'Clausura' : 'Apertura';
    $nombreTemp = "Torneo {$etiquetaTemp} {$anioActual}";
    $fechaInicioTemp = $periodoTemp === 'clausura'
        ? sprintf('%04d-07-01', $anioActual)
        : sprintf('%04d-01-01', $anioActual);
    $fechaFinTemp = $periodoTemp === 'clausura'
        ? sprintf('%04d-12-31', $anioActual)
        : sprintf('%04d-06-30', $anioActual);

    $stmt = $pdo->prepare("
        SELECT id FROM negocio.temporada
        WHERE id_academia = :id_academia AND es_activa = TRUE
        LIMIT 1
    ");
    $stmt->execute(['id_academia' => $idAcademia]);
    $idTemporada = $stmt->fetchColumn();

    if (!$idTemporada) {
        $stmt = $pdo->prepare("
            SELECT id FROM negocio.temporada
            WHERE id_academia = :id_academia AND LOWER(nombre) = LOWER(:nombre)
            LIMIT 1
        ");
        $stmt->execute(['id_academia' => $idAcademia, 'nombre' => $nombreTemp]);
        $idTemporada = $stmt->fetchColumn();

        if ($idTemporada) {
            $stmt = $pdo->prepare("
                UPDATE negocio.temporada SET es_activa = TRUE
                WHERE id = :id AND id_academia = :id_academia
            ");
            $stmt->execute(['id' => $idTemporada, 'id_academia' => $idAcademia]);
        } else {
            $stmt = $pdo->prepare("
                INSERT INTO negocio.temporada (
                    id_academia, nombre, anio, periodo, es_activa, fecha_inicio, fecha_fin
                ) VALUES (
                    :id_academia, :nombre, :anio, :periodo, TRUE, :fecha_inicio, :fecha_fin
                ) RETURNING id
            ");
            $stmt->execute([
                'id_academia' => $idAcademia,
                'nombre' => $nombreTemp,
                'anio' => $anioActual,
                'periodo' => $periodoTemp,
                'fecha_inicio' => $fechaInicioTemp,
                'fecha_fin' => $fechaFinTemp,
            ]);
            $idTemporada = $stmt->fetchColumn();
        }
    }
    $idTemporada = (string)$idTemporada;
    echo " [+] Temporada activa: {$nombreTemp}\n";

    // -------------------------------------------------------------------------
    // 4. Cuerpo Técnico (4 entrenadores)
    // -------------------------------------------------------------------------
    $claveEntrenadorHash = password_hash(CLAVE_ENTRENADOR_DEMO, PASSWORD_BCRYPT);
    $entrenadoresDef = [
        'carlos' => [
            'nombre' => 'Carlos',
            'apellido' => 'Mendoza',
            'tipo_cedula' => 'V',
            'cedula' => '16234501',
            'nombre_usuario' => 'carlos_mendoza',
            'correo' => 'cmendoza@obeliscofc.com',
            'telefono' => '04145550101',
        ],
        'luis' => [
            'nombre' => 'Luis',
            'apellido' => 'Rodríguez',
            'tipo_cedula' => 'V',
            'cedula' => '17456202',
            'nombre_usuario' => 'luis_rodriguez',
            'correo' => 'lrodriguez@obeliscofc.com',
            'telefono' => '04245550102',
        ],
        'jose' => [
            'nombre' => 'José',
            'apellido' => 'Torres',
            'tipo_cedula' => 'V',
            'cedula' => '18678303',
            'nombre_usuario' => 'jose_torres',
            'correo' => 'jtorres@obeliscofc.com',
            'telefono' => '04125550103',
        ],
        'ana' => [
            'nombre' => 'Ana',
            'apellido' => 'Colmenarez',
            'tipo_cedula' => 'V',
            'cedula' => '19890404',
            'nombre_usuario' => 'ana_colmenarez',
            'correo' => 'acolmenarez@obeliscofc.com',
            'telefono' => '04165550104',
        ],
    ];

    $idsEntrenadores = [];
    foreach ($entrenadoresDef as $clave => $ent) {
        $stmt = $pdo->prepare("
            SELECT id FROM seguridad.usuario
            WHERE LOWER(nombre_usuario) = LOWER(:usuario)
               OR (id_academia = :id_academia AND tipo_cedula = :tipo_cedula AND cedula = :cedula)
            LIMIT 1
        ");
        $stmt->execute([
            'usuario' => $ent['nombre_usuario'],
            'id_academia' => $idAcademia,
            'tipo_cedula' => $ent['tipo_cedula'],
            'cedula' => $ent['cedula'],
        ]);
        $idExistente = $stmt->fetchColumn();

        if ($idExistente) {
            $idsEntrenadores[$clave] = (string)$idExistente;
        } else {
            $stmt = $pdo->prepare("
                INSERT INTO seguridad.usuario (
                    id_academia, id_rol, nombre, apellido, tipo_cedula, cedula,
                    nombre_usuario, correo, telefono, clave_hash, estado
                ) VALUES (
                    :id_academia, :id_rol, :nombre, :apellido, :tipo_cedula, :cedula,
                    :nombre_usuario, :correo, :telefono, :clave_hash, 'activo'
                ) RETURNING id
            ");
            $stmt->execute([
                'id_academia' => $idAcademia,
                'id_rol' => $idRolEntrenador,
                'nombre' => $ent['nombre'],
                'apellido' => $ent['apellido'],
                'tipo_cedula' => $ent['tipo_cedula'],
                'cedula' => $ent['cedula'],
                'nombre_usuario' => $ent['nombre_usuario'],
                'correo' => $ent['correo'],
                'telefono' => $ent['telefono'],
                'clave_hash' => $claveEntrenadorHash,
            ]);
            $idsEntrenadores[$clave] = (string)$stmt->fetchColumn();
        }
    }
    echo ' [+] Cuerpo técnico listo: ' . count($idsEntrenadores) . " entrenadores (clave: " . CLAVE_ENTRENADOR_DEMO . ")\n";

    // -------------------------------------------------------------------------
    // 5. Categorías y Equipos (fórmula oficial FVF: sub = anio_actual - anio_base + 1)
    // -------------------------------------------------------------------------
    $sub2013 = $anioActual - 2013 + 1;
    $sub2015 = $anioActual - 2015 + 1;
    $sub2016 = $anioActual - 2016 + 1;
    $sub2017 = $anioActual - 2017 + 1;
    $sub2019 = $anioActual - 2019 + 1;
    $sub2021 = $anioActual - 2021 + 1;

    $categoriasDef = [
        '2013' => [
            'nombre' => "Sub-{$sub2013} 2013",
            'modalidad' => 'futbol_campo',
            'anio_base' => 2013,
            'equipo_nombre' => "Obelisco Sub-{$sub2013}",
            'equipo_genero' => 'masculino',
            'entrenador_principal' => 'carlos',
            'entrenadores_extra' => [['clave' => 'luis', 'rol' => 'asistente']],
            'hora_entreno' => '16:00:00',
            'lugar_entreno' => 'Cancha Principal Obelisco',
            'asistencia_base_pct' => 89,
        ],
        '2015' => [
            'nombre' => "Sub-{$sub2015} 2015",
            'modalidad' => 'futbol_campo',
            'anio_base' => 2015,
            'equipo_nombre' => "Obelisco Sub-{$sub2015}",
            'equipo_genero' => 'masculino',
            'entrenador_principal' => 'carlos',
            'entrenadores_extra' => [['clave' => 'ana', 'rol' => 'preparador_fisico']],
            'hora_entreno' => '17:30:00',
            'lugar_entreno' => 'Cancha Principal Obelisco',
            'asistencia_base_pct' => 85,
        ],
        '2016' => [
            'nombre' => "Sub-{$sub2016} 2016",
            'modalidad' => 'futbol_campo',
            'anio_base' => 2016,
            'equipo_nombre' => "Obelisco Sub-{$sub2016}",
            'equipo_genero' => 'masculino',
            'entrenador_principal' => 'luis',
            'entrenadores_extra' => [['clave' => 'jose', 'rol' => 'asistente']],
            'hora_entreno' => '16:00:00',
            'lugar_entreno' => 'Cancha Auxiliar Oeste',
            'asistencia_base_pct' => 83,
        ],
        '2017' => [
            'nombre' => "Sub-{$sub2017} 2017",
            'modalidad' => 'futbol_sala',
            'anio_base' => 2017,
            'equipo_nombre' => "Obelisco Sub-{$sub2017}",
            'equipo_genero' => 'masculino',
            'entrenador_principal' => 'jose',
            'entrenadores_extra' => [],
            'hora_entreno' => '17:00:00',
            'lugar_entreno' => 'Cancha Techada Fútbol Sala',
            'asistencia_base_pct' => 81,
        ],
        '2019-2020' => [
            'nombre' => "Sub-{$sub2019} 2019-2020",
            'modalidad' => 'futbol_sala',
            'anio_base' => 2019,
            'equipo_nombre' => "Obelisco Sub-{$sub2019}",
            'equipo_genero' => 'mixto',
            'entrenador_principal' => 'jose',
            'entrenadores_extra' => [['clave' => 'ana', 'rol' => 'asistente']],
            'hora_entreno' => '16:00:00',
            'lugar_entreno' => 'Cancha Techada Fútbol Sala',
            'asistencia_base_pct' => 80,
        ],
        '2021-2022' => [
            'nombre' => "Sub-{$sub2021} 2021-2022",
            'modalidad' => 'futbol_sala',
            'anio_base' => 2021,
            'equipo_nombre' => "Obelisco Sub-{$sub2021}",
            'equipo_genero' => 'mixto',
            'entrenador_principal' => 'ana',
            'entrenadores_extra' => [],
            'hora_entreno' => '15:30:00',
            'lugar_entreno' => 'Cancha Mini Sintética',
            'asistencia_base_pct' => 79,
        ],
    ];

    $idsCategorias = [];
    $idsEquipos = [];

    foreach ($categoriasDef as $clave => $cat) {
        $stmt = $pdo->prepare("
            SELECT id FROM negocio.categoria
            WHERE id_academia = :id_academia
              AND LOWER(nombre) = LOWER(:nombre)
              AND modalidad = :modalidad
            LIMIT 1
        ");
        $stmt->execute([
            'id_academia' => $idAcademia,
            'nombre' => $cat['nombre'],
            'modalidad' => $cat['modalidad'],
        ]);
        $idCat = $stmt->fetchColumn();

        if (!$idCat) {
            $stmt = $pdo->prepare("
                INSERT INTO negocio.categoria (id_academia, nombre, modalidad, anio_base, estado)
                VALUES (:id_academia, :nombre, :modalidad, :anio_base, 'activo')
                RETURNING id
            ");
            $stmt->execute([
                'id_academia' => $idAcademia,
                'nombre' => $cat['nombre'],
                'modalidad' => $cat['modalidad'],
                'anio_base' => $cat['anio_base'],
            ]);
            $idCat = $stmt->fetchColumn();
        }
        $idsCategorias[$clave] = (string)$idCat;

        $stmt = $pdo->prepare("
            SELECT id FROM negocio.equipo
            WHERE id_academia = :id_academia
              AND id_categoria = :id_categoria
              AND LOWER(nombre) = LOWER(:nombre)
            LIMIT 1
        ");
        $stmt->execute([
            'id_academia' => $idAcademia,
            'id_categoria' => $idCat,
            'nombre' => $cat['equipo_nombre'],
        ]);
        $idEq = $stmt->fetchColumn();

        if (!$idEq) {
            $stmt = $pdo->prepare("
                INSERT INTO negocio.equipo (id_academia, id_categoria, nombre, genero, estado)
                VALUES (:id_academia, :id_categoria, :nombre, :genero, 'activo')
                RETURNING id
            ");
            $stmt->execute([
                'id_academia' => $idAcademia,
                'id_categoria' => $idCat,
                'nombre' => $cat['equipo_nombre'],
                'genero' => $cat['equipo_genero'],
            ]);
            $idEq = $stmt->fetchColumn();
        }
        $idsEquipos[$clave] = (string)$idEq;

        // Asignar entrenador principal y extras
        $asignacionesTec = array_merge(
            [['clave' => $cat['entrenador_principal'], 'rol' => 'principal']],
            $cat['entrenadores_extra']
        );
        foreach ($asignacionesTec as $tec) {
            $idEnt = $idsEntrenadores[$tec['clave']];
            $stmt = $pdo->prepare("
                SELECT 1 FROM negocio.asignacion_entrenador_equipo
                WHERE id_academia = :id_academia
                  AND id_usuario = :id_usuario
                  AND id_equipo = :id_equipo
                  AND id_temporada = :id_temporada
                LIMIT 1
            ");
            $stmt->execute([
                'id_academia' => $idAcademia,
                'id_usuario' => $idEnt,
                'id_equipo' => $idEq,
                'id_temporada' => $idTemporada,
            ]);
            if ($stmt->fetchColumn() === false) {
                $stmt = $pdo->prepare("
                    INSERT INTO negocio.asignacion_entrenador_equipo (
                        id_academia, id_usuario, id_equipo, id_temporada, rol_cuerpo_tecnico
                    ) VALUES (
                        :id_academia, :id_usuario, :id_equipo, :id_temporada, :rol
                    )
                ");
                $stmt->execute([
                    'id_academia' => $idAcademia,
                    'id_usuario' => $idEnt,
                    'id_equipo' => $idEq,
                    'id_temporada' => $idTemporada,
                    'rol' => $tec['rol'],
                ]);
            }
        }
    }
    echo " [+] Categorías y equipos creados: 6 categorías (2019-2020 queda lista sin atletas)\n";

    // -------------------------------------------------------------------------
    // 6. Nómina Real de Atletas Obelisco FC (61 atletas, 7 grupos de hermanos)
    // -------------------------------------------------------------------------
    // Campos: [cat, nombre, apellido, anio_nac, tiene_cedula, familia_key, parentesco, estado, posicion, dorsal]
    $atletasDef = [
        // 2013 (13 atletas, todos con cédula)
        ['2013', 'Isaac', 'Castañeda', 2013, true, 'castaneda_2013', 'madre', 'activo', 'Portero', '1'],
        ['2013', 'Leonardo', 'Medina', 2013, true, 'medina_2013', 'padre', 'activo', 'Defensa', '2'],
        ['2013', 'William', 'Atacho', 2013, true, 'familia_atacho', 'padre', 'activo', 'Defensa', '4'],
        ['2013', 'Ricardo', 'Peraza', 2013, true, 'peraza_2013', 'madre', 'activo', 'Defensa', '5'],
        ['2013', 'Heisler', 'Alvarez', 2013, true, 'alvarez_2013', 'madre', 'activo', 'Mediocampista', '6'],
        ['2013', 'Santiago', 'Camacaro', 2013, true, 'camacaro_2013', 'padre', 'activo', 'Mediocampista', '8'],
        ['2013', 'Jangervis', 'Cubiro', 2013, true, 'familia_cubiro', 'madre', 'activo', 'Delantero', '9'],
        ['2013', 'Jesus', 'Rivero', 2013, true, 'rivero_2013', 'padre', 'activo', 'Mediocampista', '10'],
        ['2013', 'Josue', 'Escalona', 2013, true, 'escalona_2013', 'madre', 'activo', 'Delantero', '11'],
        ['2013', 'Abraham', 'Garcia', 2013, true, 'garcia_2013', 'padre', 'activo', 'Defensa', '14'],
        ['2013', 'Aaron', 'Torrealba', 2013, true, 'torrealba_2013', 'madre', 'activo', 'Mediocampista', '16'],
        ['2013', 'Sebastian', 'Querales', 2013, true, 'querales_2013', 'padre', 'inactivo', 'Portero', '12'],
        ['2013', 'Aaron', 'Fernandez', 2013, true, 'fernandez_2013', 'madre', 'activo', 'Delantero', '7'],

        // 2015 (13 atletas, todos con cédula)
        ['2015', 'William', 'Sifontes', 2015, true, 'sifontes_2015', 'madre', 'activo', 'Portero', '1'],
        ['2015', 'Mathias', 'Tovar', 2015, true, 'tovar_2015', 'padre', 'activo', 'Defensa', '2'],
        ['2015', 'Juan Pablo', 'Rivero', 2015, true, 'rivero_2015', 'madre', 'activo', 'Mediocampista', '8'],
        ['2015', 'Alexander', 'Al Chaer', 2015, true, 'familia_alchaer', 'padre', 'activo', 'Mediocampista', '10'],
        ['2015', 'Thiago', 'Graterol', 2015, true, 'graterol_2015', 'madre', 'activo', 'Delantero', '9'],
        ['2015', 'Emiliano', 'Atacho', 2015, true, 'familia_atacho', 'padre', 'activo', 'Defensa', '4'],
        ['2015', 'Jose', 'Escobar', 2015, true, 'escobar_2015', 'madre', 'activo', 'Defensa', '5'],
        ['2015', 'Jeferson', 'Alvarez', 2015, true, 'alvarez_2015', 'padre', 'activo', 'Mediocampista', '6'],
        ['2015', 'Aaron', 'Betancourt', 2015, true, 'familia_betancourt', 'madre', 'activo', 'Delantero', '7'],
        ['2015', 'Dylan', 'Betancourt', 2015, true, 'familia_betancourt', 'madre', 'activo', 'Delantero', '11'],
        ['2015', 'Fabrizio', 'Oliveira', 2015, true, 'oliveira_2015', 'padre', 'activo', 'Defensa', '15'],
        ['2015', 'José', 'Giménez', 2015, true, 'gimenez_2015', 'madre', 'activo', 'Mediocampista', '18'],
        ['2015', 'Daniel', 'Martínez', 2015, true, 'martinez_2015', 'padre', 'activo', 'Portero', '12'],

        // 2016 (15 atletas, todos con cédula)
        ['2016', 'Ignacio', 'Paredes', 2016, true, 'paredes_2016', 'padre', 'activo', 'Portero', '1'],
        ['2016', 'Daniel', 'Giménez', 2016, true, 'gimenez_2016', 'madre', 'activo', 'Defensa', '2'],
        ['2016', 'Joaquín', 'Pérez', 2016, true, 'perez_2016', 'padre', 'activo', 'Defensa', '3'],
        ['2016', 'Luciano', 'Pernalete', 2016, true, 'pernalete_2016', 'madre', 'activo', 'Defensa', '4'],
        ['2016', 'Jeremie', 'Peroza', 2016, true, 'peroza_2016', 'padre', 'activo', 'Mediocampista', '6'],
        ['2016', 'Jersonis', 'Cubiro', 2016, true, 'familia_cubiro', 'madre', 'activo', 'Delantero', '9'],
        ['2016', 'Esneider', 'Rivero', 2016, true, 'rivero_2016', 'madre', 'activo', 'Mediocampista', '8'],
        ['2016', 'Mauricio', 'Colina', 2016, true, 'colina_2016', 'padre', 'activo', 'Mediocampista', '10'],
        ['2016', 'Humberto', 'Alvarado', 2016, true, 'alvarado_2016', 'madre', 'activo', 'Defensa', '5'],
        ['2016', 'Sthefan', 'Lezama', 2016, true, 'lezama_2016', 'padre', 'activo', 'Delantero', '7'],
        ['2016', 'Yoannier', 'Suarez', 2016, true, 'suarez_2016', 'madre', 'activo', 'Delantero', '11'],
        ['2016', 'Mathias', 'Sanchez', 2016, true, 'sanchez_2016', 'padre', 'activo', 'Mediocampista', '14'],
        ['2016', 'Adriano', 'Artigas', 2016, true, 'artigas_2016', 'madre', 'activo', 'Portero', '12'],
        ['2016', 'Andres', 'Al Chaer', 2016, true, 'familia_alchaer', 'padre', 'activo', 'Mediocampista', '15'],
        ['2016', 'Heyber', 'Guedez', 2016, true, 'guedez_2016', 'madre', 'inactivo', 'Defensa', '17'],

        // 2017 (14 atletas, solo 4 con cédula)
        ['2017', 'Isaías', 'Mujíca', 2017, true, 'mujica_2017', 'madre', 'activo', 'Portero', '1'],
        ['2017', 'Miguelangel', 'Rea', 2017, true, 'familia_rea', 'padre', 'activo', 'Delantero', '9'],
        ['2017', 'Jeremías', 'Pérez', 2017, true, 'perez_2017', 'madre', 'activo', 'Mediocampista', '10'],
        ['2017', 'Liam', 'López', 2017, true, 'lopez_2017', 'padre', 'activo', 'Defensa', '2'],
        ['2017', 'Enmanuel', 'Suárez', 2017, false, 'suarez_2017', 'madre', 'activo', 'Defensa', '4'],
        ['2017', 'Nelson', 'Ramirez', 2017, false, 'ramirez_2017', 'padre', 'activo', 'Mediocampista', '6'],
        ['2017', 'Luciano', 'Figueroa', 2017, false, 'familia_figueroa', 'madre', 'activo', 'Delantero', '7'],
        ['2017', 'Mateo', 'Figueroa', 2017, false, 'familia_figueroa', 'madre', 'activo', 'Mediocampista', '8'],
        ['2017', 'Thiago', 'Oropeza', 2017, false, 'oropeza_2017', 'padre', 'activo', 'Defensa', '5'],
        ['2017', 'Gianluca', 'Fiore', 2017, false, 'fiore_2017', 'madre', 'activo', 'Delantero', '11'],
        ['2017', 'Samuel', 'Torrealba', 2017, false, 'torrealba_2017', 'padre', 'activo', 'Portero', '12'],
        ['2017', 'Daniel', 'Borges', 2017, false, 'borges_2017', 'madre', 'activo', 'Defensa', '14'],
        ['2017', 'Diego', 'Carmona', 2017, false, 'carmona_2017', 'padre', 'activo', 'Mediocampista', '15'],
        ['2017', 'Aaron', 'Parra', 2017, false, 'parra_2017', 'madre', 'activo', 'Delantero', '19'],

        // 2021-2022 (6 atletas, ninguno con cédula)
        ['2021-2022', 'Liam', 'Rea', 2021, false, 'familia_rea', 'padre', 'activo', 'Delantero', '9'],
        ['2021-2022', 'Frederick', 'Morles', 2021, false, 'morles_2021', 'madre', 'activo', 'Portero', '1'],
        ['2021-2022', 'Fabrizzio', 'Ferretti', 2021, false, 'ferretti_2021', 'padre', 'activo', 'Mediocampista', '10'],
        ['2021-2022', 'Marthins', 'Suárez', 2022, false, 'familia_suarez_2021', 'madre', 'activo', 'Defensa', '4'],
        ['2021-2022', 'Mariano', 'Suárez', 2022, false, 'familia_suarez_2021', 'madre', 'activo', 'Delantero', '7'],
        ['2021-2022', 'Andres', 'Sanchez', 2021, false, 'sanchez_2021', 'padre', 'activo', 'Mediocampista', '8'],
    ];

    $nombresMadre = ['María', 'Carmen', 'Yoselin', 'Genesis', 'Andreina', 'Patricia', 'Daniela', 'Gabriela', 'Valentina', 'Norelys', 'Yelitza', 'Mairim', 'Katherine', 'Alejandra', 'Sofía', 'Paola'];
    $nombresPadre = ['Carlos', 'Pedro', 'Rafael', 'Miguel', 'Javier', 'Wilmer', 'Oswaldo', 'Nelson', 'Héctor', 'Antonio', 'Ricardo', 'Alejandro', 'Francisco', 'David', 'Eduardo', 'Manuel'];
    $prefijosVe = ['0412', '0414', '0424', '0416', '0426', '0422'];
    $sectoresBarquisimeto = [
        'Urbanización El Este, Barquisimeto',
        'Urbanización Nueva Segovia, Barquisimeto',
        'Urbanización Fundalara, Barquisimeto',
        'Sector El Obelisco, Barquisimeto',
        'Urbanización La Sucre, Barquisimeto',
        'Sector Santa Rosa, Barquisimeto',
        'Urbanización Del Este, Barquisimeto',
        'Sector Patarata, Barquisimeto',
        'Urbanización Bararida, Barquisimeto',
        'Avenida Lara, Barquisimeto',
    ];
    $gruposSanguineos = ['O+', 'O+', 'O+', 'A+', 'A+', 'B+', 'O-', 'A-', 'AB+'];
    $alergiasPool = [null, null, null, null, null, 'Penicilina', 'Polvo / rinitis alérgica', 'Picadura de abeja', null];
    $condicionesPool = [null, null, null, null, null, 'Asma leve controlada', null, 'Usa lentes deportivos', null];

    $cedulasBasePorCat = [
        '2013' => 34100000,
        '2015' => 36200000,
        '2016' => 37300000,
        '2017' => 38400000,
    ];
    $contCedulaPorCat = ['2013' => 0, '2015' => 0, '2016' => 0, '2017' => 0];

    $representantes = []; // familia_key => ['id', 'nombre', 'apellido', 'telefono']
    $repIndex = 0;

    $atletas = []; // lista con datos completos e IDs
    $atletasPorClave = []; // "Nombre Apellido|cat" => index

    foreach ($atletasDef as $idx => $def) {
        [$catClave, $nombre, $apellido, $anioNac, $tieneCedula, $familiaKey, $parentesco, $estado, $posicion, $dorsal] = $def;

        // 6.1 Representante (compartido si es hermano)
        if (!isset($representantes[$familiaKey])) {
            $repIndex++;
            $repNombre = $parentesco === 'madre'
                ? $nombresMadre[$repIndex % count($nombresMadre)]
                : $nombresPadre[$repIndex % count($nombresPadre)];
            $repApellido = $apellido;
            $repCedula = (string)(12100000 + ($repIndex * 187431));
            if (strlen($repCedula) > 8) {
                $repCedula = substr($repCedula, 0, 8);
            }
            $prefijo = $prefijosVe[$repIndex % count($prefijosVe)];
            $sufijo = str_pad((string)(6100000 + ($repIndex * 7919)), 7, '0', STR_PAD_LEFT);
            $repTelefono = $prefijo . substr($sufijo, -7);
            $repCorreo = slugCorreo($repNombre) . '.' . slugCorreo($repApellido) . $repIndex . '@correo.com';
            $repDireccion = $sectoresBarquisimeto[$repIndex % count($sectoresBarquisimeto)];

            $stmt = $pdo->prepare("
                INSERT INTO negocio.representante (
                    id_academia, nombre, apellido, tipo_cedula, cedula, telefono, correo, direccion, estado
                ) VALUES (
                    :id_academia, :nombre, :apellido, 'V', :cedula, :telefono, :correo, :direccion, 'activo'
                ) RETURNING id
            ");
            $stmt->execute([
                'id_academia' => $idAcademia,
                'nombre' => $repNombre,
                'apellido' => $repApellido,
                'cedula' => $repCedula,
                'telefono' => $repTelefono,
                'correo' => $repCorreo,
                'direccion' => $repDireccion,
            ]);
            $idRep = (string)$stmt->fetchColumn();

            $representantes[$familiaKey] = [
                'id' => $idRep,
                'nombre' => $repNombre,
                'apellido' => $repApellido,
                'telefono' => $repTelefono,
                'hijos' => [],
            ];
        }
        $rep = &$representantes[$familiaKey];

        // 6.2 Atleta
        $tipoCedula = null;
        $cedula = null;
        if ($tieneCedula && isset($cedulasBasePorCat[$catClave])) {
            $contCedulaPorCat[$catClave]++;
            $tipoCedula = 'V';
            $cedula = (string)($cedulasBasePorCat[$catClave] + ($contCedulaPorCat[$catClave] * 1357));
        }

        $fechaNac = generarFechaNacimiento($anioNac, "{$nombre}-{$apellido}-{$catClave}");

        $stmt = $pdo->prepare("
            INSERT INTO negocio.jugador (
                id_academia, nombre, apellido, fecha_nacimiento, tipo_cedula, cedula, genero, estado
            ) VALUES (
                :id_academia, :nombre, :apellido, :fecha_nacimiento, :tipo_cedula, :cedula, 'M', :estado
            ) RETURNING id
        ");
        $stmt->execute([
            'id_academia' => $idAcademia,
            'nombre' => $nombre,
            'apellido' => $apellido,
            'fecha_nacimiento' => $fechaNac,
            'tipo_cedula' => $tipoCedula,
            'cedula' => $cedula,
            'estado' => $estado,
        ]);
        $idJugador = (string)$stmt->fetchColumn();

        // 6.3 Vínculo familiar N:M
        $stmt = $pdo->prepare("
            INSERT INTO negocio.jugador_representante (
                id_academia, id_jugador, id_representante, parentesco, es_contacto_principal
            ) VALUES (
                :id_academia, :id_jugador, :id_representante, :parentesco, TRUE
            )
        ");
        $stmt->execute([
            'id_academia' => $idAcademia,
            'id_jugador' => $idJugador,
            'id_representante' => $rep['id'],
            'parentesco' => $parentesco,
        ]);

        // 6.4 Asignación Base al plantel de su categoría
        $stmt = $pdo->prepare("
            INSERT INTO negocio.asignacion_jugador_equipo (
                id_academia, id_jugador, id_equipo, id_temporada,
                tipo_asignacion, dorsal, posicion
            ) VALUES (
                :id_academia, :id_jugador, :id_equipo, :id_temporada,
                'base', :dorsal, :posicion
            )
        ");
        $stmt->execute([
            'id_academia' => $idAcademia,
            'id_jugador' => $idJugador,
            'id_equipo' => $idsEquipos[$catClave],
            'id_temporada' => $idTemporada,
            'dorsal' => $dorsal,
            'posicion' => $posicion,
        ]);

        // 6.5 Ficha Médica (cobertura de todos los estados para el Reporte Deportivo)
        // idx % 10 => 0..5 vigente (60%), 6 por_vencer (~10%), 7 vencido (~10%), 8 sin_certificado (~10%), 9 sin_ficha (~10%)
        $bucketMedico = $idx % 10;
        if ($bucketMedico !== 9) {
            $fechaCertificado = null;
            if ($bucketMedico <= 5) {
                $diasAtras = enteroDeterminista("med-vig-{$idx}", 25, 295);
                $fechaCertificado = $hoy->modify("-{$diasAtras} days")->format('Y-m-d');
            } elseif ($bucketMedico === 6) {
                $diasAtras = enteroDeterminista("med-pv-{$idx}", 340, 360);
                $fechaCertificado = $hoy->modify("-{$diasAtras} days")->format('Y-m-d');
            } elseif ($bucketMedico === 7) {
                $diasAtras = enteroDeterminista("med-ven-{$idx}", 380, 520);
                $fechaCertificado = $hoy->modify("-{$diasAtras} days")->format('Y-m-d');
            }
            // bucketMedico === 8 => sin_certificado (fila existe con fecha NULL)

            $stmt = $pdo->prepare("
                INSERT INTO negocio.ficha_medica (
                    id_jugador, id_academia, grupo_sanguineo, alergias, condicion_medica,
                    contacto_emergencia, numero_emergencia, fecha_certificado_medico
                ) VALUES (
                    :id_jugador, :id_academia, :grupo_sanguineo, :alergias, :condicion_medica,
                    :contacto_emergencia, :numero_emergencia, :fecha_certificado_medico
                )
            ");
            $stmt->execute([
                'id_jugador' => $idJugador,
                'id_academia' => $idAcademia,
                'grupo_sanguineo' => $gruposSanguineos[$idx % count($gruposSanguineos)],
                'alergias' => $alergiasPool[$idx % count($alergiasPool)],
                'condicion_medica' => $condicionesPool[$idx % count($condicionesPool)],
                'contacto_emergencia' => $rep['nombre'] . ' ' . $rep['apellido'],
                'numero_emergencia' => $rep['telefono'],
                'fecha_certificado_medico' => $fechaCertificado,
            ]);
        }

        $registroAtleta = [
            'idx' => $idx,
            'id' => $idJugador,
            'cat' => $catClave,
            'nombre' => $nombre,
            'apellido' => $apellido,
            'estado' => $estado,
            'familia' => $familiaKey,
            'id_representante' => $rep['id'],
        ];
        $atletas[] = $registroAtleta;
        $atletasPorClave["{$nombre} {$apellido}|{$catClave}"] = $idx;
        $rep['hijos'][] = $idx;
        unset($rep);
    }

    // 6.6 Refuerzos en categoría superior (para gráfico Base vs Refuerzos en Reporte Deportivo)
    $refuerzosDef = [
        ['Alexander Al Chaer|2015', '2013', '10B', 'Mediocampista'],
        ['Thiago Graterol|2015', '2013', '9B', 'Delantero'],
        ['Mauricio Colina|2016', '2015', '10B', 'Mediocampista'],
        ['Jersonis Cubiro|2016', '2015', '9B', 'Delantero'],
        ['Jeremías Pérez|2017', '2016', '10B', 'Mediocampista'],
        ['Miguelangel Rea|2017', '2016', '9B', 'Delantero'],
    ];

    foreach ($refuerzosDef as [$claveAtleta, $catDestino, $dorsalRef, $posicionRef]) {
        if (!isset($atletasPorClave[$claveAtleta])) {
            continue;
        }
        $idJug = $atletas[$atletasPorClave[$claveAtleta]]['id'];
        $stmt = $pdo->prepare("
            INSERT INTO negocio.asignacion_jugador_equipo (
                id_academia, id_jugador, id_equipo, id_temporada,
                tipo_asignacion, dorsal, posicion
            ) VALUES (
                :id_academia, :id_jugador, :id_equipo, :id_temporada,
                'refuerzo', :dorsal, :posicion
            )
        ");
        $stmt->execute([
            'id_academia' => $idAcademia,
            'id_jugador' => $idJug,
            'id_equipo' => $idsEquipos[$catDestino],
            'id_temporada' => $idTemporada,
            'dorsal' => $dorsalRef,
            'posicion' => $posicionRef,
        ]);
    }

    echo ' [+] Atletas cargados: ' . count($atletas) . ' | Representantes: ' . count($representantes) . " (7 familias con hermanos)\n";

    // -------------------------------------------------------------------------
    // 7. Asistencias (Lunes, Miércoles y Viernes · últimas 8 semanas)
    // -------------------------------------------------------------------------
    $fechasLMV = obtenerDiasEntrenamientoLMV($hoy, 8);
    $categoriasPobladas = ['2013', '2015', '2016', '2017', '2021-2022'];

    // ~9 atletas con patrón de inasistencias recurrentes (activan alertas en Reporte Asistencia)
    $atletasAusenciasRecurrentes = [
        'Abraham Garcia|2013',
        'Aaron Fernandez|2013',
        'Jose Escobar|2015',
        'José Giménez|2015',
        'Sthefan Lezama|2016',
        'Mathias Sanchez|2016',
        'Nelson Ramirez|2017',
        'Aaron Parra|2017',
        'Andres Sanchez|2021-2022',
    ];
    $mapaAlertas = array_flip($atletasAusenciasRecurrentes);

    $obsJustificado = ['Reposo médico', 'Actividad escolar', 'Viaje familiar', 'Cita odontológica', 'Malestar gripal'];
    $obsFalta = ['Sin aviso previo', 'Inasistencia no justificada', null, null];
    $totalSesionesCreadas = 0;
    $totalRegistrosAsistencia = 0;

    $stmtInsertSesion = $pdo->prepare("
        INSERT INTO negocio.sesion_asistencia (
            id_academia, id_equipo, id_temporada, fecha, hora_inicio,
            lugar, observaciones, id_usuario_creador, sincronizado_en
        ) VALUES (
            :id_academia, :id_equipo, :id_temporada, :fecha, :hora_inicio,
            :lugar, :observaciones, :id_usuario_creador, CURRENT_TIMESTAMP
        ) RETURNING id
    ");

    $stmtInsertRegistro = $pdo->prepare("
        INSERT INTO negocio.registro_asistencia (
            id_academia, id_sesion_asistencia, id_jugador, estado_asistencia, observaciones
        ) VALUES (
            :id_academia, :id_sesion_asistencia, :id_jugador, :estado_asistencia, :observaciones
        )
    ");

    foreach ($categoriasPobladas as $catClave) {
        $defCat = $categoriasDef[$catClave];
        $idEquipo = $idsEquipos[$catClave];
        $idEntrenadorPrincipal = $idsEntrenadores[$defCat['entrenador_principal']];
        $miembros = array_values(array_filter(
            $atletas,
            static fn(array $a): bool => $a['cat'] === $catClave && $a['estado'] === 'activo'
        ));

        foreach ($fechasLMV as $numSesion => $fecha) {
            // Variar ligeramente el entrenador que pasa lista si hay asistente
            $idCreador = $idEntrenadorPrincipal;
            if (!empty($defCat['entrenadores_extra']) && ($numSesion % 4 === 3)) {
                $extraKey = $defCat['entrenadores_extra'][0]['clave'];
                $idCreador = $idsEntrenadores[$extraKey];
            }

            $obsSesion = match ($numSesion % 6) {
                0 => 'Trabajo técnico de control y pase',
                1 => 'Entrenamiento táctico y posesión',
                2 => 'Definición y fútbol reducido',
                3 => 'Coordinación motora y velocidad',
                4 => 'Práctica de juego en espacio reducido',
                default => 'Sesión formativa regular',
            };

            $stmtInsertSesion->execute([
                'id_academia' => $idAcademia,
                'id_equipo' => $idEquipo,
                'id_temporada' => $idTemporada,
                'fecha' => $fecha,
                'hora_inicio' => $defCat['hora_entreno'],
                'lugar' => $defCat['lugar_entreno'],
                'observaciones' => $obsSesion,
                'id_usuario_creador' => $idCreador,
            ]);
            $idSesion = (string)$stmtInsertSesion->fetchColumn();
            $totalSesionesCreadas++;

            foreach ($miembros as $atleta) {
                $claveAtleta = "{$atleta['nombre']} {$atleta['apellido']}|{$catClave}";
                $dado = enteroDeterminista("asi-{$fecha}-{$atleta['id']}", 1, 100);
                $esAlerta = isset($mapaAlertas[$claveAtleta]);

                if ($esAlerta) {
                    if ($dado <= 58) {
                        $estadoAsis = 'asistio';
                        $obsReg = null;
                    } elseif ($dado <= 88) {
                        $estadoAsis = 'no_asistio';
                        $obsReg = $obsFalta[$dado % count($obsFalta)];
                    } else {
                        $estadoAsis = 'justificado';
                        $obsReg = $obsJustificado[$dado % count($obsJustificado)];
                    }
                } else {
                    $umbralAsis = $defCat['asistencia_base_pct'];
                    if ($dado <= $umbralAsis) {
                        $estadoAsis = 'asistio';
                        $obsReg = null;
                    } elseif ($dado <= $umbralAsis + 8) {
                        $estadoAsis = 'justificado';
                        $obsReg = $obsJustificado[$dado % count($obsJustificado)];
                    } else {
                        $estadoAsis = 'no_asistio';
                        $obsReg = $obsFalta[$dado % count($obsFalta)];
                    }
                }

                $stmtInsertRegistro->execute([
                    'id_academia' => $idAcademia,
                    'id_sesion_asistencia' => $idSesion,
                    'id_jugador' => $atleta['id'],
                    'estado_asistencia' => $estadoAsis,
                    'observaciones' => $obsReg,
                ]);
                $totalRegistrosAsistencia++;
            }
        }
    }
    echo " [+] Asistencias L/M/V cargadas: {$totalSesionesCreadas} sesiones, {$totalRegistrosAsistencia} marcas\n";

    // -------------------------------------------------------------------------
    // 8. Configuración Financiera (6 meses de Tasas BCV, Política y Becas)
    // -------------------------------------------------------------------------
    $primerDiaMesActual = new DateTimeImmutable($hoy->format('Y-m-01'));
    $tasasPorOffset = [
        5 => '68.40000000',
        4 => '71.85000000',
        3 => '75.30000000',
        2 => '79.10000000',
        1 => '83.45000000',
        0 => '86.90000000',
    ];

    // Verificar si ya hay una tasa BCV vigente hoy para no pisarla
    $stmt = $pdo->prepare("
        SELECT id, valor_tasa FROM negocio.tasa_cambio
        WHERE (id_academia = :id_academia OR id_academia IS NULL)
          AND TRIM(moneda_base) = 'USD'
          AND TRIM(moneda_cotizada) = 'VES'
          AND vigente_desde <= CURRENT_TIMESTAMP
        ORDER BY vigente_desde DESC, creado_en DESC
        LIMIT 1
    ");
    $stmt->execute(['id_academia' => $idAcademia]);
    $tasaActualDb = $stmt->fetch(PDO::FETCH_ASSOC);

    $idsTasaPorMes = [];
    $valoresTasaPorMes = [];

    for ($offset = 5; $offset >= 0; $offset--) {
        $mesRef = $primerDiaMesActual->modify("-{$offset} months");
        $periodoKey = $mesRef->format('Y-m');

        if ($offset === 0 && $tasaActualDb) {
            $idsTasaPorMes[$periodoKey] = (string)$tasaActualDb['id'];
            $valoresTasaPorMes[$periodoKey] = (string)$tasaActualDb['valor_tasa'];
            continue;
        }

        $valorTasa = $tasasPorOffset[$offset];
        $vigenteDesde = $mesRef->format('Y-m-01') . ' 08:00:00-04:00';

        $stmt = $pdo->prepare("
            INSERT INTO negocio.tasa_cambio (
                id_academia, moneda_base, moneda_cotizada, valor_tasa,
                vigente_desde, fuente, id_usuario_registro
            ) VALUES (
                :id_academia, 'USD', 'VES', :valor_tasa,
                :vigente_desde, 'BCV', :id_usuario_registro
            ) RETURNING id
        ");
        $stmt->execute([
            'id_academia' => $idAcademia,
            'valor_tasa' => $valorTasa,
            'vigente_desde' => $vigenteDesde,
            'id_usuario_registro' => $idAdmin,
        ]);
        $idsTasaPorMes[$periodoKey] = (string)$stmt->fetchColumn();
        $valoresTasaPorMes[$periodoKey] = $valorTasa;
    }

    // Política de Cobranza vigente desde hace 6 meses
    $inicioPolitica = $primerDiaMesActual->modify('-5 months')->format('Y-m-01');
    $stmt = $pdo->prepare("
        SELECT id FROM negocio.politica_cobranza
        WHERE id_academia = :id_academia
          AND vigente_desde <= CURRENT_DATE
          AND (vigente_hasta IS NULL OR vigente_hasta >= CURRENT_DATE)
        ORDER BY vigente_desde DESC, creado_en DESC
        LIMIT 1
    ");
    $stmt->execute(['id_academia' => $idAcademia]);
    $idPolitica = $stmt->fetchColumn();

    if (!$idPolitica) {
        $stmt = $pdo->prepare("
            INSERT INTO negocio.politica_cobranza (
                id_academia, nombre, monto_ordinario_usd, aplica_pronto_pago,
                monto_pronto_pago_usd, dia_limite_pronto_pago, dia_vencimiento_ordinario,
                vigente_desde, vigente_hasta, id_usuario_creador
            ) VALUES (
                :id_academia, 'Mensualidad Estándar Obelisco FC', 25.00, TRUE,
                20.00, 10, 25,
                :vigente_desde, NULL, :id_usuario_creador
            ) RETURNING id
        ");
        $stmt->execute([
            'id_academia' => $idAcademia,
            'vigente_desde' => $inicioPolitica,
            'id_usuario_creador' => $idAdmin,
        ]);
        $idPolitica = $stmt->fetchColumn();
    }
    $idPolitica = (string)$idPolitica;

    // Becas y Exoneraciones
    $exoneradosClaves = [
        'Heisler Alvarez|2013' => 'Beca deportiva por rendimiento destacado',
        'Esneider Rivero|2016' => 'Apoyo social aprobado por junta directiva',
        'Frederick Morles|2021-2022' => 'Convenio institucional cuerpo técnico',
    ];
    $tarifaReducidaClaves = [
        'Emiliano Atacho|2015' => 'Descuento segundo hermano inscrito',
        'Jersonis Cubiro|2016' => 'Descuento segundo hermano inscrito',
        'Andres Al Chaer|2016' => 'Descuento segundo hermano inscrito',
        'Dylan Betancourt|2015' => 'Descuento hermanos gemelos',
    ];

    $excepcionesPorJugador = []; // id_jugador => ['id', 'tipo', 'monto_ord', 'monto_pronto']
    foreach ($atletas as $atleta) {
        $clave = "{$atleta['nombre']} {$atleta['apellido']}|{$atleta['cat']}";
        if (isset($exoneradosClaves[$clave])) {
            $stmt = $pdo->prepare("
                INSERT INTO negocio.excepcion_cobro_jugador (
                    id_academia, id_jugador, tipo_excepcion, monto_mensual_usd,
                    permite_pronto_pago, monto_pronto_pago_usd, vigente_desde,
                    vigente_hasta, motivo, id_usuario_aprobador
                ) VALUES (
                    :id_academia, :id_jugador, 'exoneracion', 0.00,
                    FALSE, NULL, :vigente_desde,
                    NULL, :motivo, :id_usuario_aprobador
                ) RETURNING id
            ");
            $stmt->execute([
                'id_academia' => $idAcademia,
                'id_jugador' => $atleta['id'],
                'vigente_desde' => $inicioPolitica,
                'motivo' => $exoneradosClaves[$clave],
                'id_usuario_aprobador' => $idAdmin,
            ]);
            $excepcionesPorJugador[$atleta['id']] = [
                'id' => (string)$stmt->fetchColumn(),
                'tipo' => 'exoneracion',
                'monto_ord' => '0.00',
                'monto_pronto' => null,
            ];
        } elseif (isset($tarifaReducidaClaves[$clave])) {
            $stmt = $pdo->prepare("
                INSERT INTO negocio.excepcion_cobro_jugador (
                    id_academia, id_jugador, tipo_excepcion, monto_mensual_usd,
                    permite_pronto_pago, monto_pronto_pago_usd, vigente_desde,
                    vigente_hasta, motivo, id_usuario_aprobador
                ) VALUES (
                    :id_academia, :id_jugador, 'tarifa_reducida', 15.00,
                    TRUE, 12.00, :vigente_desde,
                    NULL, :motivo, :id_usuario_aprobador
                ) RETURNING id
            ");
            $stmt->execute([
                'id_academia' => $idAcademia,
                'id_jugador' => $atleta['id'],
                'vigente_desde' => $inicioPolitica,
                'motivo' => $tarifaReducidaClaves[$clave],
                'id_usuario_aprobador' => $idAdmin,
            ]);
            $excepcionesPorJugador[$atleta['id']] = [
                'id' => (string)$stmt->fetchColumn(),
                'tipo' => 'tarifa_reducida',
                'monto_ord' => '15.00',
                'monto_pronto' => '12.00',
            ];
        }
    }

    // -------------------------------------------------------------------------
    // 9. Obligaciones, Pagos Bimonetarios, Ajustes Pronto-Pago y Saldo a Favor
    // -------------------------------------------------------------------------
    // Atletas con mora crónica realista (para Top Morosidad)
    $atletasMorosos = array_flip([
        'Josue Escalona|2013',
        'Abraham Garcia|2013',
        'Jose Escobar|2015',
        'Daniel Martínez|2015',
        'Humberto Alvarado|2016',
        'Sthefan Lezama|2016',
        'Nelson Ramirez|2017',
        'Daniel Borges|2017',
        'Aaron Parra|2017',
    ]);

    // Familias a las que daremos excedente real de saldo a favor en Libro Mayor
    $excedentesFamilia = [
        'castaneda_2013' => '15.00', // $15 en M-2 y consume $10 en M-1 => $5 remanente
        'medina_2013' => '10.00',
        'familia_atacho' => '15.00',
        'mujica_2017' => '20.00',
    ];

    $stmtInsertObligacion = $pdo->prepare("
        INSERT INTO negocio.obligacion (
            id_academia, id_jugador, concepto, descripcion,
            periodo_inicio, periodo_fin, fecha_vencimiento,
            id_politica_cobranza, id_excepcion_cobro,
            monto_ordinario_usd, monto_pronto_pago_usd,
            fecha_limite_pronto_pago, estado_pronto_pago, estado,
            creado_en, actualizado_en
        ) VALUES (
            :id_academia, :id_jugador, :concepto, :descripcion,
            :periodo_inicio, :periodo_fin, :fecha_vencimiento,
            :id_politica_cobranza, :id_excepcion_cobro,
            :monto_ordinario_usd, :monto_pronto_pago_usd,
            :fecha_limite_pronto_pago, :estado_pronto_pago, :estado,
            :creado_en, :actualizado_en
        ) RETURNING id
    ");

    $stmtInsertAjuste = $pdo->prepare("
        INSERT INTO negocio.ajuste_obligacion (
            id_academia, id_obligacion, tipo_ajuste, monto_usd,
            motivo, id_usuario_aprobador, id_ajuste_revertido, creado_en
        ) VALUES (
            :id_academia, :id_obligacion, :tipo_ajuste, :monto_usd,
            :motivo, :id_usuario_aprobador, NULL, :creado_en
        )
    ");

    $stmtInsertPago = $pdo->prepare("
        INSERT INTO negocio.pago (
            id_academia, id_representante, monto_recibido, moneda_recibida,
            equivalente_usd, id_tasa_cambio, valor_tasa_aplicada, metodo_pago,
            referencia, comprobante_url, fecha_recepcion, fecha_registro,
            id_usuario_registro, estado, clave_idempotencia,
            fecha_reversion, id_usuario_reversion, motivo_reversion
        ) VALUES (
            :id_academia, :id_representante, :monto_recibido, :moneda_recibida,
            :equivalente_usd, :id_tasa_cambio, :valor_tasa_aplicada, :metodo_pago,
            :referencia, NULL, :fecha_recepcion, :fecha_registro,
            :id_usuario_registro, :estado, :clave_idempotencia,
            :fecha_reversion, :id_usuario_reversion, :motivo_reversion
        ) RETURNING id
    ");

    $stmtInsertImputacion = $pdo->prepare("
        INSERT INTO negocio.imputacion_pago (
            id_academia, id_pago, id_obligacion, monto_imputado_usd, estado, creado_en
        ) VALUES (
            :id_academia, :id_pago, :id_obligacion, :monto_imputado_usd, :estado, :creado_en
        )
    ");

    $stmtInsertSaldoFavor = $pdo->prepare("
        INSERT INTO negocio.movimiento_saldo_favor (
            id_academia, id_representante, tipo_movimiento, monto_usd,
            id_pago_origen, id_obligacion_destino, descripcion, id_usuario_registro, creado_en
        ) VALUES (
            :id_academia, :id_representante, :tipo_movimiento, :monto_usd,
            :id_pago_origen, :id_obligacion_destino, :descripcion, :id_usuario_registro, :creado_en
        )
    ");

    $totalObligaciones = 0;
    $totalPagos = 0;
    $totalImputaciones = 0;
    $totalMovSaldo = 0;
    $contadorPago = 0;
    $pagoRevertidoCreado = false;

    for ($offset = 5; $offset >= 0; $offset--) {
        $mesRef = $primerDiaMesActual->modify("-{$offset} months");
        $periodoKey = $mesRef->format('Y-m');
        $anioMes = (int)$mesRef->format('Y');
        $numMes = (int)$mesRef->format('n');
        $periodoInicio = $mesRef->format('Y-m-01');
        $periodoFin = $mesRef->format('Y-m-t');
        $fechaVencimiento = $mesRef->format('Y-m-25');
        $fechaLimitePronto = $mesRef->format('Y-m-10') . ' 23:59:59-04:00';
        $nombreMes = MESES_ES[$numMes] . " {$anioMes}";
        $idTasa = $idsTasaPorMes[$periodoKey];
        $valorTasa = $valoresTasaPorMes[$periodoKey];
        $creadoEnMes = $mesRef->format('Y-m-01') . ' 09:00:00-04:00';

        // Agrupar imputaciones por familia para generar pagos consolidados de hermanos
        $pagosMesPorFamilia = []; // familia_key => lista de items a imputar

        foreach ($atletas as $atleta) {
            // Atletas inactivos no se facturan en el último mes
            if ($atleta['estado'] === 'inactivo' && $offset === 0) {
                continue;
            }

            $claveAtleta = "{$atleta['nombre']} {$atleta['apellido']}|{$atleta['cat']}";
            $exc = $excepcionesPorJugador[$atleta['id']] ?? null;
            $esMoroso = isset($atletasMorosos[$claveAtleta]);

            $montoOrd = $exc !== null ? $exc['monto_ord'] : '25.00';
            $montoPronto = $exc !== null ? $exc['monto_pronto'] : '20.00';
            $idExc = $exc !== null ? $exc['id'] : null;

            // Determinar escenario de pago realista
            $escenario = 'pagada_ordinario';
            if ($exc !== null && $exc['tipo'] === 'exoneracion') {
                $escenario = 'exonerada';
            } elseif ($atleta['familia'] === 'castaneda_2013' && $offset === 2) {
                $escenario = 'pagada_ordinario_excedente';
            } elseif ($atleta['familia'] === 'castaneda_2013' && $offset === 1) {
                $escenario = 'pagada_con_saldo_favor';
            } elseif ($esMoroso && $offset <= 2) {
                $escenario = ($offset === 2 && ($atleta['idx'] % 2 === 0)) ? 'parcial' : 'impaga';
            } else {
                $dado = enteroDeterminista("fin-{$periodoKey}-{$atleta['id']}", 1, 100);
                if ($offset === 0) {
                    if ($dado <= 38) {
                        $escenario = 'pagada_pronto';
                    } elseif ($dado <= 64) {
                        $escenario = 'pagada_ordinario';
                    } elseif ($dado <= 76) {
                        $escenario = 'parcial';
                    } else {
                        $escenario = 'impaga';
                    }
                } elseif ($offset === 1) {
                    if ($dado <= 40) {
                        $escenario = 'pagada_pronto';
                    } elseif ($dado <= 82) {
                        $escenario = 'pagada_ordinario';
                    } elseif ($dado <= 92) {
                        $escenario = 'parcial';
                    } else {
                        $escenario = 'impaga';
                    }
                } else {
                    if ($dado <= 44) {
                        $escenario = 'pagada_pronto';
                    } elseif ($dado <= 92) {
                        $escenario = 'pagada_ordinario';
                    } elseif ($dado <= 97) {
                        $escenario = 'parcial';
                    } else {
                        $escenario = 'impaga';
                    }
                }
            }

            // Resolver estado final de la obligación y fecha de actualización coherente
            $fechaPagoDia = 15;
            if ($escenario === 'exonerada') {
                $estadoObl = 'exonerada';
                $estadoPronto = 'no_aplica';
                $descObl = "Mensualidad {$nombreMes} (Exonerado)";
                $actualizadoEnObl = $creadoEnMes;
            } elseif ($escenario === 'pagada_pronto') {
                $estadoObl = 'pagada';
                $estadoPronto = 'conseguido';
                $descObl = "Mensualidad {$nombreMes}";
                $maxDiaPronto = $offset === 0 ? min(10, max(1, $diaHoy)) : 10;
                $fechaPagoDia = enteroDeterminista("dia-pp-{$periodoKey}-{$atleta['id']}", 1, $maxDiaPronto);
                $actualizadoEnObl = sprintf('%s-%02d 14:30:00-04:00', $periodoKey, $fechaPagoDia);
            } elseif ($escenario === 'pagada_ordinario' || $escenario === 'pagada_ordinario_excedente' || $escenario === 'pagada_con_saldo_favor') {
                $estadoObl = 'pagada';
                $estadoPronto = 'vencido';
                $descObl = "Mensualidad {$nombreMes}";
                $minDiaOrd = $offset === 0 ? min(11, max(1, $diaHoy)) : 11;
                $maxDiaOrd = $offset === 0 ? max($minDiaOrd, min(25, $diaHoy)) : 24;
                $fechaPagoDia = enteroDeterminista("dia-ord-{$periodoKey}-{$atleta['id']}", $minDiaOrd, $maxDiaOrd);
                $actualizadoEnObl = sprintf('%s-%02d 16:00:00-04:00', $periodoKey, $fechaPagoDia);
            } elseif ($escenario === 'parcial') {
                $estadoObl = 'parcial';
                $estadoPronto = ($offset === 0 && $diaHoy <= 10) ? 'disponible' : 'vencido';
                $descObl = "Mensualidad {$nombreMes}";
                $maxDiaPar = $offset === 0 ? max(1, min(24, $diaHoy)) : 22;
                $fechaPagoDia = enteroDeterminista("dia-par-{$periodoKey}-{$atleta['id']}", 5, max(5, $maxDiaPar));
                if ($offset === 0 && $fechaPagoDia > $diaHoy) {
                    $fechaPagoDia = max(1, $diaHoy);
                }
                $actualizadoEnObl = sprintf('%s-%02d 15:15:00-04:00', $periodoKey, $fechaPagoDia);
            } else {
                // impaga
                $estadoObl = ($offset > 0 || $diaHoy > 25) ? 'vencida' : 'pendiente';
                $estadoPronto = ($offset === 0 && $diaHoy <= 10) ? 'disponible' : 'vencido';
                $descObl = "Mensualidad {$nombreMes}";
                $actualizadoEnObl = $creadoEnMes;
            }

            $stmtInsertObligacion->execute([
                'id_academia' => $idAcademia,
                'id_jugador' => $atleta['id'],
                'concepto' => 'mensualidad',
                'descripcion' => $descObl,
                'periodo_inicio' => $periodoInicio,
                'periodo_fin' => $periodoFin,
                'fecha_vencimiento' => $fechaVencimiento,
                'id_politica_cobranza' => $idPolitica,
                'id_excepcion_cobro' => $idExc,
                'monto_ordinario_usd' => $montoOrd,
                'monto_pronto_pago_usd' => $montoPronto,
                'fecha_limite_pronto_pago' => $montoPronto !== null ? $fechaLimitePronto : null,
                'estado_pronto_pago' => $estadoPronto,
                'estado' => $estadoObl,
                'creado_en' => $creadoEnMes,
                'actualizado_en' => $actualizadoEnObl,
            ]);
            $idObligacion = (string)$stmtInsertObligacion->fetchColumn();
            $totalObligaciones++;

            // Si pronto-pago conseguido, registrar descuento_pronto_pago exacto con bcmath
            if ($escenario === 'pagada_pronto' && $montoPronto !== null) {
                $descuento = DecimalMath::restar($montoOrd, $montoPronto, 2);
                $stmtInsertAjuste->execute([
                    'id_academia' => $idAcademia,
                    'id_obligacion' => $idObligacion,
                    'tipo_ajuste' => 'descuento_pronto_pago',
                    'monto_usd' => $descuento,
                    'motivo' => "Descuento por pronto-pago ({$nombreMes})",
                    'id_usuario_aprobador' => $idAdmin,
                    'creado_en' => $actualizadoEnObl,
                ]);
                $pagosMesPorFamilia[$atleta['familia']][] = [
                    'id_obligacion' => $idObligacion,
                    'id_representante' => $atleta['id_representante'],
                    'monto_usd' => $montoPronto,
                    'fecha_pago' => $actualizadoEnObl,
                    'excedente_usd' => '0.00',
                    'consumir_saldo_usd' => '0.00',
                ];
            } elseif ($escenario === 'pagada_ordinario') {
                $pagosMesPorFamilia[$atleta['familia']][] = [
                    'id_obligacion' => $idObligacion,
                    'id_representante' => $atleta['id_representante'],
                    'monto_usd' => $montoOrd,
                    'fecha_pago' => $actualizadoEnObl,
                    'excedente_usd' => '0.00',
                    'consumir_saldo_usd' => '0.00',
                ];
            } elseif ($escenario === 'pagada_ordinario_excedente') {
                $pagosMesPorFamilia[$atleta['familia']][] = [
                    'id_obligacion' => $idObligacion,
                    'id_representante' => $atleta['id_representante'],
                    'monto_usd' => $montoOrd,
                    'fecha_pago' => $actualizadoEnObl,
                    'excedente_usd' => '15.00',
                    'consumir_saldo_usd' => '0.00',
                ];
            } elseif ($escenario === 'pagada_con_saldo_favor') {
                // $15 en pago + $10 consumidos de saldo a favor = $25
                $montoPagoCaja = DecimalMath::restar($montoOrd, '10.00', 2);
                $pagosMesPorFamilia[$atleta['familia']][] = [
                    'id_obligacion' => $idObligacion,
                    'id_representante' => $atleta['id_representante'],
                    'monto_usd' => $montoPagoCaja,
                    'fecha_pago' => $actualizadoEnObl,
                    'excedente_usd' => '0.00',
                    'consumir_saldo_usd' => '10.00',
                ];
            } elseif ($escenario === 'parcial') {
                $abonoUsd = DecimalMath::esIgual($montoOrd, '15.00') ? '7.50' : '10.00';
                $pagosMesPorFamilia[$atleta['familia']][] = [
                    'id_obligacion' => $idObligacion,
                    'id_representante' => $atleta['id_representante'],
                    'monto_usd' => $abonoUsd,
                    'fecha_pago' => $actualizadoEnObl,
                    'excedente_usd' => '0.00',
                    'consumir_saldo_usd' => '0.00',
                ];
            }
        }

        // Obligaciones extra realistas (uniformes en M-2, torneo en M-1)
        if ($offset === 2 || $offset === 1) {
            $conceptoExtra = $offset === 2 ? 'uniforme' : 'torneo';
            $descExtra = $offset === 2 ? 'Kit uniforme oficial Obelisco FC' : 'Inscripción Torneo Regional Barquisimeto';
            $montoExtra = $offset === 2 ? '30.00' : '15.00';
            $seleccion = array_slice($atletas, $offset === 2 ? 0 : 13, 10);

            foreach ($seleccion as $atleta) {
                $pagadaExtra = (enteroDeterminista("ext-{$conceptoExtra}-{$atleta['id']}", 1, 100) <= 75);
                $fechaPagoExt = sprintf('%s-%02d 15:00:00-04:00', $periodoKey, 18);

                $stmtInsertObligacion->execute([
                    'id_academia' => $idAcademia,
                    'id_jugador' => $atleta['id'],
                    'concepto' => $conceptoExtra,
                    'descripcion' => $descExtra,
                    'periodo_inicio' => $periodoInicio,
                    'periodo_fin' => $periodoFin,
                    'fecha_vencimiento' => $fechaVencimiento,
                    'id_politica_cobranza' => null,
                    'id_excepcion_cobro' => null,
                    'monto_ordinario_usd' => $montoExtra,
                    'monto_pronto_pago_usd' => null,
                    'fecha_limite_pronto_pago' => null,
                    'estado_pronto_pago' => 'no_aplica',
                    'estado' => $pagadaExtra ? 'pagada' : 'vencida',
                    'creado_en' => $creadoEnMes,
                    'actualizado_en' => $pagadaExtra ? $fechaPagoExt : $creadoEnMes,
                ]);
                $idOblExt = (string)$stmtInsertObligacion->fetchColumn();
                $totalObligaciones++;

                if ($pagadaExtra) {
                    $pagosMesPorFamilia[$atleta['familia']][] = [
                        'id_obligacion' => $idOblExt,
                        'id_representante' => $atleta['id_representante'],
                        'monto_usd' => $montoExtra,
                        'fecha_pago' => $fechaPagoExt,
                        'excedente_usd' => '0.00',
                        'consumir_saldo_usd' => '0.00',
                    ];
                }
            }
        }

        // Insertar pagos (consolidados cuando hay hermanos en el mismo mes)
        foreach ($pagosMesPorFamilia as $familiaKey => $items) {
            $contadorPago++;
            $idRep = $items[0]['id_representante'];
            $fechaPago = $items[0]['fecha_pago'];
            $sumaImputacionesUsd = '0.00';
            $excedenteExtraUsd = '0.00';

            foreach ($items as $it) {
                $sumaImputacionesUsd = DecimalMath::sumar($sumaImputacionesUsd, $it['monto_usd'], 2);
                $excedenteExtraUsd = DecimalMath::sumar($excedenteExtraUsd, $it['excedente_usd'], 2);
            }

            // Excedente adicional único en M-1 para las familias seleccionadas (saldo a favor disponible)
            if ($offset === 1 && $familiaKey !== 'castaneda_2013' && isset($excedentesFamilia[$familiaKey])) {
                $excedenteExtraUsd = DecimalMath::sumar($excedenteExtraUsd, $excedentesFamilia[$familiaKey], 2);
            }

            $equivalenteUsd = DecimalMath::sumar($sumaImputacionesUsd, $excedenteExtraUsd, 2);
            [$metodo, $moneda] = elegirMetodoPago("{$periodoKey}-{$familiaKey}-{$contadorPago}");
            $montoRecibido = $moneda === 'VES'
                ? DecimalMath::redondear(DecimalMath::multiplicar($equivalenteUsd, $valorTasa, 4), 2)
                : $equivalenteUsd;
            $referencia = generarReferencia($metodo, "REF-{$periodoKey}-{$contadorPago}");
            $claveIdem = MARCADOR_IDEMPOTENCIA . "PAG-{$periodoKey}-" . str_pad((string)$contadorPago, 4, '0', STR_PAD_LEFT);

            $stmtInsertPago->execute([
                'id_academia' => $idAcademia,
                'id_representante' => $idRep,
                'monto_recibido' => $montoRecibido,
                'moneda_recibida' => $moneda,
                'equivalente_usd' => $equivalenteUsd,
                'id_tasa_cambio' => $idTasa,
                'valor_tasa_aplicada' => $valorTasa,
                'metodo_pago' => $metodo,
                'referencia' => $referencia,
                'fecha_recepcion' => $fechaPago,
                'fecha_registro' => $fechaPago,
                'id_usuario_registro' => $idAdmin,
                'estado' => 'confirmado',
                'clave_idempotencia' => $claveIdem,
                'fecha_reversion' => null,
                'id_usuario_reversion' => null,
                'motivo_reversion' => null,
            ]);
            $idPago = (string)$stmtInsertPago->fetchColumn();
            $totalPagos++;

            foreach ($items as $it) {
                $stmtInsertImputacion->execute([
                    'id_academia' => $idAcademia,
                    'id_pago' => $idPago,
                    'id_obligacion' => $it['id_obligacion'],
                    'monto_imputado_usd' => $it['monto_usd'],
                    'estado' => 'aplicada',
                    'creado_en' => $fechaPago,
                ]);
                $totalImputaciones++;

                if (DecimalMath::esMayor($it['consumir_saldo_usd'], '0.00')) {
                    $stmtInsertSaldoFavor->execute([
                        'id_academia' => $idAcademia,
                        'id_representante' => $idRep,
                        'tipo_movimiento' => 'consumo_obligacion',
                        'monto_usd' => $it['consumir_saldo_usd'],
                        'id_pago_origen' => null,
                        'id_obligacion_destino' => $it['id_obligacion'],
                        'descripcion' => "Aplicación de saldo a favor en {$nombreMes}",
                        'id_usuario_registro' => $idAdmin,
                        'creado_en' => $fechaPago,
                    ]);
                    $totalMovSaldo++;
                }
            }

            if (DecimalMath::esMayor($excedenteExtraUsd, '0.00')) {
                $stmtInsertSaldoFavor->execute([
                    'id_academia' => $idAcademia,
                    'id_representante' => $idRep,
                    'tipo_movimiento' => 'ingreso_excedente',
                    'monto_usd' => $excedenteExtraUsd,
                    'id_pago_origen' => $idPago,
                    'id_obligacion_destino' => null,
                    'descripcion' => "Excedente de pago familiar registrado en {$nombreMes}",
                    'id_usuario_registro' => $idAdmin,
                    'creado_en' => $fechaPago,
                ]);
                $totalMovSaldo++;
            }

            // Registrar 1 único pago revertido histórico en M-1 para demostrar auditoría no destructiva
            if (!$pagoRevertidoCreado && $offset === 1 && count($items) === 1) {
                $contadorPago++;
                $claveRev = MARCADOR_IDEMPOTENCIA . 'PAG-REV-0001';
                $montoRevVes = DecimalMath::redondear(DecimalMath::multiplicar('25.00', $valorTasa, 4), 2);
                $stmtInsertPago->execute([
                    'id_academia' => $idAcademia,
                    'id_representante' => $idRep,
                    'monto_recibido' => $montoRevVes,
                    'moneda_recibida' => 'VES',
                    'equivalente_usd' => '25.00',
                    'id_tasa_cambio' => $idTasa,
                    'valor_tasa_aplicada' => $valorTasa,
                    'metodo_pago' => 'pago_movil',
                    'referencia' => '998123',
                    'fecha_recepcion' => $fechaPago,
                    'fecha_registro' => $fechaPago,
                    'id_usuario_registro' => $idAdmin,
                    'estado' => 'revertido',
                    'clave_idempotencia' => $claveRev,
                    'fecha_reversion' => $fechaPago,
                    'id_usuario_reversion' => $idAdmin,
                    'motivo_reversion' => 'Transferencia duplicada por error de referencia bancaria',
                ]);
                $idPagoRev = (string)$stmtInsertPago->fetchColumn();
                $totalPagos++;

                $stmtInsertImputacion->execute([
                    'id_academia' => $idAcademia,
                    'id_pago' => $idPagoRev,
                    'id_obligacion' => $items[0]['id_obligacion'],
                    'monto_imputado_usd' => '25.00',
                    'estado' => 'revertida',
                    'creado_en' => $fechaPago,
                ]);
                $totalImputaciones++;
                $pagoRevertidoCreado = true;
            }
        }
    }

    echo " [+] Obligaciones: {$totalObligaciones} | Pagos: {$totalPagos} | Imputaciones: {$totalImputaciones} | Movimientos saldo a favor: {$totalMovSaldo}\n";

    // -------------------------------------------------------------------------
    // 10. Egresos Operativos (6 meses con flujo neto positivo realista)
    // -------------------------------------------------------------------------
    $stmtInsertGasto = $pdo->prepare("
        INSERT INTO negocio.gasto (
            id_academia, categoria, concepto, monto_original, moneda,
            equivalente_usd, id_tasa_cambio, valor_tasa_aplicada,
            metodo_pago, referencia, beneficiario, comprobante_url,
            fecha_gasto, id_usuario_registro, estado, clave_idempotencia
        ) VALUES (
            :id_academia, :categoria, :concepto, :monto_original, :moneda,
            :equivalente_usd, :id_tasa_cambio, :valor_tasa_aplicada,
            :metodo_pago, :referencia, :beneficiario, NULL,
            :fecha_gasto, :id_usuario_registro, 'activo', :clave_idempotencia
        )
    ");

    $totalGastos = 0;
    for ($offset = 5; $offset >= 0; $offset--) {
        $mesRef = $primerDiaMesActual->modify("-{$offset} months");
        $periodoKey = $mesRef->format('Y-m');
        $numMes = (int)$mesRef->format('n');
        $nombreMes = MESES_ES[$numMes];
        $idTasa = $idsTasaPorMes[$periodoKey];
        $valorTasa = $valoresTasaPorMes[$periodoKey];
        $maxDia = $offset === 0 ? max(1, min(28, $diaHoy)) : 28;

        $gastosDelMes = [
            ['nomina_entrenadores', "Honorarios cuerpo técnico ({$nombreMes})", '440.00', 'USD', 'efectivo_usd', 'Cuerpo Técnico Obelisco FC', min(20, $maxDia)],
            ['mantenimiento', 'Mantenimiento y demarcación de cancha', '120.00', 'VES', 'transferencia_bancaria', 'Servicios Deportivos Lara C.A.', min(12, $maxDia)],
            ['logistica', 'Hidratación y hielo para entrenamientos', '48.00', 'VES', 'pago_movil', 'Distribuidora Agua Pura', min(8, $maxDia)],
            ['logistica', 'Arbitraje y planillas jornada infantil', '75.00', 'USD', 'efectivo_usd', 'Colegio de Árbitros Lara', min(15, $maxDia)],
            ['otro', 'Servicio de internet, agua y papelería', '32.00', 'VES', 'pago_movil', 'Proveedores Sede Obelisco', min(5, $maxDia)],
        ];

        // Compra bimestral de material deportivo para variar la serie mensual
        if ($offset % 2 === 0) {
            $gastosDelMes[] = ['material_deportivo', 'Balones Golty #4 y #5, conos y petos', '135.00', 'USD', 'zelle', 'Deportes Barquisimeto', min(10, $maxDia)];
        }
        if ($offset === 3) {
            $gastosDelMes[] = ['otro', 'Botiquín de primeros auxilios e insumos', '45.00', 'VES', 'pago_movil', 'Farmacia Central Lara', 14];
        }

        foreach ($gastosDelMes as $gi => [$catGasto, $concepto, $equivUsd, $moneda, $metodo, $beneficiario, $diaGasto]) {
            $montoOriginal = $moneda === 'VES'
                ? DecimalMath::redondear(DecimalMath::multiplicar($equivUsd, $valorTasa, 4), 2)
                : $equivUsd;
            $fechaGasto = sprintf('%s-%02d', $periodoKey, max(1, $diaGasto));
            $referencia = generarReferencia($metodo, "GAS-{$periodoKey}-{$gi}");
            $claveGasto = MARCADOR_IDEMPOTENCIA . "GAS-{$periodoKey}-{$gi}";

            $stmtInsertGasto->execute([
                'id_academia' => $idAcademia,
                'categoria' => $catGasto,
                'concepto' => $concepto,
                'monto_original' => $montoOriginal,
                'moneda' => $moneda,
                'equivalente_usd' => $equivUsd,
                'id_tasa_cambio' => $idTasa,
                'valor_tasa_aplicada' => $valorTasa,
                'metodo_pago' => $metodo,
                'referencia' => $referencia,
                'beneficiario' => $beneficiario,
                'fecha_gasto' => $fechaGasto,
                'id_usuario_registro' => $idAdmin,
                'clave_idempotencia' => $claveGasto,
            ]);
            $totalGastos++;
        }
    }
    echo " [+] Egresos operativos cargados: {$totalGastos} gastos (últimos 6 meses)\n";

    $pdo->commit();

    echo "\n ✅ Datos de demostración de Obelisco FC cargados exitosamente.\n";
    echo "    Ahora puedes abrir Gestión → Reportes para mostrar Finanzas, Asistencia y Deportivo.\n";
    echo "    Usuarios entrenadores creados (clave: " . CLAVE_ENTRENADOR_DEMO . "):\n";
    echo "      - carlos_mendoza  (Sub-{$sub2013} 2013, Sub-{$sub2015} 2015)\n";
    echo "      - luis_rodriguez  (Sub-{$sub2016} 2016, Asistente Sub-{$sub2013})\n";
    echo "      - jose_torres     (Sub-{$sub2017} 2017, Sub-{$sub2019} 2019-2020)\n";
    echo "      - ana_colmenarez  (Sub-{$sub2021} 2021-2022, PF Sub-{$sub2015})\n";

} catch (\Throwable $e) {
    if (isset($pdo) && $pdo instanceof PDO && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    echo ' [X] Error cargando datos demo de Obelisco FC: ' . $e->getMessage() . "\n";
    exit(1);
}
