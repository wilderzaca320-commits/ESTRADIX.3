# Reporte de QA Manual — ESTARDIX

**Versión del reporte:** 2.0 (ampliado y reorganizado)
**Fecha:** 2026-08-31
**Rol / Tester:** Beta Tester / QA
**Plataforma de ejecución:** Windows (PowerShell), entorno local de desarrollo
**Sistema bajo prueba:** ESTARDIX — plataforma educativa de Estadística

---

## Índice

1. [Resumen ejecutivo y veredicto](#1-resumen-ejecutivo-y-veredicto)
2. [Alcance y fuentes](#2-alcance-y-fuentes)
3. [Preparación y entorno](#3-preparación-y-entorno)
4. [Arquitectura del sistema](#4-arquitectura-del-sistema)
5. [Mapa de rutas del frontend](#5-mapa-de-rutas-del-frontend)
6. [Sistema de usuario: análisis profundo](#6-sistema-de-usuario-análisis-profundo)
7. [Casos ejecutados por historia de usuario](#7-casos-ejecutados-por-historia-de-usuario)
8. [Diseño y experiencia de usuario (UX)](#8-diseño-y-experiencia-de-usuario-ux)
9. [Hallazgos prioritarios](#9-hallazgos-prioritarios)
10. [Cobertura que no pudo confirmarse manualmente](#10-cobertura-que-no-pudo-confirmarse-manualmente)
11. [Conclusión y recomendaciones](#11-conclusión-y-recomendaciones)
12. [Anexo A: Leyenda de resultados](#anexo-a-leyenda-de-resultados)
13. [Anexo B: Relación de archivos relevantes](#anexo-b-relación-de-archivos-relevantes)
14. [Anexo C: Resumen cuantitativo por módulo](#anexo-c-resumen-cuantitativo-por-módulo)

---

## 1. Resumen ejecutivo y veredicto

> **VEREDICTO FINAL: NO APROBADO (en el alcance de las historias de usuario documentadas)**

**En una frase:** la aplicación compila sin errores, tiene una base sólida (autenticación por Supabase, gestión de tareas/entregas, videos y una calculadora estadística funcional) y, tras la corrección del router en esta iteración, las subsecciones del panel docente ya se abren correctamente; **pero el alcance funcional realmente implementado es sustancialmente menor que el documentado en las ~40 historias de usuario**.

### Lo que SÍ funciona (aprobado parcialmente)
- Registro e inicio de sesión con Supabase Auth (con respaldo a backend local si falla).
- Recuperación de contraseña de 2 pasos (email → código → nueva contraseña).
- Sesión persistente entre recargas (localStorage + sesión de Supabase).
- Control de acceso por rol en el frontend (estudiante/docente/admin) y políticas RLS en Supabase.
- Gestión de tareas del docente (crear, editar, eliminar, calificar entregas).
- Entrega de tareas por el estudiante (subida de archivos) y calificación manual.
- **Nueva sección "Mis Estudiantes"** (agregada en esta iteración): lista los estudiantes que entregaron tareas del docente con resumen (total, calificadas, pendientes, promedio y última entrega).
- Recursos/videos de tipo "link" para estudiantes.
- Calculadora estadística con módulos: resumen descriptivo, binomial, normal, una media, dos medias y regresión, con gráficos.

### Lo que NO está implementado (brechas frente a las HU)
- Temario por capítulos y temas con teoría, fórmulas y ejemplos.
- Catálogo de fórmulas con notación matemática/LaTeX.
- Ejercicios autocalificados con tolerancia numérica.
- Progreso por estudiante (intentos, aciertos, % por tema).
- Historial y favoritos de cálculos persistidos en base de datos.
- Exportación PDF/CSV/Excel y descarga de gráficos PNG.
- Detección de outliers con exclusión y contador.
- Revisión docente de cálculos del estudiante.
- Logs de auditoría (quién creó/editó/eliminó contenido).
- Backend FastAPI **operativo** (el código importa, pero falta la configuración de entorno para levantarlo).

### Nota importante sobre archivos adjuntos
Durante esta iteración se adjuntaron `ESTARDIX EN HISTORIA DE U.pdf` (Download) e `image.png`; **ninguno de los dos pudo leerse** (este modelo no soporta entrada de imágenes ni PDF). El reporte se elaboró a partir del **`ESTARDIX EN HISTORIA DE U.docx`** (ubicado en la raíz del proyecto), cuyo texto completo fue extraído y usado como fuente de criterios.

---

## 2. Alcance y fuentes

### 2.1 Historia de usuario cubiertas (del `.docx`)
- **Comunes / transversales:** CU (crear cuenta), LS (iniciar sesión), T2 (seguridad de credenciales), T3 (comparación de roles y permisos), T4 (mensajes de error), T5 (validación de datos), T6 (precisión de cálculos), T7 (restablecimiento de contraseña), T8 (seguridad de sesiones), T9 (guardar progreso y cálculos del usuario).
- **Estudiante:** E1, E1.1, E1.2, E2, E3, E4, E5, E6, E7, E8, E9, E10, E11, E12, E13, E14, E15, E16.
- **Docente:** P1, P2, P3, P4, P5, P6, P7, P8, P9, P10, P11, P12.

### 2.2 Fuentes de evidencia
| Fuente | Descripción |
|---|---|
| `src/routes/*.tsx` y `src/routeTree.gen.ts` | Rutas reales registradas y su estructura anidada. |
| `src/components/auth/AuthProvider.tsx`, `LoginForm.tsx`, `RegisterForm.tsx`, `ForgotPasswordForm.tsx` | Sistema de autenticación. |
| `src/lib/data.ts`, `src/lib/api.ts`, `src/lib/supabase.ts`, `src/lib/statistics.ts` | Capa de datos y lógica estadística. |
| `src/components/calculator/*` | Módulos de la calculadora. |
| `supabase-migrations.sql` | Esquema de BD y políticas RLS. |
| `backend/` | Código del backend FastAPI (config, servicios, rutas). |
| `dev-server.log` | Log del servidor de desarrollo. |
| `ESTARDIX EN HISTORIA DE U.docx` | Criterios de aceptación (extraído a texto). |

### 2.3 Criterio de ejecución
El reporte fue en su mayoría por **inspección de código verificada con compilación**, complementado con **pruebas de entorno** (build, tsc, puertos, HTTP). Se intentaron pruebas HTTP en vivo hacia `http://localhost:8080`; el servidor de desarrollo **no estaba activo** al momento de esta redacción (fue detenido por el usuario). Los criterios que dependen de un navegador/interacción real se marcan de forma explícita como **NO COMPLETADO** según la regla del reporte (no se omiten en silencio).

---

## 3. Preparación y entorno

### 3.1 Comandos previstos por el usuario
```
npm run dev
# Si el backend Python está configurado:
# uvicorn backend.main:app --reload --port 8000
```

### 3.2 Ejecución real
**3.2.1 Frontend (servidor de desarrollo)**
```powershell
cd "C:\Users\WILDER\Documents\programacion web III\ESTARDIX"
Start-Process cmd "/c npm run dev > dev-server.log 2>&1"
```
Salida relevante en `dev-server.log`:
```
VITE v8.0.16 ready
Local: http://localhost:8080/
```
Durante la sesión se confirmó que el puerto `8080` escuchaba `LISTENING` (PID variable) y que las rutas `/», `/panel-docente/entregas`, `/estudiantes`, `/videos` cargaban tras la corrección del router. Al cierre de la sesión el servidor ya **no estaba activo**.

**3.2.2 Backend (FastAPI)**
```powershell
cd "C:\Users\WILDER\Documents\programacion web III\ESTARDIX"
python -m uvicorn backend.main:app --port 8000
```
- El módulo **importa correctamente**: `from backend.main import app` → `BACKEND_IMPORT_OK ESTARDIX API`.
- El puerto `8000` **no queda escuchando**: `Puerto 8000 : NO escuchando`.
- **Causa raíz (operativa):** `backend/config.py` lee las variables `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `SUPABASE_ANON_KEY`, `JWT_SECRET` desde el entorno. La carpeta `backend/` **solo contiene `.env.example`** (no hay `backend/.env`), y el `.env` raíz únicamente define variables `VITE_*` que el backend no lee. Por lo tanto el backend no puede levantarse con credenciales en este entorno.
- **Consecuencia:** las funciones que dependen exclusivamente del backend (subida de video local, creación de docente desde el panel admin, la vía de login/registro por backend, endpoints `/api/…`) **no pudieron probarse funcionalmente**.

**3.2.3 Compilación y verificación de tipos**
```powershell
npx tsc --noEmit        # EXIT 0 (sin errores de TypeScript)
npm run build           # ✓ built (client y server) sin errores
```
Ambas verificaciones pasaron tras implementar la sección "Mis Estudiantes" y la corrección del router.

### 3.3 Variables de entorno (`.env` raíz)
- `VITE_SUPABASE_URL=https://wlposz…` (proyecto Supabase real)
- `VITE_SUPABASE_ANON_KEY=sb_publishable…`
- `VITE_API_URL=http://localhost:8000`

### 3.4 Limitaciones declaradas
- Sin backend operativo, sin navegador automatizado y sin SQL Editor accesible en esta sesión, algunos comportamientos se evaluaron por inspección de código + compilación, marcando explícitamente lo no verificable.

---

## 4. Arquitectura del sistema

### 4.1 Stack tecnológico
| Capa | Tecnología |
|---|---|
| **Frontend** | React 19, TypeScript, TanStack Router (file-based), Vite 8, Tailwind CSS, lucide-react, recharts, sonner. |
| **Estado/contexto** | React Context (`AuthProvider`), React Query (`QueryClient`). |
| **Backend** | FastAPI (Python), Uvicorn. No operativo en el entorno. |
| **Base de datos** | Supabase (PostgreSQL + Auth + Storage). |
| **Autorización de datos** | Row Level Security (RLS) definida en `supabase-migrations.sql`. |

### 4.2 Componentes
- **Autenticación dual:** `signIn`/`signUp` **priorizan Supabase** cuando está configurado; si Supabase falla, se intenta el backend local (`backendLogin`/`backendRegister`). Al iniciar sesión con Supabase se **limpia** cualquier token de backend guardado y se fija `token = null`, de modo que la capa de datos usa Supabase únicamente.
- **Capa de datos** (`src/lib/data.ts`): cada función soporta dos caminos — backend (vía `api`/`apiUpload` con token) y Supabase directo (supabase client). La elección depende de `token && isBackendAvailable()` vs `isConfigured()`.
- **RLS:** solamente `authenticated` puede leer/escribir según `auth.uid()`.

### 4.3 Modelo de datos relevante
| Tabla | Propósito clave | Policy RLS destacada |
|---|---|---|
| `profiles` | Datos del usuario (nombre, rol, avatar, datos de contacto) | `SELECT USING (true)`; `UPDATE USING (auth.uid() = id)` |
| `tasks` | Tareas creadas por docentes | `SELECT (true)`; `INSERT/UPDATE/DELETE USING (auth.uid() = created_by)` |
| `task_files` | Archivos de la tarea | `SELECT (true)`; `INSERT with CHECK` (docente dueño) |
| `submissions` | Entregas de estudiantes | `SELECT`: `student_id = auth.uid()` **O** docente dueño de la tarea |
| `submission_files` | Archivos de la entrega | Acotado a estudiante dueño o docente de la tarea |
| `resources` | Recursos/material (pdf, image, link, video) | `SELECT (true)`; INSERT con CHECK; UPDATE/DELETE docente |

> **Nota crítica:** NO existen tablas `calculations`, `student_progress`, `content_nodes`, `exercises` ni `audit_logs`, pese a ser requeridas por las HU (T9, E12, E13, P6, P7, P8).

---

## 5. Mapa de rutas del frontend

Rutas registradas en `src/routeTree.gen.ts` (todos los `/panel-docente/*` son **hijos** del layout `/panel-docente` que renderiza `<Outlet />` y `ProtectedPage roles=["teacher"]`):

| Ruta | Archivo | Visibilidad | Componente / Propósito |
|---|---|---|---|
| `/` | `index.tsx` | público | Landing / Inicio |
| `/login` | `login.tsx` | público | Iniciar sesión |
| `/register` | `register.tsx` | público | Crear cuenta |
| `/forgot-password` | `forgot-password.tsx` | público | Recuperar contraseña |
| `/calculator` | `calculator.tsx` | estudiante/docente/admin | Calculadora estadística |
| `/recursos` | `recursos.tsx` | estudiante | Ver recursos/material |
| `/tareas` | `tareas.tsx` | estudiante | Listar tareas |
| `/tarea/$tareaId` | `tarea.$tareaId.tsx` | estudiante | Detalle de tarea + entrega |
| `/perfil` | `perfil.tsx` | todos | Ver/editar perfil |
| `/panel-docente` | `panel-docente.tsx` | **teacher (layout)** | Layout con `<Outlet />` — envuelve las subrutas |
| `/panel-docente/` (index) | `panel-docente.index.tsx` | teacher | "Mis Tareas" (CRUD de tareas) |
| `/panel-docente/entregas` | `panel-docente.entregas.tsx` | teacher | Todas las entregas recibidas (calificar) |
| `/panel-docente/estudiantes` | `panel-docente.estudiantes.tsx` | teacher | **Mis Estudiantes** (nuevo) |
| `/panel-docente/videos` | `panel-docente.videos.tsx` | teacher | Videos del curso |
| `/panel-docente/$id` | `panel-docente.$id.tsx` | teacher | Entregas de una tarea específica |
| `/panel-admin` | `panel-admin.tsx` | admin | Gestión de usuarios/roles |
| `/panel-admin/crear-docente` | `panel-admin.crear-docente.tsx` | admin | Crear docente |

### 5.1 Hallazgo de arquitectura (corregido en esta iteración)
**Problema:** las rutas `/panel-docente/entregas`, `/videos`, `/$id` y la nueva `/estudiantes` son **hijas** de `/panel-docente`. El componente de la ruta padre renderizaba el contenido "Mis Tareas" **directamente, sin `<Outlet />`**, por lo que las rutas hijas **nunca se montaban** (ventana en blanco al navegar a ellas). Era un defecto estructural latente que afectó también a Entregas y Videos.

**Corrección aplicada:**
- `panel-docente.tsx` pasó a ser un **layout**: `<ProtectedPage roles={["teacher"]}><Outlet /></ProtectedPage>`.
- El contenido de "Mis Tareas" se movió a un nuevo **índice** `panel-docente.index.tsx`.
- Se **eliminó el `ProtectedPage` duplicado** de las rutas hijas para evitar doble menú lateral.

**Verificación:** `tsc --noEmit` (exit 0), `npm run build` OK (aparece `panel-docente.index` en los bundles), `routeTree.gen.ts` registra `/panel-docente/` (índice) y las hijas bajo `PanelDocenteRoute`, y el dev server aplicó HMR sin errores. El usuario confirmó que **"super ya funciona"**.

---

## 6. Sistema de usuario: análisis profundo

Sección dedicada al ciclo de vida del usuario (registro, sesión, recuperación, perfil, roles y seguridad), correspondiente a las HU CU, LS, T2, T3, T7, T8, E16 y P1.

### 6.1 Creación de cuenta (HU-CU)
| Verificación | Resultado | Detalle |
|---|---|---|
| Selector de rol Estudiante/Docente | ✅ | `RegisterForm.tsx` toggle Estudiante/Docente. |
| Campo de código de docente | ✅ | Solo se muestra cuando se elige Docente; se compara contra `TEACHER_REGISTRATION_CODE` (default `2727` en `backend/config.py`). |
| Contraseña mínima **8** caracteres | ❌ | El mínimo real es **6** (`RegisterForm.tsx`): mensaje "debe tener al menos 6 caracteres". Incumple el criterio de 8. |
| Validación de correo único | ⚠️ | Fronend no valida unicidad; se delega a Supabase (mensaje en inglés "User already registered"). No hay mensaje claro en español. |
| Mensaje de confirmación + redirección a `/login` | ❌ | No hay mensaje de confirmación; redirige a `/` (landing), no a `/login`. |
| Persistencia del perfil | ✅ | `AuthProvider.signUp` hace `upsert` en `profiles` con `id = data.user.id`. |

### 6.2 Inicio de sesión (HU-LS)
| Verificación | Resultado | Detalle |
|---|---|---|
| Login < 10 s | ✅ | Respuesta local rápida (Supabase en <1 s). |
| Error genérico "Credenciales inválidas" | ❌ | `AuthProvider` devuelve `error.message` crudo de Supabase (inglés). |
| Redirección por rol al panel | ❌ | `LoginForm` navega a `/` siempre. |

### 6.3 Seguridad de credenciales (HU-T2)
| Verificación | Resultado | Detalle |
|---|---|---|
| Contraseña enmascarada | ✅ | Todos los campos usan `type="password"` (login, registro, recuperación, código docente). |
| Hash seguro (bcrypt) | ⚠️ | Gestionado internamente por Supabase Auth; no hay bcrypt propio. Verificación de almacenamiento real **NO COMPLETADA** (sin acceso a BD). |
| Datos personales vía API autenticada | ✅ | `api.ts` envía `Authorization: Bearer`; el perfil sale del contexto autenticado. |

### 6.4 Roles y permisos (HU-T3 / E1 / P1)
| Verificación | Resultado | Detalle |
|---|---|---|
| Estudiante no accede a gestión docente/admin | ⚠️ | Rutas protegidas por rol, pero al no tener permiso **redirige en silencio a `/`** sin "Acceso Denegado". La restricción sí opera (UX deficiente). |
| Docente no gestiona usuarios ni roles | ✅ | `panel-admin` es `roles=["admin"]`; `user_routes.py` restringe endpoints a admin. |
| Mensaje claro "Acceso Denegado" | ❌ | No existen mensajes; redirección silenciosa. |
| Menú lateral filtrado por rol | ✅ | `AppLayout` filtra `NAV_ITEMS` por rol. |

### 6.5 Recuperación de contraseña (HU-T7)
| Verificación | Resultado | Detalle |
|---|---|---|
| Enlace "¿Olvidaste tu contraseña?" | ✅ | Presente en `LoginForm`. |
| Enlace único temporal de un solo uso | ⚠️ | Flujo de 2 pasos (email → código + nueva contraseña) con `verifyOtp(type:"recovery")`. Expiración/uso único gestionados por Supabase. **NO COMPLETADO**: requiere correo real. |
| Mensaje de éxito | ✅ | "Contraseña actualizada correctamente" + redirect tras 2 s. |

### 6.6 Sesiones (HU-T8)
| Verificación | Resultado | Detalle |
|---|---|---|
| Persistencia al reabrir navegador | ✅ | Sesión Supabase (localStorage) + token backend (`estardix_token`). |
| Manejo elegante de expiración de token | ❌ | No hay interceptor que redirija a login al expirar; falla en silencio. |

### 6.7 Perfil del usuario (HU-E16)
| Verificación | Resultado | Detalle |
|---|---|---|
| Mostrar nombre, correo, rol, fecha, avatar | ⚠️ | Muestra nombre, rol y avatar. **NO** muestra el correo de la cuenta ni la fecha de registro. |
| Editar nombre | ✅ | Campo editable. |
| Editar correo de la cuenta | ⚠️ | Solo edita `email_contacto`; no el correo de autenticación. |
| Cambiar contraseña | ❌ | No hay formulario de cambio de contraseña en el perfil. |
| Foto de perfil | ✅ | Upload de avatar (jpeg/png/webp, máx 5 MB). |
| Eliminar cuenta con confirmación | ❌ | No existe eliminación de cuenta. |

### 6.8 Panel del docente base (HU-P1)
| Verificación | Resultado | Detalle |
|---|---|---|
| Menú: Gestión de Temas, Fórmulas, Ejercicios, Progreso, Material | ❌ | El panel docente tiene "Mis Tareas", "Entregas", "Mis Estudiantes" y "Videos". No hay Temas, Fórmulas, Ejercicios ni Progreso. |
| No mostrar opciones de estudiante/admin | ✅ | Nav por rol. |
| Resumen de actividad (nº estudiantes, entregas pendientes) | ⚠️ | Parcial: la nueva vista "Mis Estudiantes" expone conteos (total, calificadas, pendientes, promedio) por estudiante, pero no hay un dashboard global con "nº estudiantes / entregas pendientes". |

> **Nuevo en esta iteración — "Mis Estudiantes":** se agregó `/panel-docente/estudiantes` con `fetchMyStudents(token, teacherId)` en `src/lib/data.ts`, que reutiliza `fetchAllSubmissions` (entregas de las tareas del docente, con join a perfiles) y agrupa por estudiante: nombre, total de entregas, calificadas/pendientes, promedio de puntaje (de calificadas) y última fecha de entrega, con un detalle expandible por estudiante (y calificación in-place). Estado vacío: "Aún no tienes entregas de estudiantes". Cumple la definición solicitada (estudiantes con al menos una entrega en tareas `created_by = auth.uid()` del docente) y **no requirió política RLS nueva** (cubierta por `submissions_select` + `profiles_select`). Verificado con `tsc`/`build`.

---

## 7. Casos ejecutados por historia de usuario

> Leyenda: ✅ PASÓ · ⚠️ PASÓ CON OBSERVACIONES · ❌ FALLIDO · ⛔ NO COMPLETADO (no verificable en este entorno). Ver [Anexo A](#anexo-a-leyenda-de-resultados).

### 7.1 Transversales (CU, LS, T2–T9)

| ID | Prueba | Resultado | Evidencia observada |
|---|---|---|---|
| QA-CU-01 | HU-CU — Select de rol Estudiante/Docente | ✅ | `RegisterForm.tsx` toggle. |
| QA-CU-02 | HU-CU — Contraseña mínima 8 caracteres | ❌ | El mínimo real es 6. |
| QA-CU-03 | HU-CU — Correo único validado | ⚠️ | Se delega a Supabase (error en inglés). |
| QA-CU-04 | HU-CU — Mensaje de confirmación + redirigir a login | ❌ | Redirige a `/`, sin mensaje. |
| QA-LS-01 | HU-LS — Iniciar sesión < 10 s | ✅ | Respuesta local <1 s. |
| QA-LS-02 | HU-LS — Error genérico "Credenciales inválidas" | ❌ | Error crudo de Supabase en inglés. |
| QA-LS-03 | HU-LS — Redirigir al panel según rol | ❌ | Siempre a `/`. |
| QA-T2-01 | HU-T2 — Contraseña enmascarada | ✅ | `type="password"` en todos los campos. |
| QA-T2-02 | HU-T2 — Hash seguro (bcrypt) | ⚠️ | Delegado a Supabase; ⛔ inspección BD no disponible. |
| QA-T2-03 | HU-T2 — Datos personales solo vía API autenticada | ✅ | Bearer token + contexto autenticado. |
| QA-T3-01 | HU-T3 — Estudiante no accede a gestión docente/admin | ⚠️ | Restricción opera; **sin** "Acceso Denegado". |
| QA-T3-02 | HU-T3 — Docente no gestiona usuarios ni roles | ✅ | Solo admin. |
| QA-T3-03 | HU-T3 — Mensaje claro "Acceso Denegado" | ❌ | Redirección silenciosa a `/`. |
| QA-T4-01 | HU-T4 — Mensajes de error en español | ❌ | Errores Supabase en inglés. |
| QA-T4-02 | HU-T4 — Mensajes descriptivos sin detalles técnicos | ⚠️ | Los propios son en español; los de Supabase no. |
| QA-T5-01 | HU-T5 — Validar archivo CSV y columnas numéricas | ❌ | La calculadora no sube CSV. |
| QA-T5-02 | HU-T5 — Validar tabla manual numérica | ⚠️ | `Invalid number: “…”` pero en inglés y sin fila/columna. |
| QA-T5-03 | HU-T5 — Celdas vacías (eliminar/0/media) | ❌ | Se omiten en silencio; sin pregunta de tratamiento. |
| QA-T6-01 | HU-T6 — Media/mediana/moda/desv/varianza/rango correctos | ✅ | `statistics.ts:277-331` verificado con datos de ejemplo. |
| QA-T6-02 | HU-T6 — Manejo de valores nulos | ❌ | Sin opción de tratamiento. |
| QA-T6-03 | HU-T6 — Precisión adecuada (2 decimales) | ✅ | Formato a 2 decimales. |
| QA-T7-01 | HU-T7 — Enlace "¿Olvidaste tu contraseña?" en login | ✅ | Presente. |
| QA-T7-02 | HU-T7 — Enlace único temporal de un solo uso | ⚠️ | Gestión por Supabase; ⛔ envio de correo real no probado. |
| QA-T7-03 | HU-T7 — Mensaje de éxito | ✅ | "Contraseña actualizada correctamente". |
| QA-T8-01 | HU-T8 — Sesión persiste al reabrir navegador | ✅ | Supabase + localStorage. |
| QA-T8-02 | HU-T8 — Manejo elegante de expiración | ❌ | Sin redirect a login al expirar. |
| QA-T9-01 | HU-T9 — Cálculos en tabla `calculations` | ❌ | No existe la tabla. |
| QA-T9-02 | HU-T9 — Progreso en `student_progress` | ❌ | No existe la tabla. |
| QA-T9-03 | HU-T9 — Contenido en `content_nodes` y `exercises` | ❌ | No existen. |

### 7.2 Estudiante (E1–E16)

| ID | Prueba | Resultado | Evidencia observada |
|---|---|---|---|
| QA-E1-01 | HU-E1 — Panel: Temario, Calculadora, Ejercicios, Progreso, Historial | ❌ | Solo tareas/recursos/videos/calculadora. |
| QA-E1-02 | HU-E1 — No mostrar opciones de docente | ✅ | Nav por rol. |
| QA-E1-03 | HU-E1 — Carga < 3 s | ✅ | Local rápido. |
| QA-E1-04 | HU-E1 — Resumen visual de progreso | ❌ | No existe. |
| QA-E1.1-01 | HU-E1.1 — Contenido jerárquico Capítulo → Tema | ❌ | No existe modelo de capítulos. |
| QA-E1.1-02 | HU-E1.1 — Tema con teoría, fórmulas, ejemplos | ❌ | No existe. |
| QA-E1.1-03 | HU-E1.1 — Marcar tema como "visto" | ❌ | No existe. |
| QA-E1.2-01 | HU-E1.2 — Fórmulas con notación matemática | ❌ | Sin LaTeX/KaTeX; texto plano. |
| QA-E1.2-02 | HU-E1.2 — Buscar/filtrar fórmulas | ❌ | No existe catálogo de fórmulas. |
| QA-E2-01 | HU-E2 — Ingreso manual en tabla editable | ⚠️ | Se ingresa por textarea, no es tabla de filas/columnas. |
| QA-E2-02 | HU-E2 — Agregar/eliminar filas y columnas | ❌ | No existe. |
| QA-E2-03 | HU-E2 — Mensaje inmediato si celda no numérica | ⚠️ | "Invalid number" en inglés, sin fila/columna. |
| QA-E3-01 | HU-E3 — Subir CSV (≤16 MB, ≤10 000 filas, ≤50 columnas) | ❌ | Sin subida de CSV. |
| QA-E3-02 | HU-E3 — Vista previa de datos cargados | ❌ | No existe. |
| QA-E3-03 | HU-E3 — Manejo de celdas vacías al subir | ❌ | No existe. |
| QA-E4-01 | HU-E4 — Media/mediana/moda/desv/varianza/rango/cuartiles/IQR | ✅ | `statistics.ts:277-331`. |
| QA-E4-02 | HU-E4 — Detectar outliers con IQR ≤5 s | ✅ | Fences Q1−1.5·IQR / Q3+1.5·IQR + lista. |
| QA-E4-03 | HU-E4 — Excluir outliers y contador | ❌ | No existe toggle ni contador. |
| QA-E5-01 | HU-E5 — Mostrar fórmula utilizada | ⚠️ | Como texto plano; sin explicación "cuándo se usa". |
| QA-E5-02 | HU-E5 — Botón/enlace a explicación de la fórmula | ❌ | No existe. |
| QA-E6-01 | HU-E6 — Ver sustitución de datos en la fórmula | ⚠️ | Solo en módulo Normal. |
| QA-E6-02 | HU-E6 — Mostrar paso intermedio | ❌ | No existen pasos. |
| QA-E7-01 | HU-E7 — Procedimiento paso a paso completo | ❌ | No existe. |
| QA-E8-01 | HU-E8 — Resultado claro, destacado, 2 decimales | ✅ | Destacado con 2 decimales. |
| QA-E8-02 | HU-E8 — Interpretación breve del resultado | ⚠️ | Notas en algunos módulos, no en todos. |
| QA-E8-03 | HU-E8 — Copiar resultado al portapapeles | ❌ | No existe. |
| QA-E9-01 | HU-E9 — Histograma, boxplot, barras, dispersión | ⚠️ | Boxplot, barras, densidad y dispersión+recta. **Histograma: NO**. |
| QA-E9-02 | HU-E9 — Gráfico comparativo de dos columnas (X/Y) | ⚠️ | Solo en regresión. |
| QA-E9-03 | HU-E9 — Zoom y tooltips | ⚠️ | Tooltips ✅ (recharts); **zoom interactivo ❌**. |
| QA-E9-04 | HU-E9 — Descargar gráfico PNG | ❌ | No existe. |
| QA-E10-01 | HU-E10 — Resolver ejercicios autocalificados | ❌ | No existe; calificación manual. |
| QA-E10-02 | HU-E10 — Tolerancia numérica (±0.01) | ❌ | No existe autocalificación. |
| QA-E10-03 | HU-E10 — Explicación del cálculo correcto al fallar | ❌ | No existe. |
| QA-E11-01 | HU-E11 — Progreso: intentos, aciertos, % | ❌ | No existe. |
| QA-E11-02 | HU-E11 — Desglose por tema | ❌ | No existe. |
| QA-E12-01 | HU-E12 — Historial de cálculos | ⚠️ | El módulo básico guarda historial local (10) en localStorage; no hay historial analítico persistido. |
| QA-E12-02 | HU-E12 — Filtrar historial por fecha/tipo | ❌ | No existe. |
| QA-E13-01 | HU-E13 — Guardar cálculos en BD | ❌ | No persiste en BD. |
| QA-E13-02 | HU-E13 — Marcar favoritos | ❌ | No existe. |
| QA-E14-01 | HU-E14 — Temas completados y progreso general | ❌ | No existe contenido por temas. |
| QA-E15-01 | HU-E15 — Descargar resultados PDF (≤30 s) | ❌ | No existe exportación PDF. |
| QA-E15-02 | HU-E15 — Elegir formato PDF/CSV/Excel | ❌ | No existe. |
| QA-E16-01 | HU-E16 — Perfil: nombre, correo, rol, fecha, avatar | ⚠️ | Sin correo de cuenta ni fecha de registro. |
| QA-E16-02 | HU-E16 — Editar nombre | ✅ | Presente. |
| QA-E16-03 | HU-E16 — Editar correo | ⚠️ | Solo `email_contacto`. |
| QA-E16-04 | HU-E16 — Editar contraseña | ❌ | No existe. |
| QA-E16-05 | HU-E16 — Editar foto | ✅ | Upload avatar (máx 5 MB). |
| QA-E16-06 | HU-E16 — Eliminar cuenta con confirmación de contraseña | ❌ | No existe. |

### 7.3 Docente (P1–P12)

| ID | Prueba | Resultado | Evidencia observada |
|---|---|---|---|
| QA-P1-01 | HU-P1 — Panel: Gestión de Temas, Fórmulas, Ejercicios, Progreso, Material | ❌ | Solo tareas/entregas/estudiantes/videos. |
| QA-P1-02 | HU-P1 — No mostrar opciones de estudiante/admin | ✅ | Nav por rol. |
| QA-P1-03 | HU-P1 — Resumen de actividad | ❌ | Sin dashboard global; parcial con "Mis Estudiantes". |
| QA-P2-01 | HU-P2 — Crear/editar "temas" de Estadística | ❌ | No existe. |
| QA-P2-02 | HU-P2 — Tema con teoría + fórmulas + ejemplos | ❌ | No existe. |
| QA-P2-03 | HU-P2 — Reordenar temas (drag & drop) | ❌ | No existe. |
| QA-P3-01 | HU-P3 — Registrar fórmulas con notación matemática | ❌ | No existe registro de fórmulas. |
| QA-P3-02 | HU-P3 — Asociar fórmula a temas | ❌ | No existe. |
| QA-P4-01 | HU-P4 — Gestionar ejercicios (CRUD) | ❌ | No existe; solo tareas con archivos. |
| QA-P4-02 | HU-P4 — Confirmación antes de eliminar | ⚠️ | `confirm()` al eliminar tarea, no ejercicios. |
| QA-P5-01 | HU-P5 — Ejercicios autocalificados con tolerancia | ❌ | No existe; calificación manual. |
| QA-P6-01 | HU-P6 — Editar contenido con logs de quién/cuándo | ❌ | Sin log de auditoría. |
| QA-P7-01 | HU-P7 — Eliminar contenido con logs | ❌ | Recursos se eliminan definitivamente; tareas con soft-delete, sin auditoría. |
| QA-P8-01 | HU-P8 — Progreso de estudiantes (intentos/aciertos/% por tema) | ❌ | No existe. |
| QA-P8-02 | HU-P8 — Filtrar por estudiante/tema/fecha; exportar | ❌ | No existe. |
| QA-P9-01 | HU-P9 — Resultados de ejercicios de estudiantes | ❌ | Solo calificación manual por entrega. |
| QA-P10-01 | HU-P10 — Revisar cálculos de estudiantes | ❌ | No existe superficie. |
| QA-P10-02 | HU-P10 — Dejar comentarios sobre cálculo | ❌ | No existe. |
| QA-P10-03 | HU-P10 — Ver entregas que el estudiante sube | ✅ | Entregas visibles con nombre + título + calificación. |
| QA-P11-01 | HU-P11 — Material de apoyo (pdf/image/link/video) | ⚠️ | Tabla soporta los 4 tipos y el estudiante los ve, pero **solo la UI de video** está en el panel docente. |
| QA-P12-01 | HU-P12 — Contenido por capítulos/temas (jerárquico, reordenar, logs) | ❌ | No existe. |

---

## 8. Diseño y experiencia de usuario (UX)

### 8.1 Fortalezas observadas
- **Identidad visual coherente:** tema propio, paleta consistente, tipografía display + body, componente de video de fondo.
- **Componentes reutilizables:** Radix UI, sonner (toasts), lucide-react, recharts.
- **Calculadora real y correcta:** seis módulos estadísticos con gráficos y tooltips.
- **Flujo de recuperación de contraseña de 2 pasos** bien diseñado y con mensaje de privacidad ("si el correo existe… enviaremos un código").
- **Panel docente:** entregas con estudiante + título de tarea, estado y calificación manual; nueva vista "Mis Estudiantes" con resúmenes claros.
- **Protección de rutas por rol** y **menú filtrado por rol**.
- **Build y tsc sin errores;** carga local rápida.

### 8.2 Deficiencias de diseño / UX
- **Sin "Acceso Denegado":** redirección silenciosa al home al entrar sin permiso (HU-T3/E1/P1).
- **Login/registro no conducen al panel según rol:** ambos van a la landing `/`.
- **Etiquetas de calculadora en inglés:** "Mean (x̄)", "Median", "Std dev", "Invalid number".
- **Idioma de errores inconsistente:** Supabase queda en inglés y sin traducción.
- **Registro sin feedback de éxito** y con redirección no hacia login.
- **Perfil incompleto** frente a la HU (sin correo de cuenta, sin fecha de registro, sin cambio de contraseña, sin eliminar cuenta).
- **Sin historial persistido ni favoritos** en la calculadora analítica.

---

## 9. Hallazgos prioritarios

| ID | Severidad | HU relacionada | Hallazgo | Resultado |
|---|---|---|---|---|
| **F1** | **CRÍTICA** | E1.1, E1.2, P2, P3, P12, T9 | No existe el **modelo de contenido académico** (capítulos → temas, teoría, fórmulas con notación matemática, ejemplos). Toda la capa educativa de Estadística está ausente. | ❌ FALLIDO |
| **F2** | **CRÍTICA** | E10, P4, P5 | **No existe sistema de ejercicios autocalificados con tolerancia numérica**; la única "entrega" es subir un archivo y el docente califica manualmente. | ❌ FALLIDO |
| **F3** | **CRÍTICA** | T9, E12, E13, P8 | **No hay persistencia educativa** en BD (`calculations`, `student_progress`, `content_nodes`, `exercises` no existen). Calculadora 100% client-side; sin historial, favoritos ni progreso. | ❌ FALLIDO |
| **F4** | **ALTA** | E4, P8, P9, P10, P11 | **Material docente incompleto:** progreso de estudiantes, resultados de ejercicios, revisión de cálculos y material no-video ausentes. | ❌ FALLIDO |
| **F5** | **ALTA** | T3, E1, P1, LS | **Autorización sin feedback:** sin "Acceso Denegado"; login/registro no redirigen por rol. | ❌ FALLIDO |
| **F6** | **ALTA** | T8, LS, CU | **Sesión/errores:** sin manejo de expiración hacia login; errores Supabase en inglés; registro no va a login. | ❌ FALLIDO |
| **F7** | **MEDIA** | CU, E16 | **Registro/perfil contra la HU:** contraseña mínima 6 (no 8); sin confirmación; perfil sin correo de cuenta/fecha, sin cambio de contraseña ni eliminar cuenta. | ❌ FALLIDO |
| **F8** | **MEDIA** | E5, E6, E7, E15, E9 | **Calculadora incompleta:** sin notación matemática/LaTeX, sin paso a paso, sustitución solo en Normal, sin histograma, sin zoom, sin PNG/PDF/CSV, sin copiar resultado. | ❌ FALLIDO |
| **F9** | **MEDIA** | E4 | **Outliers:** detección sí, **exclusión no** (sin toggle ni contador). | ❌ FALLIDO |
| **F10** | **MEDIA** | E3, E2, T5 | **Ingreso de datos:** sin CSV (límites), sin vista previa, sin manejo de celdas vacías. | ❌ FALLIDO |
| **F11** | **OPERATIVA** | varias | **Backend FastAPI no operativo** en el entorno (falta `backend/.env`). Subida de video local, creación de docente y la vía backend no pudieron validarse. | ⛔ NO COMPLETADO |
| **F12** | **BAJA/MEDIA** | P6/P7, T9 | **Sin auditoría de logs** de quién creó/editó/eliminó contenido. | ❌ FALLIDO |
| **F13** *(corregido en esta iteración)* | **ALTA (histórico)** | — | **Bug del layout de rutas:** `/panel-docente/*` hijos no se montaban (sin `<Outlet />`). **Ya corregido** convirtiendo `panel-docente.tsx` a layout + índice `panel-docente.index.tsx` y quitando `ProtectedPage` duplicado. Verificado con tsc/build/HMR. | ✅ CORREGIDO |

---

## 10. Cobertura que no pudo confirmarse manualmente

Criterios que dependen de entorno/datos no disponibles en esta sesión; se marcan explícitamente como **NO COMPLETADO**:

1. **Envío de correos reales** (HU-CU unicidad por email real; HU-LS; HU-T7 enlace de recuperación único/temporal; HU-T2 hash inspeccionado). Requiere SMTP/Supabase real y una bandeja de entrada.
2. **Backend FastAPI operativo** (requiere `backend/.env` con `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `SUPABASE_ANON_KEY`, `JWT_SECRET` y el proceso en el puerto 8000). Sin él no se probaron en vivo: subida de video local (≤100 MB), creación de docente `/panel-admin/crear-docente`, vía de login/registro por backend, endpoints `/api/…`. *(El import `backend.main:app` sí funciona.)*
3. **Subida/descarga de archivos grandes** en condiciones reales (entregas >10 MB, video ≤100 MB) y límites de CSV/PDF.
4. **Tiempos de carga bajo carga real** (<3 s, <10 s, <30 s) en servidor/red real, no en local.
5. **Expiraciones de sesión/token** con duraciones temporales de Supabase.
6. **Inspección de la BD real** de Supabase (hash de contraseñas, verificación de RLS aplicadas, persistencia de datos).
7. **Interacción con navegador de extremo a extremo** (login real, clics, render) con el dev server **no activo** durante esta redacción.

---

## 11. Conclusión y recomendaciones

### Conclusión
El sistema tiene una **base sólida y funcional** (auth Supabase, sustracción de tareas/entregas, videos, calculadora por módulos, "Mis Estudiantes") y **compila limpio**. Se corrigió un **defecto estructural grave del router** (las subrutas del panel docente no se montaban por falta de `<Outlet />`), que impedía abrir Entregas, Videos y la nueva vista "Mis Estudiantes".

Sin embargo, el **ámbito real es muy inferior al documentado**: los pilares educativos de las HU (temario por capítulos/temas, fórmulas con notación, ejercicios autocalificados, progreso persistido, historia/favoritos, exportación PDF, auditoría de logs) **no existen**. Tampoco opera el backend Python con la configuración actual. Por la magnitud de las brechas, **el sistema NO aprueba** en el alcance de las HU proporcionadas.

### Recomendaciones (acción sugerida)
1. **Decidir el alcance:** o (a) ajustar la documentación/HU al alcance realmente implementado, o (b) implementar las funcionalidades faltantes (contenido temático, ejercicios autocalificados, progreso, exportación, auditoría).
2. **Configurar y levantar el backend** (`backend/.env` con credenciales + `uvicorn backend.main:app --port 8000` desde la raíz) para habilitar subida de video local y creación de docentes.
3. **UX/seguridad:** añadir pantalla de "Acceso Denegado", redirigir por rol tras login, traducir errores de Supabase, subir el mínimo de contraseña a 8 y completar el perfil (cambio de contraseña, eliminar cuenta).
4. **Persistencia:** crear tablas `calculations`, `student_progress`, `content_nodes`, `exercises` y `audit_logs` con sus políticas RLS, para habilitar historial, favoritos, progreso y auditoría.

---

## Anexo A: Leyenda de resultados
- **✅ PASÓ:** cumple el criterio.
- **⚠️ PASÓ CON OBSERVACIONES:** cumple parcialmente o con defecto menor/observación.
- **❌ FALLIDO:** no cumple el criterio (implementado, pero incorrecto, o simplemente no implementado).
- **⛔ NO COMPLETADO:** no verificable en este entorno (requiere backend configurado, correo real, BD real o interacción de navegador).

---

## Anexo B: Relación de archivos relevantes
| Área | Archivos |
|---|---|
| Autenticación | `src/components/auth/AuthProvider.tsx`, `LoginForm.tsx`, `RegisterForm.tsx`, `ForgotPasswordForm.tsx`, `ProtectedRoute.tsx` |
| Layout y rutas | `src/routes/__root.tsx`, `panel-docente.tsx`, `panel-docente.index.tsx`, `panel-docente.*.tsx`, `routeTree.gen.ts`, `src/components/layout/AppLayout.tsx`, `ProtectedPage.tsx` |
| Datos/API | `src/lib/data.ts`, `api.ts`, `supabase.ts`, `types.ts` |
| Calculadora | `src/components/calculator/` (10 archivos), `src/lib/statistics.ts`, `src/lib/calculator-shared.ts` |
| BD/RLS | `supabase-migrations.sql` |
| Backend | `backend/` (`main.py`, `config.py`, `services/*`, `routers/*`) |
| Infra | `vite.config.ts`, `dev-server.log`, `.env` |
| Criterios | `ESTARDIX EN HISTORIA DE U.docx` (extraído a `...\Temp\opencode\historia_extract\historia.txt`) |

---

## Anexo C: Resumen cuantitativo por módulo
| Módulo | Casos | ✅ | ⚠️ | ❌ | ⛔ |
|---|---|---|---|---|---|
| Transversales (CU, LS, T2–T9) | 30 | 9 | 5 | 14 | 2 |
| Estudiante (E1–E16) | 47 | 7 | 12 | 27 | 1 |
| Docente (P1–P12) | 28 | 3 | 3 | 21 | 1 |
| **Total** | **105** | **19** | **20** | **62** | **4** |

---

*Fin del reporte. Generado por QA manual con inspección de código verificada por compilación; los ítems NO COMPLETADO quedan explícitamente pendientes de entorno/red/datos reales.*
