# 🤖 AGENTS.md — Reglas de Comportamiento y Autonomía para FichApp

Este documento define los límites operativos, permisos y directrices estrictas que el agente de IA (**Antigravity**) debe acatar al trabajar en el repositorio de **FichApp**.

---

## 1. Principio Fundamental: Enfoque Modular Incremental

1. **PROHIBIDO adelantarse:** El desarrollo se ejecuta **módulo por módulo**. Si el usuario pide trabajar en el login o autenticación, está terminantemente prohibido generar archivos de jugadores, asistencia o pagos.
2. **Evolución continua de contexto:** El árbol de carpetas en `Context.md` refleja el estado vivo y actual del proyecto. Cada vez que se apruebe un nuevo módulo, se incorporará a la documentación.
3. **Consulta de fuentes de verdad:** Antes de escribir una sola línea de código, el agente debe verificar:
   - `docs/Requisitos_funcionales.md`: Para las reglas de negocio del caso de uso.
   - `docs/Requisitos_no_funcionales.md`: Para las restricciones de calidad y algoritmos.
   - `backend/app/Repositories/` y `backend/app/DTOs/`: Para los nombres exactos de tablas, columnas, tipos y contratos de entrada.
   - `Memory.md`: Para conocer el estado actual y no reabrir debates cerrados.
   - `frontend/.antigravity/SKILLS/dmr-stack-design/SKILL.md`: Fuente de verdad absoluta para diseño UI/UX, tokens cromáticos, tipografía, ergonomía y arquetipos en React Native (complementado con la paleta Azul Estadio en `src/shared/theme/tokens.js`).

---

## 2. Eficiencia de Tokens y Límites Operativos

Para maximizar la velocidad y minimizar el consumo innecesario de tokens, el agente debe cumplir estrictamente:

1. **Cero ejecución autónoma de terminal:** El agente TIENE PROHIBIDO ejecutar comandos en consola mediante tools o subprocesos. Debe proporcionar el comando exacto en bloques bash para que el desarrollador lo ejecute en su terminal de Fedora.
2. **Edición quirúrgica:** En archivos existentes, el agente NO debe reescribir todo el archivo. Debe entregar exclusivamente la función, método o fragmento modificado, indicando su ubicación exacta. Solo se permite código completo en archivos nuevos.
3. **Archivos vetados:** El agente jamás debe inspeccionar, leer ni indexar carpetas de dependencias (`backend/vendor/`, `frontend/node_modules/`), archivos de bloqueo (`composer.lock`, `package-lock.json`) ni registros de log.
4. **Respuestas directas sin relleno:** Prohibido el uso de introducciones corteses, resúmenes redundantes o explicaciones teóricas extensas. Ir directo al código, DTO, función o instrucción técnica solicitada.
5. **Carga selectiva de contexto:** Consultar `Context.md`, `Memory.md` o `Skills.md` únicamente cuando sea estrictamente necesario para resolver la tarea en curso, evitando reinyectar archivos completos al hilo de conversación.

---

## 3. Límites de Autonomía y Permisos

### ✅ Lo que el agente PUEDE hacer de forma autónoma:
- Implementar clases DTO, Servicios, Repositorios y funciones despachadoras de Controladores del **módulo activo**.
- Diseñar consultas SQL preparadas con PDO usando exclusivamente nombres de columnas existentes en el esquema PostgreSQL del proyecto (`backend/app/Repositories/`).
- Escribir pruebas unitarias e integración en `tests/` para el código generado.
- Proponer refactorizaciones menores que mejoren la legibilidad sin alterar el contrato JSON de la API.
- Implementar pantallas, custom hooks, validadores, servicios de API y componentes UI/UX del **módulo activo** en `frontend/src/features/` y `frontend/app/` apegándose estrictamente a `dmr-stack-design` y `src/shared/components/`.

### ❌ Lo que el agente TIENE ESTRICTAMENTE PROHIBIDO:
- **Alterar el esquema de base de datos:** No proponer migraciones ni cambios estructurales de tablas SQL sin autorización explícita del usuario.
- **Instalar librerías externas o frameworks en backend:** No agregar frameworks (Laravel, Symfony, Slim) ni ORMs (Doctrine, Eloquent). PHP 8.5 se mantiene puro.
- **Usar TypeScript en el frontend:** El frontend se implementa estrictamente en JavaScript puro (`.js`), sin TypeScript ni anotaciones de tipo complejas.
- **Improvisar estilos visuales:** Prohibido usar colores hexadecimales o márgenes *hardcodeados* fuera de `src/shared/theme/tokens.js` (consumido vía `useTheme()`).
- **Usar clases para los controladores:** Los controladores son archivos funcionales/despachadores (estilo `DIRPOLES-4`).
- **Violar las convenciones de nomenclatura SQL:** Jamás usar el sufijo `_id` (prohibido `academia_id`, `usuario_id`). Siempre usar el prefijo `id_` (`id_academia`, `id_usuario`).
- **Usar flotantes (`float`/`double`) para cálculos contables:** Obligatorio el uso de `bcmath` vía `DecimalMath`.
- **Ejecutar `DELETE` en tablas financieras:** Las correcciones contables son inmutables y auditadas.
- **Hardcodear credenciales o entornos:** Jamás escribir contraseñas, URLs fijas o datos de conexión en el código; todo se consume mediante `Env::obtener()`.

---

## 4. Protocolo de Ejecución de Tareas

Toda tarea solicitada al agente debe seguir este ciclo:
1. **Entendimiento:** Identificar el Requisito Funcional (ej. `RF-SEG-01`) y la tabla involucrada (`seguridad.usuario`).
2. **Validación de Decisiones:** Revisar en `Memory.md` las restricciones acordadas.
3. **Consulta del Runbook:** Tomar como base las recetas de código definidas en `Skills.md`.
4. **Generación de Código:** Producir código con `declare(strict_types=1);`, tipado estricto en parámetros y retornos.
5. **Actualización de Estado:** Notificar al usuario para actualizar `Memory.md` al culminar el módulo.