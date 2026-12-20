<?php

declare(strict_types=1);

namespace App\DTOs;

use App\Core\ErrorCodes;
use App\Core\ExcepcionApi;

final readonly class ConsultarReporteDeportivoDTO
{
    private const MODALIDADES_VALIDAS = ['futbol_campo', 'futbol_sala'];
    private const ESTADOS_ATLETA_VALIDOS = ['activo', 'inactivo', 'retirado'];
    private const ESTADOS_MEDICOS_VALIDOS = ['sin_ficha', 'sin_certificado', 'vencido', 'por_vencer', 'vigente'];

    public function __construct(
        public ?string $idTemporada,
        public ?string $idCategoria,
        public ?string $modalidad,
        public ?string $idEquipo,
        public ?string $estadoAtleta,
        public ?string $estadoMedico
    ) {}

    public static function desdeQuery(array $query): self
    {
        $idTemporada = self::validarUuidOpcional($query['id_temporada'] ?? null, 'temporada');
        $idCategoria = self::validarUuidOpcional($query['id_categoria'] ?? null, 'categoría');
        $idEquipo = self::validarUuidOpcional($query['id_equipo'] ?? null, 'equipo');

        $modalidadRaw = self::limpiar($query['modalidad'] ?? null);
        $modalidad = $modalidadRaw !== null ? strtolower($modalidadRaw) : null;
        if ($modalidad !== null && !in_array($modalidad, self::MODALIDADES_VALIDAS, true)) {
            throw new ExcepcionApi(
                "La modalidad debe ser 'futbol_campo' o 'futbol_sala'.",
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        $estadoAtletaRaw = self::limpiar($query['estado_atleta'] ?? null);
        $estadoAtleta = $estadoAtletaRaw !== null ? strtolower($estadoAtletaRaw) : null;
        if ($estadoAtleta !== null && !in_array($estadoAtleta, self::ESTADOS_ATLETA_VALIDOS, true)) {
            throw new ExcepcionApi(
                "El estado del atleta debe ser 'activo', 'inactivo' o 'retirado'.",
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        $estadoMedicoRaw = self::limpiar($query['estado_medico'] ?? null);
        $estadoMedico = $estadoMedicoRaw !== null ? strtolower($estadoMedicoRaw) : null;
        if ($estadoMedico !== null && !in_array($estadoMedico, self::ESTADOS_MEDICOS_VALIDOS, true)) {
            throw new ExcepcionApi(
                "El estado médico debe ser 'sin_ficha', 'sin_certificado', 'vencido', 'por_vencer' o 'vigente'.",
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }

        return new self(
            idTemporada: $idTemporada,
            idCategoria: $idCategoria,
            modalidad: $modalidad,
            idEquipo: $idEquipo,
            estadoAtleta: $estadoAtleta,
            estadoMedico: $estadoMedico
        );
    }

    private static function limpiar(mixed $valor): ?string
    {
        if ($valor === null) {
            return null;
        }
        $texto = trim((string)$valor);
        return $texto === '' ? null : $texto;
    }

    private static function validarUuidOpcional(mixed $valor, string $etiqueta): ?string
    {
        $limpio = self::limpiar($valor);
        if ($limpio === null) {
            return null;
        }
        if (!preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $limpio)) {
            throw new ExcepcionApi(
                "El identificador de {$etiqueta} es inválido o no tiene formato UUID.",
                ErrorCodes::DATOS_INVALIDOS,
                422
            );
        }
        return $limpio;
    }
}
