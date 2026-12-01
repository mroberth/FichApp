# ⚽ FichApp — Plataforma de Gestión Deportiva y Contable para Academias

**FichApp** es una plataforma SaaS *mobile-first* diseñada para la administración integral, deportiva y financiera de academias y clubes de fútbol en América Latina (validada con el piloto **Obelisco FC**, Barquisimeto, Venezuela).

Combina una API REST en **PHP 8.5 puro** sobre **PostgreSQL 16+** con una aplicación móvil en **React Native + Expo SDK 58 (JavaScript puro)** pensada para usarse tanto en oficinas administrativas como bajo luz solar directa en cancha.

---

## 🎯 Desafíos que Resuelve

1. **Economía bimonetaria (USD / VES):** Registro de obligaciones y cobros en dólares o bolívares con congelamiento histórico e inmutable de la tasa oficial BCV aplicada en cada transacción.
2. **Conciliación de pagos familiares:** Un único ingreso o transferencia puede distribuirse entre múltiples deudas de hermanos, gestionando excedentes mediante un Libro Mayor (*Ledger*) de saldo a favor sin alterar los reportes de caja real.
3. **Pronto-pago opcional y fraccionado:** Soporte para descuentos acumulativos por abonos parciales realizados antes de la fecha límite configurada por academia.
4. **Operación en cancha *Offline-First*:** Pase de lista de entrenamientos sin conexión a internet mediante SQLite local y sincronización idempotente por UUID hacia PostgreSQL.

---

## 🧩 Alcance Funcional (Requisitos Funcionales)

### 1. Seguridad, Multi-Tenancy y Auditoría (`seguridad`)
- **Autenticación y sesiones con estado (`RF-SEG-01`, `RF-SEG-03`):** Login por `nombre_usuario` y contraseña (`bcrypt`), con emisión de tokens Bearer SHA-256 almacenados en `seguridad.sesion_token` y revocación individual o masiva.
- **Protección contra fuerza bruta (`RF-SEG-02`):** Bloqueo temporal (*lockout*) en `seguridad.rate_limit` tras 5 intentos fallidos en ventanas de 15 minutos, además de limitación global por verbo HTTP.
- **Aislamiento Multi-Tenant estricto (`RF-SEG-04`):** Toda consulta en el esquema `negocio` filtra obligatoriamente por el `id_academia` del usuario autenticado.
- **Bitácora de auditoría inmutable (`RF-SEG-05`):** Trazabilidad polimórfica en `seguridad.registro_auditoria` con metadatos `JSONB` para todas las operaciones críticas.

### 2. Estructura Deportiva, Atletas y Familias (`negocio`)
- **Temporadas y estructura del club (`RF-DEP-01`):** Ciclos deportivos (`apertura`, `clausura`, `anual`) con garantía de temporada única vigente por academia, categorías formativas (`futbol_campo` / `futbol_sala`) con validación de coherencia por año base y planteles.
- **Inscripción de atletas con cédula opcional (`RF-DEP-02`):** Registro de jugadores admitiendo menores sin documento civil (`NULL`), validando edad deportiva (3 a 80 años) y unicidad de cédula tanto frente a otros atletas como frente al personal del club.
- **Ficha médica satélite (`RF-DEP-03`):** Historial clínico opcional en relación `1:0..1` mediante operación `UPSERT` idempotente (grupo sanguíneo, alergias, condición médica, contacto de emergencia y fecha de certificado).
- **Vínculos familiares, planteles y cuerpo técnico (`RF-DEP-04`, `RF-DEP-05`, `RF-DEP-06`):** Relación `N:M` entre atletas y representantes, asignaciones base y refuerzos por temporada con dorsales alfanuméricos (`VARCHAR(5)`) y asignación de entrenadores por rol técnico.

### 3. Operación en Cancha (`negocio`)
- **Sesiones y pase de lista (`RF-ASI-01`, `RF-ASI-02`, `RF-ASI-03`):** Apertura única diaria por equipo y temporada, registro de estados (`asistio`, `no_asistio`, `justificado`) y sincronización en lote desde SQLite móvil mediante `UPSERT`.

### 4. Motor Financiero y Cobranzas (`negocio`)
- **Políticas, becas y cuentas por cobrar (`RF-FIN-01` a `RF-FIN-04`):** Cotizaciones BCV congeladas, tarifas diferenciadas/exoneraciones y saldos calculados dinámicamente desde la vista contable `negocio.v_estado_obligacion` (sin columnas de saldo estático).
- **Cobros, pronto-pago, saldo a favor y egresos (`RF-FIN-05` a `RF-FIN-10`):** Idempotencia por `clave_idempotencia`, imputación a múltiples obligaciones, Libro Mayor `negocio.movimiento_saldo_favor`, prohibición absoluta de `DELETE` contables (reversiones auditadas) y registro de gastos operativos.

---

## 🏗️ Arquitectura y Atributos de Calidad (RNF)

| Capa | Tecnología | Decisiones Clave (`RNF-01` a `RNF-06`) |
| :--- | :--- | :--- |
| **Base de Datos** | PostgreSQL 16+ | Esquemas `seguridad` y `negocio`, nombres en español y singular, claves foráneas con prefijo `id_`, `NUMERIC(12,2)` / `NUMERIC(18,8)` y triggers para `actualizado_en`. |
| **Backend API** | PHP 8.5 Puro (PSR-4 / PSR-12) | Sin frameworks ni ORMs. Pipeline `Router → Middlewares → Controller (funciones) → DTO (readonly) → Service → Repository (PDO)`. Aritmética contable exacta con `bcmath`. |
| **Frontend Móvil** | React Native 0.88 + Expo SDK 58 | JavaScript puro (`.js`), tokens cromáticos 60-30-10 (`tokens.js`), validación reactiva en tiempo real, arquitectura por arquetipos (`HubScreen`, `ListCrudScreen`, `DetailScreen`, `QuickActionScreen`) y persistencia en `expo-secure-store`. |

---

## 📁 Estructura del Repositorio

```text
FichApp_Oficial/
├── databases/
│   └── fichapp_schema.sql          # Esquema relacional completo (PostgreSQL 16+)
├── docs/
│   ├── Requisitos_funcionales.md   # Especificación RF-SEG, RF-DEP, RF-ASI, RF-FIN
│   └── Requisitos_no_funcionales.md# Atributos ISO/IEC 25010 y reglas técnicas
├── backend/                        # API REST en PHP 8.5 puro
│   ├── app/
│   │   ├── Core/                   # Database (PDO), Router, Auth, ContextoTenant, DecimalMath
│   │   ├── Middlewares/            # CORS, RateLimit, Auth, Tenant, Admin
│   │   ├── DTOs/                   # Clases readonly inmutables de validación
│   │   ├── Controllers/            # Despachadores funcionales sin clases
│   │   ├── Services/               # Reglas de negocio, transacciones y auditoría
│   │   ├── Repositories/           # Consultas SQL preparadas PDO
│   │   └── routes/                 # Definición de endpoints /api/v1/...
│   ├── database/seed_admin.php     # Seeder inicial (Obelisco FC + administrador)
│   ├── public/index.php            # Front Controller
│   └── tests/                      # Pruebas unitarias PHPUnit y colecciones Postman
└── frontend/                       # App móvil Expo SDK 58 (JavaScript puro)
    ├── App.js                      # Orquestación de sesión y navegación por pestañas
    └── src/
        ├── theme/tokens.js         # Tokens visuales, tipografía y sombras
        ├── services/               # Cliente HTTP (caché TTL/deduplicación) y servicios API
        ├── hooks/                  # Custom hooks por dominio
        ├── utils/validators.js     # Sanitización y validaciones en tiempo real
        ├── components/             # Bloques estructurales base reutilizables
        └── screens/                # Pantallas ensambladas por arquetipos
```

---

## 📌 Estado Actual del Proyecto

- [x] **Fase 0:** Esquema PostgreSQL (`fichapp_schema.sql`), RF y RNF.
- [x] **Fase 1 y 1.1:** Core Backend, Autenticación Bearer, Rate Limit y Login móvil.
- [x] **Fase 2:** Gestión de Personal / Usuarios (`seguridad.usuario`) Backend + Frontend.
- [x] **Fase 3.0 – 3.2:** Estandarización UI/UX Frontend, Estructura Base del Club (Temporadas, Categorías, Equipos) y Atletas + Ficha Médica Satélite.
- [ ] **En hoja de ruta:** Submódulo 3.3 (Representantes y Vínculos Familiares), Submódulo 3.4 (Asignación de Planteles y Cuerpo Técnico), Fase 4 (Asistencia *Offline-First*) y Fase 5 (Motor Financiero Bimonetario).

---

## ⚙️ Requisitos Previos

- **PostgreSQL 16+**
- **PHP 8.5+** con extensiones `pdo_pgsql`, `pgsql`, `bcmath` y `mbstring`
- **Composer**
- **Node.js (LTS)** y **npm**
- **Expo Go** en dispositivo físico (Android/iOS) o emulador local

---

## 🚀 Instalación y Puesta en Marcha (tras clonar)

### 1. Clonar el repositorio

```bash
git clone <URL_DEL_REPOSITORIO>
cd FichApp_Oficial
```

### 2. Configurar la Base de Datos (PostgreSQL)

Crea la base de datos e importa el esquema inicial:

```bash
psql -U postgres -c "CREATE DATABASE fichapp_db;"
psql -U postgres -d fichapp_db -f databases/fichapp_schema.sql
```

### 3. Configurar e iniciar el Backend (`backend/`)

```bash
cd backend
composer install
cp .env.example .env
```

Edita `backend/.env` con tus credenciales reales de PostgreSQL (`DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`).

Carga la academia piloto y el usuario administrador inicial:

```bash
php database/seed_admin.php
```

> El seeder crea la academia piloto **Obelisco FC** y el usuario de prueba `obelisco_admin` con contraseña `Admin2026*`.

Levanta el servidor de desarrollo escuchando en tu red local (necesario si pruebas desde un teléfono físico con Expo Go):

```bash
php -S 0.0.0.0:8000 -t public
```

Para ejecutar las pruebas unitarias del backend:

```bash
./vendor/bin/phpunit
```

### 4. Configurar e iniciar el Frontend Móvil (`frontend/`)

En otra terminal desde la raíz del proyecto:

```bash
cd frontend
npm install
```

Si ejecutas la app en un **dispositivo Android físico**, verifica la IP local de tu máquina en `frontend/src/services/api.js` (o cámbiala directamente desde el enlace **`[Dev] Servidor`** en la pantalla de Login en modo desarrollo) para apuntar a `http://<TU_IP_LOCAL>:8000`.

Inicia el servidor de Expo:

```bash
npx expo start
```

Escanea el código QR con **Expo Go** (Android/iOS) o presiona `w` para abrir la versión web (`http://localhost:8000` por defecto).
