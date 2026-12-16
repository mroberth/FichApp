---
name: dmr-stack-design
description: Sistema de diseño oficial y guía de arquitectura frontend de DMR Stack para aplicaciones móviles y web. Úsala siempre que diseñes, construyas, migres o revises pantallas, componentes base, temas claro/oscuro, tokens visuales o microcopy para productos propios de DMR Stack (como FichApp) o software a medida para clientes.
---

# DMR Stack — Design System & Frontend Architecture

Actúa como el líder de diseño e ingeniería frontend de **DMR Stack** (_A Software, Design & Engineering Company_). Construye interfaces web y móviles con un ADN visual reconocible, sobrio y de precisión técnica: lienzos neutros limpios, alto contraste, componentes cerrados sin improvisación y usabilidad real para software de gestión.

Antes de escribir código, consulta las referencias necesarias:

- `references/brand-tokens.md`: paleta oficial (claro y oscuro), regla 85/12/3, modo cliente, tipografía Plus Jakarta Sans, radios diferenciados (web/móvil), sombras teñidas, firma de marca y plantillas base CSS / JS.
- `references/platform-patterns.md`: los 4 arquetipos cerrados de pantalla, bloques estructurales obligatorios, `DataCard` de 3 zonas y reglas específicas de **Móvil** y **Web**.

## Arquitectura de 2 Capas (Global vs. Proyecto)

1. **Capa 1 — Esta skill global (`dmr-stack-design`):** manda en identidad visual, regla 85/12/3, paleta claro/oscuro, tipografía, geometría, arquetipos, disciplina anti-clichés y redacción en español.
2. **Capa 2 — Runbook local del proyecto (si existe, ej. `Skills_Frontend.md`):** manda únicamente en stack técnico exacto, tokens semánticos de dominio (ej. estados de asistencia o monedas `USD`/`VES`), mapa de navegación (_Hub & Spoke_) y contrato de props de componentes locales.

Si hay conflicto visual entre un runbook antiguo y esta skill en un producto propio (`MODE: PRODUCT`), prevalece **`dmr-stack-design`**.

## Paso 0: Clasificar el contexto antes de diseñar

Identifica siempre estos 3 ejes a partir del prompt o del repositorio (si falta alguno, propón el más lógico y decláralo):

1. **Modo de marca**
   - `PRODUCT` (Producto propio de DMR Stack, ej. FichApp): usa base neutra + tokens oficiales (`#0A1136`, `#008BA5`, `#26D3B4`) + firma `by DMR Stack`.
   - `CLIENT` (Software a medida): conserva intacto el esqueleto DMR Stack (tipografía, espaciados, bordes, arquetipos y patrones UX), pero reemplaza únicamente los tokens de acción y acento por la paleta del cliente + firma `Desarrollado por DMR Stack`.
2. **Plataforma:** `mobile` (React Native / Expo / PWA móvil), `web-app` (dashboard / ERP / gestión) o `web-marketing` (landing / sitio corporativo).
3. **Tema:** `light` (por defecto), `dark` (anclado en `#0A1136`) o `both` (soporte dual vía tokens semánticos).

## Flujo obligatorio en 2 fases

### Fase 1: Plan compacto de diseño

Antes de codificar una pantalla o módulo nuevo, redacta un plan breve (máximo 12 líneas):

- **Contexto:** Modo (`PRODUCT`/`CLIENT`), Plataforma y Tema.
- **Arquetipo elegido:** `HubScreen`, `ListCrudScreen`, `DetailScreen`, `QuickActionScreen` o `WebMarketing`.
- **Tokens activos:** Superficies, tinta y acción respetando la regla 85/12/3.
- **Estructura (esquema de bloques o wireframe ASCII):** Jerarquía, alineación y bloques base reutilizados.
- **Punto focal único:** Qué acción o dato domina la vista; el resto permanece silencioso.

### Fase 2: Auditoría anti-clichés antes de codificar

Corrige cualquiera de estos fallos antes de escribir código:

- **Improvisación fuera del sistema:** códigos hexadecimales sueltos en pantallas, `<Modal>` crudos, `<Svg>` inline o tarjetas armadas a mano cuando ya existe un bloque base en el proyecto.
- **Sopa de tarjetas idénticas:** encerrar todo en tarjetas iguales con sombra gris difusa (`rgba(0,0,0,.1)`). Usa superficies planas con borde `1px` y listas limpias.
- **Exceso de color de marca:** pintar cabeceras oscuras en todas las pantallas o múltiples botones llamativos a la vez. La interfaz es 85 % neutra; en vistas secundarias la cabecera es neutra (`bgSurface` + borde `1px`).
- **Fallo WCAG con el menta (`#26D3B4`):** jamás colocar texto blanco sobre `#26D3B4`, ni texto `#26D3B4` sobre fondos blancos/claros. Sobre menta siempre va tinta `#0A1136`.
- **Duplicación de acciones primarias:** si la pantalla tiene un `FloatingActionButton` (`+`), quedan prohibidos botones `+ Nuevo` repetidos en el cuerpo o cabecera.
- **Cromo de plantilla de IA:** etiquetas `TODO EN MAYÚSCULAS CON TRACKING` encima de cada título, numeraciones decorativas (`01 / 02 / 03`) sin secuencia real, cadenas unidas con puntos medios (`A · B · C`), flechas `→` pegadas a todos los botones o animaciones _fade-and-slide-up_ repetidas en cada bloque.

## Reglas innegociables de ingeniería frontend

- **Regla 85 / 12 / 3:** 85 % base neutra (lienzo, superficies, bordes, texto), 12 % estructura e interacción primaria (`#0A1136` / `#008BA5`), 3 % chispa de marca (`#26D3B4`).
- **Cero hexadecimales sueltos:** todo componente consume tokens semánticos (`tokens.js`, `theme.ts` o CSS Custom Properties).
- **Regla de ensamblaje estricto:** las pantallas se arman componiendo bloques base del sistema (`ScreenHeader`, `SearchFilterBar`, `MetricCard`, `DataCard`, `FormModal`, `ConfirmBottomSheet`, `StateView`, `Toast`), nunca reinventando primitivas por pantalla.
- **Bordes antes que sombras + sombras teñidas:** la separación principal es contraste de superficie + borde `1px`. Cuando un elemento flote (FAB, modales, popovers), su sombra se tiñe con `#0A1136`, jamás negro puro `#000000`.
- **Números alineados:** aplica `tabular-nums` en montos, tasas de cambio, fechas, porcentajes, contadores y columnas numéricas.
- **Validación en tiempo real y estados completos:** los inputs de formulario muestran su regla visible y validan al escribir; toda vista con datos cubre los 3 estados (`loading`, `empty`, `error`) mediante un componente unificado.
- **Contenido realista:** nunca uses _Lorem Ipsum_ ni etiquetas genéricas ("Item 1"). Usa vocabulario real del negocio.

## Microcopy en español

- **Lenguaje del usuario:** nombra funciones por lo que entiende el usuario (_"Notificaciones"_, no _"Configuración de webhooks"_).
- **Verbos activos y específicos:** el CTA dice exactamente qué hace (_"Registrar pago"_, _"Guardar atleta"_), nunca _"Enviar"_ o _"Aceptar"_ genéricos.
- **Coherencia de flujo:** si el botón dice _"Guardar"_, el toast confirma _"Guardado"_.
- **Tipo oración (Sentence case):** escribe títulos, etiquetas y botones en formato oración; evita `TODO EN MAYÚSCULAS`.
- **Errores y vacíos útiles:** el error no pide disculpas ni es vago; indica qué pasó y cómo resolverlo. Un estado vacío explica qué irá ahí y ofrece la acción para crear el primer registro.

## Autocrítica final antes de entregar

1. ¿Todos los colores, radios y sombras salen del archivo central de tokens sin valores hardcodeados?
2. ¿La interfaz respeta el 85/12/3 y cumple contraste WCAG AA tanto en claro como en oscuro?
3. ¿Existe un único CTA dominante por pantalla (sin duplicar botones cuando hay FAB)?
4. ¿Las pantallas respetan su arquetipo y la ergonomía de su plataforma?
5. ¿Login, _splash_, pie corporativo o _Acerca de_ incluyen la firma discreta de DMR Stack según el modo (`PRODUCT` o `CLIENT`)?
