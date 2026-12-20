<div align="center">

<img src="./frontend/assets/fichapp-sin-fondo.png" alt="FichApp Logo" width="168" />

# FichApp

**Plataforma SaaS *mobile-first* de gestión deportiva, operativa y contable para academias de fútbol**

Validada en piloto real con **Obelisco FC** (Barquisimeto, Venezuela) · *by DMR Stack*

<br />

[![PHP](https://img.shields.io/badge/PHP-8.5%20Puro-14357A?style=for-the-badge&logo=php&logoColor=white)](https://www.php.net/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16%2B-102A63?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![React Native](https://img.shields.io/badge/React%20Native-0.88-008BA5?style=for-the-badge&logo=react&logoColor=white)](https://reactnative.dev/)
[![Expo](https://img.shields.io/badge/Expo-SDK%2058-0A1136?style=for-the-badge&logo=expo&logoColor=white)](https://expo.dev/)
[![TanStack Query](https://img.shields.io/badge/TanStack%20Query-v5-008BA5?style=for-the-badge&logo=reactquery&logoColor=white)](https://tanstack.com/query)
[![PHPUnit](https://img.shields.io/badge/PHPUnit-11-26D3B4?style=for-the-badge&logo=php&logoColor=0A1136)](https://phpunit.de/)

<br />

[Propósito](#-desafíos-que-resuelve) · [Arquitectura](#-arquitectura-del-sistema) · [Módulos](#-alcance-funcional) · [API REST](#-endpoints-de-la-api-rest) · [Estructura](#-estructura-del-repositorio) · [Instalación](#-instalación-y-puesta-en-marcha) · [Roadmap](#-estado-del-proyecto-y-roadmap)

</div>

---

## 🎯 Desafíos que Resuelve

**FichApp** digitaliza la operación completa de escuelas y clubes formativos de fútbol en América Latina, combinando una API REST de alto rigor en **PHP 8.5 puro** (sin frameworks ni ORMs) con una aplicación móvil en **React Native + Expo SDK 58 (JavaScript puro)** optimizada tanto para gestión administrativa como para trabajo en cancha.

| Desafío | Solución en FichApp |
| :--- | :--- |
| **Economía bimonetaria (USD / VES)** | Obligaciones y cobros en dólares o bolívares con congelamiento histórico e inmutable de la tasa oficial BCV y aritmética exacta vía `bcmath`. |
| **Conciliación de pagos familiares** | Un pago o transferencia puede imputarse a múltiples obligaciones de hermanos, gestionando excedentes en un Libro Mayor (*Ledger*) de saldo a favor sin distorsionar la caja real. |
| **Pronto-pago opcional y fraccionado** | Beneficios acumulativos por abonos parciales antes de la fecha de corte configurada por cada academia. |
| **Operación en cancha *Offline-First*** | Registro de asistencia técnica sin conectividad mediante SQLite local y sincronización idempotente por UUID hacia PostgreSQL. |
| **Aislamiento Multi-Tenant estricto** | Segregación obligatoria por `id_academia` en todas las operaciones de negocio con bitácora de auditoría inmutable (`JSONB`). |

---

## 🏗️ Arquitectura del Sistema

```mermaid
flowchart LR
    subgraph Mobile["Frontend Móvil (Expo SDK 58 · JS Puro)"]
        Router["Expo Router\n(Hub & Spoke por Rol)"]
        TQ["TanStack Query v5\n(Caché 60s + Auto-invalidación)"]
        DS["DMR Stack UI\n(Paleta Azul Estadio)"]
        Secure["Expo Secure Store\n(Bearer Token)"]
    end

    subgraph Backend["Backend API REST (PHP 8.5 Puro · PSR-4 / PSR-12)"]
        Front["public/index.php\n+ Router"]
        MW["Middlewares\nCORS · RateLimit · Auth · Tenant · Admin"]
        Ctrl["Controllers\n(Despachadores Funcionales)"]
        DTO["DTOs\n(Readonly Classes)"]
        Svc["Services\n(Reglas + Transacciones + Auditoría)"]
        Repo["Repositories\n(PDO Preparado)"]
    end

    subgraph DB["PostgreSQL 16+"]
        Seg["Esquema seguridad\n(academia, usuario, rol, sesion_token, rate_limit, auditoria)"]
        Neg["Esquema negocio\n(temporada, categoria, equipo, jugador, ficha_medica, planteles, finanzas)"]
    end

    Router --> TQ --> Front
    Secure -.-> TQ
    DS -.-> Router
    Front --> MW --> Ctrl --> DTO --> Svc --> Repo
    Repo --> Seg
    Repo --> Neg
```

### Decisiones Técnicas Clave

| Capa | Stack | Principios de Ingeniería |
| :--- | :--- | :--- |
| **Base de Datos** | PostgreSQL 16+ | Esquemas separados (`seguridad` y `negocio`), tablas en singular, claves foráneas con prefijo `id_`, `NUMERIC(12,2)` / `NUMERIC(18,8)` y triggers automáticos para `actualizado_en`. |
| **Backend API** | PHP 8.5 Puro · Composer · PHPUnit 11 | Arquitectura híbrida (`DIRPOLES-4`): `Router → Middlewares → Controller funcional → DTO readonly → Service → Repository PDO`. Cero frameworks, cero ORMs, aritmética contable con `DecimalMath` (`bcmath`). |
| **Frontend Móvil** | React Native 0.88 · Expo SDK 58 · React 19.3 | Arquitectura *Feature-Based* en JavaScript puro (`.js`), Expo Router con navegación **Hub & Spoke** adaptada por rol, TanStack Query para caché anti-429 y sistema de diseño **DMR Stack** (`tokens.js`, `Plus Jakarta Sans` + `JetBrains Mono` con `tabular-nums`). |

---

## 🧩 Alcance Funcional

### 1. Seguridad, Acceso y Multi-Tenancy (`seguridad`)
- **Autenticación Bearer con estado (`RF-SEG-01`, `RF-SEG-03`):** Login por `nombre_usuario` (insensible a mayúsculas) y clave validada con `bcrypt`, emitiendo tokens criptográficos almacenados por hash SHA-256 en `seguridad.sesion_token` (30 días) con revocación individual o masiva.
- **Protección contra fuerza bruta (`RF-SEG-02`):** Bloqueo temporal (*lockout*) tras 5 intentos fallidos en 15 minutos (`seguridad.rate_limit`), complementado con rate limiting global por método HTTP.
- **Multi-Tenancy y Auditoría (`RF-SEG-04`, `RF-SEG-05`):** Contexto de academia inyectado por middleware y registro polimórfico inmutable en `seguridad.registro_auditoria` con metadatos `JSONB`.
- **Gestión de Personal:** CRUD completo de administradores y entrenadores con validación reactiva contra `/api/v1/usuarios/disponibilidad` (debounce `400ms`), soporte de prefijos telefónicos venezolanos (`0412`, `0414`, `0424`, `0416`, `0426`) y edición integral de documento y nombre de usuario.

### 2. Estructura Deportiva, Atletas y Familias (`negocio`)
- **Estructura del Club (`RF-DEP-01`):** Temporadas (`apertura`, `clausura`, `anual`) con garantía transaccional de temporada única activa por academia, categorías formativas (`futbol_campo` / `futbol_sala`) con año base y equipos por rama (`masculino`, `femenino`, `mixto`).
- **Atletas y Ficha Médica Satélite (`RF-DEP-02`, `RF-DEP-03`):** Inscripción con cédula opcional para categorías infantiles, validación de edad deportiva (`3–80` años), prevención de cédulas duplicadas contra jugadores y personal, y ficha médica satélite `1:0..1` mediante `UPSERT` idempotente.
- **Familias, Planteles y Cuerpo Técnico (`RF-DEP-04` a `RF-DEP-06`):** Vínculos familiares `N:M` con contacto principal, asignaciones de plantel con regla de equipo `base` único por temporada + `refuerzo` en categorías superiores, dorsales alfanuméricos (`VARCHAR(5)`, ej. `10B`) y cuerpo técnico por rol (`principal`, `asistente`, `preparador_fisico`, `entrenador_porteros`).

### 3. Operación en Cancha y Motor Financiero *(Fases 4 y 5 — Completadas)*
- **Asistencia *Offline-First* (`RF-ASI-01` a `RF-ASI-03`):** Sesiones diarias por equipo en SQLite local con detección de conectividad (`NetInfo`), precarga automática de planteles, selector de hora (`TimePicker`) y sincronización idempotente en lote (`UPSERT` por UUID). Incluye vista global consolidada para Administrador.
- **Motor Financiero y Cobranzas Multi-Moneda (`RF-FIN-01` a `RF-FIN-10`):** Tasas BCV manuales o sincronizadas vía API externa (con control diario), políticas de cobranza y becas/exoneraciones, emisión individual y masiva idempotente de mensualidades, saldos leídos desde `negocio.v_estado_obligacion`, cobros USD/VES con conversor rápido y tasa congelada, imputación familiar multi-hijo, pronto-pago fraccionado automático, Libro Mayor de saldo a favor, egresos operativos y reversiones/anulaciones no destructivas.

---

## 🔌 Endpoints de la API REST

Todas las respuestas respetan un contrato JSON estandarizado: `{ "exito": true, "datos": ... }` en éxito y `{ "exito": false, "error": { "codigo", "mensaje" } }` en error.

| Dominio | Rutas Principales | Control de Acceso |
| :--- | :--- | :--- |
| **Autenticación** | `POST /api/v1/auth/login` · `POST /logout` · `GET/PUT /perfil` · `PUT /clave` | Pública (`login`) / Bearer |
| **Personal** | `GET/POST /api/v1/usuarios` · `PUT /{id}` · `PATCH /{id}/estado` · `GET /disponibilidad` | `AdminMiddleware` |
| **Temporadas** | `GET/POST /api/v1/temporadas` · `GET /activa` · `PUT /{id}` · `PATCH /{id}/activar` | Lectura Tenant / Escritura Admin |
| **Categorías** | `GET/POST /api/v1/categorias` · `PUT /{id}` · `PATCH /{id}/estado` | Lectura Tenant / Escritura Admin |
| **Equipos** | `GET/POST /api/v1/equipos` · `PUT /{id}` · `PATCH /{id}/estado` | Lectura Tenant / Escritura Admin |
| **Atletas** | `GET/POST /api/v1/jugadores` · `PUT/DELETE /{id}` · `PATCH /{id}/estado` · `GET/PUT /{id}/ficha-medica` | Lectura por rol / Escritura Admin |
| **Representantes** | `GET/POST /api/v1/representantes` · `PUT /{id}` · `GET/POST/PUT/DELETE /api/v1/jugadores/{id}/representantes` | Lectura por rol / Escritura Admin |
| **Planteles** | `GET/POST/PUT/DELETE /api/v1/equipos/{id}/jugadores` · `/cuerpo-tecnico` · `GET /api/v1/mis-equipos` | Entrenador asignado / Admin |
| **Asistencia** | `GET/POST /api/v1/asistencias/sesiones` · `PUT /sesiones/{id}/registros` · `POST /sincronizar` | Entrenador asignado / Admin |
| **Finanzas** | `GET /api/v1/finanzas/resumen` · `/tasas` · `/politicas` · `/excepciones` · `/obligaciones` · `/pagos` · `/saldo-favor` · `/gastos` | `AdminMiddleware` |
| **Auditoría** | `GET /api/v1/auditoria` · `GET /api/v1/auditoria/filtros` · `GET /api/v1/auditoria/{id}` | `AdminMiddleware` |
| **Reportes** | `GET /api/v1/reportes/finanzas` · `/asistencia` · `/deportivo` | `AdminMiddleware` |
| **Backoffice SaaS** | `GET /api/v1/backoffice/resumen` · `/academias` · `/auditoria` | `SuperadminMiddleware` |

---

## 📁 Estructura del Repositorio

```text
fichapp/
├── databases/
│   └── fichapp_schema.sql                  # Esquema relacional PostgreSQL 16+ (seguridad + negocio)
├── docs/
│   ├── Requisitos_funcionales.md           # Especificación RF-SEG, RF-DEP, RF-ASI, RF-FIN
│   └── Requisitos_no_funcionales.md        # Atributos ISO/IEC 25010 y reglas de calidad
├── backend/                                # API REST en PHP 8.5 puro (PSR-4 / PSR-12)
│   ├── public/index.php                    # Front Controller único
│   ├── database/
│   │   ├── seed_admin.php                  # Seeder de roles, academia piloto y administrador
│   │   └── patch_v_estado_obligacion.sql   # Parche de vista contable (sin cruce cartesiano, reversiones y ledger)
│   ├── app/
│   │   ├── Core/                           # Database, Router, Respuesta, Auth, ContextoTenant, DecimalMath
│   │   ├── Middlewares/                    # Cors, RateLimit, Auth, Tenant, Admin
│   │   ├── DTOs/                           # Clases readonly inmutables de validación
│   │   ├── Controllers/                    # Despachadores funcionales (sin clases)
│   │   ├── Services/                       # Lógica de dominio, transacciones PDO y auditoría
│   │   ├── Repositories/                   # Consultas SQL preparadas con PDO
│   │   └── routes/                         # Endpoints modulares (/api/v1/...)
│   └── tests/
│       ├── Unit/                           # Pruebas unitarias con PHPUnit 11
│       └── postman/                        # Colecciones Postman de integración
└── frontend/                               # App Móvil Expo SDK 58 · Feature-Based (JS puro)
    ├── app/                                # Expo Router: (auth)/login y (app)/ Tabs Hub & Spoke
    │   └── (app)/                          # index, deportivo, estructura, atletas, representantes, planteles, finanzas, finanzas-config, obligaciones, cobros, egresos, gestion, personal, asistencia-global, auditoria, reportes, asistencia, academias, academia-detalle, auditoria-global, perfil
    └── src/
        ├── shared/                         # theme (tokens.js), api (httpClient, queryClient), storage, components (incl. DatePicker, TimePicker y Select buscable)
        └── features/
            ├── auth/                       # Login Hero Split, AuthContext, autofill y sesión segura
            ├── dashboard/                  # DashboardScreen aislado por rol (Admin con Tasa BCV + KPIs reales vs Entrenador)
            ├── usuarios/                   # Gestión de Personal con validación asíncrona (debounce 400ms)
            ├── deportivo/                  # Hub Deportivo por tareas, vista Planteles y Estructura del Club (CRUD)
            ├── atletas/                    # Atletas (cédula opcional, edad 3–80) y Ficha Médica satélite (UPSERT)
            ├── representantes/             # Representantes y Vínculos Familiares N:M (unicidad madre/padre)
            ├── planteles/                  # Conformación de Planteles (Base/Refuerzos/Dorsales), Cuerpo Técnico y Emergencias
            ├── asistencia/                 # Asistencia Offline-First (SQLite + NetInfo + sincronización en lote) y vista global Admin
            ├── finanzas/                   # Hub Finanzas, Tasas BCV, Políticas, Becas, Obligaciones, Cobros USD/VES, Saldo a Favor y Egresos
            ├── auditoria/                  # Bitácora inmutable de actividad en lenguaje humano
            ├── reportes/                   # Reportes estadísticos (Finanzas, Asistencia, Deportivo), gráficos nativos View y PDF
            ├── backoffice/                 # Backoffice SaaS global para Superadmin (academias, admins y auditoría)
            └── perfil/                     # Mi Perfil DMR Stack (edición de datos propios, cambio de clave y tema Claro/Oscuro)
```

---

## ⚙️ Requisitos Previos

- **PostgreSQL 16+**
- **PHP 8.5+** con extensiones `pdo_pgsql`, `pgsql`, `bcmath` y `mbstring`
- **Composer**
- **Node.js (LTS)** y **npm**
- **Expo Go** en Android/iOS o emulador local

---

## 🚀 Instalación y Puesta en Marcha

### 1. Clonar el repositorio

```bash
git clone <URL_DEL_REPOSITORIO>
cd fichapp
```

### 2. Crear la base de datos e importar el esquema

```bash
psql -U postgres -c "CREATE DATABASE fichapp_db;"
psql -U postgres -d fichapp_db -f databases/fichapp_schema.sql
```

### 3. Configurar y levantar el Backend (`backend/`)

```bash
cd backend
composer install
cp .env.example .env
```

Ajusta las credenciales de PostgreSQL en `backend/.env` (`DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`) y ejecuta el seeder inicial:

```bash
php database/seed_admin.php
```

> [!NOTE]
> El seeder registra los roles base (`superadmin`, `administrador`, `entrenador`), la academia piloto **Obelisco FC** y el usuario inicial `obelisco_admin` con contraseña `Admin2026*`.

Inicia el servidor de desarrollo en la red local (accesible desde dispositivos físicos con Expo Go):

```bash
php -S 0.0.0.0:8080 -t public
```

### 4. Configurar y levantar el Frontend Móvil (`frontend/`)

En una nueva terminal desde la raíz del proyecto:

```bash
cd frontend
npm install
cp .env.example .env
```

Configura `EXPO_PUBLIC_API_URL` en `frontend/.env` según tu entorno de prueba:

| Entorno | Valor sugerido para `EXPO_PUBLIC_API_URL` |
| :--- | :--- |
| **Emulador Android** | `http://10.0.2.2:8080` |
| **Dispositivo físico (misma red Wi-Fi)** | `http://<TU_IP_LOCAL>:8080` |
| **Web / iOS Simulator local** | `http://localhost:8080` |

Inicia Expo (con limpieza de caché al cambiar `.env`):

```bash
npx expo start -c
```

---

## 🧪 Pruebas

### Pruebas unitarias del Backend (PHPUnit 11)

```bash
cd backend
./vendor/bin/phpunit
```

### Pruebas de integración (Postman)

Las colecciones por módulo se encuentran en [`backend/tests/postman/`](./backend/tests/postman/) listas para importar y validar flujos completos contra la API local.

---

## 📌 Estado del Proyecto y Roadmap

### Backend (PHP 8.5 + PostgreSQL 16+)
- [x] **Fase 0:** Esquema relacional (`fichapp_schema.sql`), Requisitos Funcionales y No Funcionales.
- [x] **Fase 1:** Core, Middlewares, Autenticación Bearer, Lockout/Rate Limit y Auditoría.
- [x] **Fase 2:** Gestión de Personal y Accesos (`/api/v1/usuarios`, validación de disponibilidad y edición completa).
- [x] **Fase 3:** Estructura del Club (Temporadas, Categorías, Equipos), Atletas + Ficha Médica Satélite, Representantes y Vínculos Familiares N:M, Conformación de Planteles y Cuerpo Técnico + `/api/v1/mis-equipos`.
- [x] **Fase 4:** Operación en Cancha (Sesiones de práctica, pase de lista y sincronización *Offline-First* idempotente).
- [x] **Fase 5:** Motor Financiero Bimonetario USD/VES, Tasa BCV (manual/API con bloqueo diario), Políticas, Becas, Obligaciones en lote, Pronto-Pago fraccionado, Libro Mayor de Saldo a Favor, Reversiones y Egresos.
- [x] **Fase 6.1:** Bitácora de Auditoría (`GET /api/v1/auditoria`, filtros por dominio/entidad y detalle en lenguaje humano).
- [x] **Fase 6.2:** Mi Perfil editable (`PUT /api/v1/auth/perfil` y `PUT /api/v1/auth/clave` con revocación de otras sesiones).
- [x] **Módulo Final:** Backoffice SaaS (`superadmin`, gestión global de academias, admins y auditoría cross-tenant).
- [x] **Módulo de Reportes Estadísticos (`Gestión → Reportes`):** Endpoints `GET /api/v1/reportes/{finanzas,asistencia,deportivo}`, 3 servicios con `DecimalMath`, 3 suites PHPUnit y colección Postman `FichApp_Reportes.postman_collection.json`.

### Frontend Móvil v2 (Expo SDK 58 · Feature-Based + TanStack Query)
- [x] **Módulo 0:** Base de diseño DMR Stack + paleta Azul Estadio (`tokens.js`) y biblioteca de 18 componentes reutilizables (incl. `DatePicker`, `TimePicker` y `Select` buscable con `FlatList`).
- [x] **Módulo 1:** Autenticación (`LoginScreen` Hero Split, autofill nativo, *"Recordar mi usuario"* y guard de sesión).
- [x] **Módulo 2:** Navegación **Hub & Spoke** por rol (`BottomNavBar`) y `DashboardScreen` aislado (Admin con Tasa BCV + KPIs reales / Entrenador).
- [x] **Módulo 3:** Gestión de Personal y Accesos (`ListCrudScreen`, debounce `400ms`, prefijos VE y `ConfirmBottomSheet`).
- [x] **Módulo 4 — Hub Deportivo (Completado):**
  - [x] **4.1:** Hub Deportivo orientado a tareas (*Operación diaria* + *Organización del club*), vista `Planteles` Entrenador y Estructura del Club (Temporadas FVF Apertura/Clausura, Categorías Campo/Sala y Equipos).
  - [x] **4.2:** Atletas (cédula opcional, edad 3–80) y Ficha Médica Satélite (`UPSERT`).
  - [x] **4.3:** Representantes y Vínculos Familiares N:M (unicidad de madre/padre y selector buscable para 100+ atletas).
  - [x] **4.4:** Conformación de Planteles (Base/Refuerzos/Dorsales `10B`, posiciones fijas), Cuerpo Técnico y Ficha de Emergencia para Entrenadores.
- [x] **Fase 4 — Operación en Cancha (Completado):** Asistencia *Offline-First* (SQLite + NetInfo + auto-sync) para Entrenador y seguimiento consolidado en `Gestión` para Administrador.
- [x] **Fase 5 — Motor Financiero y Cobranzas (Completado):** Hub Finanzas, Configuración (Tasas BCV manual/API, Políticas, Becas), Obligaciones (emisión individual/lote y ajustes), Cobros USD/VES (conversor rápido, imputación familiar, saldo a favor y reversiones) y Egresos operativos.
- [x] **Fase 6.1 — Bitácora de Auditoría (Completado):** Historial cronológico inmutable en `Gestión → Bitácora de auditoría` en lenguaje humano para administradores.
- [x] **Fase 6.2 — Mi Perfil y Preferencias (Completado):** Edición de datos propios, cambio de contraseña, selector de tema Claro/Oscuro y firma `FichApp · DMR Stack | Todos los derechos reservados.`.
- [x] **Módulo Final:** Backoffice SaaS (`superadmin`).
- [x] **Módulo de Reportes Estadísticos (`Gestión → Reportes` — Completado):** Pestañas `Finanzas`, `Asistencia` y `Deportivo` con filtros combinables, gráficos nativos con `View` (sin librerías externas) y exportación en **PDF** (`expo-print` + `expo-sharing` con fallback automático `Print.printAsync` en Expo Go Android).

---

<div align="center">

**FichApp** · Desarrollado con rigor técnico por **DMR Stack**

*A Software, Design & Engineering Company*

</div>
