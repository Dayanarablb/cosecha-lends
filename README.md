# CosechaLens

Aplicacion web para registrar lotes de platano, subir fotografias, estimar unidades visibles, revisar el resultado y compartir una ficha mediante QR.

> La aplicacion muestra **unidades visibles estimadas**. El modelo COCO reconoce la categoria generica banana; no identifica la variedad ni diagnostica defectos o enfermedades.

## Tecnologias

- Frontend: React + Vite + Tailwind (`frontend/`)
- Backend: Python + FastAPI + SQLAlchemy (`backend/`)
- Vision: Ultralytics YOLO COCO, clase banana, mediante `Detector`
- Base de datos: SQLite para el MVP

## Roles y permisos

- **Productor:** crea y administra sus lotes, sube fotos, revisa/corrige resultados y comparte lotes revisados.
- **Tecnico:** consulta lotes y revisa/corrige resultados sin modificar el original de IA.
- **Comprador:** solo consulta lotes compartidos y su ficha publica; no recibe datos privados del productor.
- **Administrador:** consulta todos los lotes y administra cuentas, roles y contrasenas.

El registro desde la pantalla crea cuentas de productor. Las cuentas de tecnico, comprador y administrador se crean con el script de datos de prueba; el administrador tambien puede gestionarlas desde la interfaz. Los borradores pueden editarse o eliminarse solo si aun no tienen fotografias. Los analisis originales no se editan ni eliminan; cada correccion se registra aparte.

Las variedades comunes aparecen como sugerencias, pero se puede escribir otra. La variedad es un dato registrado por el productor: el modelo solo detecta platanos visibles y no clasifica variedades.

## Planes SaaS de demostracion

La sección **Planes y suscripciones** presenta los planes Gratis, Pro, Premium, Empresarial y Compradores. Sus precios y límites iniciales son valores de demostración que el administrador puede editar en **Planes y clientes**. Los límites configurados de lotes y análisis se aplican por mes; los análisis se cuentan por fotografía analizada y los lotes por fecha de creación.

Solicitar un plan solo crea una solicitud pendiente para contacto. No hay cobros reales ni confirmaciones de pago simuladas. El historial consulta únicamente registros existentes en la tabla de pagos y permanece vacío hasta conectar una pasarela y registrar transacciones verificadas. Publicidad agrícola y patrocinios aparecen como oportunidades futuras, no como anuncios activos.

La interfaz genera el QR con la dirección pública actual del navegador. Si se publica en un dominio, configura `VITE_PUBLIC_BASE_URL` en `frontend/.env` con el origen público (sin `/p`); el endpoint de imagen QR del backend usa `PUBLIC_BASE_URL` con la ruta `/p` incluida. La ficha pública muestra las fotografías solo cuando el lote está compartido.

## Base de datos de prueba y ejecucion local (Windows)

Abre una terminal para el backend:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
$env:DATABASE_URL = "sqlite:///./cosechalens_demo.db"
$env:COSECHALENS_DEMO_PASSWORD = "cambia-esta-clave-demo"
python scripts/seed_demo.py
uvicorn app.main:app --reload
```

El script crea `backend/cosechalens_demo.db` (ignorada por Git), dos lotes de ejemplo y cuatro cuentas con la misma contrasena definida en `COSECHALENS_DEMO_PASSWORD`:

- `admin@cosechalens.local`
- `productor@cosechalens.local`
- `tecnico@cosechalens.local`
- `comprador@cosechalens.local`

Mantén la misma variable `DATABASE_URL` en la terminal del backend para que use esa base.

En otra terminal, inicia el frontend:

```powershell
cd frontend
Copy-Item .env.example .env
npm install
npm run dev -- --host 127.0.0.1
```

Abre `http://127.0.0.1:5173`. La configuracion por defecto conecta con el backend del mismo host en el puerto 8000. La API y la interfaz deben ejecutarse para iniciar sesion, analizar imagenes y generar el QR real.

Para una vista aislada sin backend, configura `VITE_USE_MOCK=true` en `frontend/.env`. Ese modo usa datos temporales y resultados simulados; los accesos visibles en la pantalla son exclusivamente de demostracion y no guardan datos en SQLite.

## Ejecucion con Docker Compose

Primero crea la base dentro del volumen de Compose y luego inicia los servicios:

```powershell
$env:COSECHALENS_DEMO_PASSWORD = "cambia-esta-clave-demo"
docker compose run --rm -e "COSECHALENS_DEMO_PASSWORD=$env:COSECHALENS_DEMO_PASSWORD" backend python scripts/seed_demo.py
docker compose up --build
```

Requiere Docker Desktop activo. La base y las fotografias se guardan en volumenes locales y no se versionan.

## API principal

- `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `POST /auth/logout`
- `GET /auth/users`, `POST /auth/users`, `PATCH /auth/users/{id}`, `DELETE /auth/users/{id}` (administrador)
- `POST /lots`, `GET /lots`, `GET /lots/{id}`, `PUT /lots/{id}`, `DELETE /lots/{id}`
- `POST /lots/{id}/share`, `GET /lots/{id}/qr`
- `POST /lots/{id}/images`, `GET /images/{id}`, `GET /images/{id}/file`
- `POST /images/{id}/analyze`, `PUT /analyses/{id}/correction`
- `GET /public/lots/{public_code}`
- `GET /public/lots/{public_code}/images/{image_id}`
- `GET /billing/plans`, `GET /billing/me`, `GET /billing/payments`, `POST /billing/requests`
- `/billing/admin/*` (planes, clientes, solicitudes; administrador)

## Limitaciones de IA y privacidad

- El modelo cuenta solo unidades visibles, no las ocultas o fuera del encuadre; la estimacion necesita revision humana.
- El modelo COCO no reconoce variedades de platano. La variedad que aparece en el lote la selecciona el productor.
- Defectos, enfermedades y calidad interna quedan fuera del MVP.
- La primera inferencia puede descargar los pesos YOLO11n; los archivos del modelo (`.pt`) se excluyen del repositorio.
- La ficha publica solo se habilita despues de compartir el lote y no expone nombre, correo ni identificador interno del productor.
- El backend valida imagenes, genera nombres de archivo y guarda el resultado original separado de las correcciones.

## Estructura

```text
backend/app/       API, autenticacion, SQLite, lotes, analisis y QR
backend/scripts/   evaluacion del modelo y carga de datos de prueba
frontend/src/      paneles por rol, CRUD de lotes, analisis y fichas publicas
data/eval/         fotos de evaluacion y conteos manuales
docs/              resultados de IA, pruebas y propuesta de negocio
```

Equipo: Daya y Andy.
