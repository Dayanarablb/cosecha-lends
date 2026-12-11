#!/usr/bin/env bash
# Crea etiquetas, hitos e issues del reto CosechaLens.
# Uso:  DAYA=usuario_github_de_daya ANDY=usuario_github_de_andy ./scripts/crear_issues.sh [owner/repo]
set -euo pipefail
: "${DAYA:?Define DAYA=<usuario de GitHub>}"
: "${ANDY:?Define ANDY=<usuario de GitHub>}"
REPO="${1:-$(gh repo view --json nameWithOwner -q .nameWithOwner)}"

# ---- Etiquetas ----
lbl() { gh label create "$1" --color "$2" --description "$3" --repo "$REPO" --force >/dev/null; }
lbl daya 0e8a16 "Tarea de Daya"
lbl andy 1d76db "Tarea de Andy"
lbl backend 5319e7 "FastAPI / BD"
lbl frontend fbca04 "React / Tailwind"
lbl ia d93f0b "YOLO / visión"
lbl docs 0075ca "Documentación y entrega"
lbl prioridad-alta b60205 "Bloquea el MVP"
lbl stretch c5def5 "Solo si sobra tiempo"
lbl no-automerge e4e669 "El bot no fusiona este PR"

# ---- Hitos (bloques de tiempo de las 4 horas) ----
M1="H1 Base y validacion de IA"; M2="H2 Nucleo del producto"; M3="H3 Flujo completo"; M4="H4 Pulido y entrega"
for m in "$M1" "$M2" "$M3" "$M4"; do
  gh api "repos/$REPO/milestones" -f title="$m" >/dev/null 2>&1 || true
done

mk() { # titulo | labels | asignados | hito | cuerpo
  gh issue create --repo "$REPO" --title "$1" --label "$2" --assignee "$3" --milestone "$4" --body "$5"
}

# =================== ANDY ===================
mk "A1 Reunir 20-30 fotos reales de barraganete + conteo manual" "andy,ia,prioridad-alta" "$ANDY" "$M1" \
"Sin fotos no podemos probar el modelo. Es lo PRIMERO.

- Guardar en \`data/eval/\` (cada foto < 1.5 MB).
- Variedad: fondos, distancia, luz, ángulos; unos separados y otros amontonados/en racimo.
- Crear \`data/eval/conteos_manuales.csv\` con columnas: archivo,conteo_manual,notas.
- Contar a mano SOLO lo visible.

**Aceptación:** 20+ fotos y CSV completo en develop. Avisar a Daya apenas haya 5 fotos para empezar a probar."

mk "A2 Scaffold frontend: React + Vite + Tailwind + router" "andy,frontend,prioridad-alta" "$ANDY" "$M1" \
"En \`frontend/\`. Layout móvil primero con menú (Inicio, Mis lotes, Nuevo análisis, Historial). Verde agrícola como color principal, tarjetas, botones grandes.

**Aceptación:** \`npm run build\` pasa (lo exige el CI) y hay rutas vacías para cada pantalla."

mk "A3 Cliente API + datos simulados (mock)" "andy,frontend" "$ANDY" "$M1" \
"Un módulo \`src/api.js\` con las rutas del backend (/lots, /lots/{id}/images, /images/{id}/analyze, /analyses/{id}/correction, /public/lots/{code}). URL base por variable de entorno. Mientras el backend no esté, devolver datos falsos con la MISMA forma que la API real.

**Aceptación:** cambiar de mock a API real con un solo flag."

mk "A4 Panel principal del productor" "andy,frontend" "$ANDY" "$M2" \
"Tarjetas (lotes registrados, fotos analizadas, pendientes de revisión), botón + Registrar nuevo lote y tabla de lotes recientes (código, fecha, conteo estimado, estado, ver detalle). Estados: Borrador, Pendiente de revisión, Revisado, Compartido.

**Aceptación:** la tabla se llena desde GET /lots."

mk "A5 Pantalla Nuevo lote + captura/subida de foto" "andy,frontend,prioridad-alta" "$ANDY" "$M2" \
"Formulario (código, fecha, variedad fija barraganete) y foto con \`<input type=file accept=image/* capture=environment>\` para usar cámara en móvil. Mostrar la recomendación de fotografía. Botones Guardar borrador / Analizar fotografía.

**Aceptación:** crea el lote, sube la imagen y navega a la pantalla de análisis."

mk "A6 Pantalla de análisis: foto con cajas de detección" "andy,frontend,prioridad-alta" "$ANDY" "$M3" \
"Dibujar las cajas sobre la foto (SVG/canvas encima de la imagen, coordenadas relativas). Verde = aceptada, naranja = baja confianza (revisar). Panel con 'Unidades visibles estimadas: N' y 'Baja confianza: N'. Nunca decir 'conteo exacto'.

**Aceptación:** las cajas coinciden con la imagen en móvil y escritorio."

mk "A7 Pantalla de revisión y corrección" "andy,frontend,prioridad-alta" "$ANDY" "$M3" \
"Contador con − / + sobre el conteo detectado, campo de comentario, botón Confirmar y guardar lote (PUT /analyses/{id}/correction). Se conserva el resultado original de la IA.

**Aceptación:** tras confirmar, el lote queda como Revisado en el panel."

mk "A8 Ficha pública por QR" "andy,frontend" "$ANDY" "$M3" \
"Ruta pública \`/p/:codigo\` de solo lectura: código CL-XXXXXX, cultivo, fecha, conteo estimado, fotos, estado y aviso 'estimación visual, no certificación oficial'. En el detalle del lote mostrar el QR (imagen del backend).

**Aceptación:** abrir la URL del QR desde el celular muestra la ficha."

mk "A9 Modelo de negocio + guion de la presentación (10 min)" "andy,docs" "$ANDY" "$M3" \
"\`docs/modelo-negocio.md\`: usuarios objetivo, propuesta de valor, fuentes de ingreso (planes por usuario/lotes/volumen), sostenibilidad y qué hipótesis faltan validar. Más \`docs/guion-presentacion.md\`: problema -> solución -> demo -> negocio, con quién habla en cada parte (los DOS exponen).

**Aceptación:** Daya lo revisó y ambos pueden explicarlo sin leer."

mk "A10 Pruebas de funcionamiento + capturas" "andy,docs" "$ANDY" "$M4" \
"\`docs/pruebas.md\`: tabla de casos (subir foto válida, archivo no-imagen, foto sin plátanos, corrección +/-, ficha pública) con resultado esperado/obtenido y capturas. Es evidencia para el criterio 'Funcionamiento y validación'.

**Aceptación:** al menos 6 casos ejecutados."

mk "S1 (stretch) Etiquetar 40-60 fotos con cajas para entrenar" "andy,ia,stretch" "$ANDY" "$M4" \
"Solo si A1-A8 están listos y D7 muestra que el modelo preentrenado falla. Etiquetar en Roboflow o LabelImg (clase \`platano\`), exportar formato YOLO a \`data/dataset/\`."

# =================== DAYA ===================
mk "D1 Esqueleto del repo y backend FastAPI" "daya,backend,prioridad-alta" "$DAYA" "$M1" \
"Carpetas \`backend/ frontend/ data/ docs/\`, FastAPI con \`/health\`, CORS para el frontend, \`requirements.txt\` y \`requirements-ci.txt\` (sin torch/ultralytics, para que el CI sea rápido).

**Aceptación:** \`uvicorn\` levanta y Andy puede apuntar su frontend a la API."

mk "D2 FASE 1: probar YOLO preentrenado con fotos de barraganete" "daya,ia,prioridad-alta" "$DAYA" "$M1" \
"Script \`backend/scripts/probar_yolo.py\`: modelo preentrenado COCO (clase \`banana\`), correr sobre \`data/eval/\`, guardar imágenes con cajas y conteos. Probar umbrales (conf 0.15-0.5) y yolo11n vs yolo11s.

**Aceptación:** nota en \`docs/resultados-ia.md\` con qué detecta bien, qué falla (amontonados, racimos, verdes) y el umbral elegido. Si falla del todo, decirlo a Andy: pasa el plan B (S1/D9)."

mk "D3 Módulo de inferencia intercambiable" "daya,ia,backend" "$DAYA" "$M2" \
"\`backend/app/inference.py\` con una clase \`Detector\` (método \`detect(imagen) -> lista de {x1,y1,x2,y2,conf}\`). La API solo conoce esa interfaz, así se cambia de modelo sin tocar el resto. Guardar \`model_version\`.

**Aceptación:** función probada con 3 fotos reales."

mk "D4 Base de datos y CRUD de lotes" "daya,backend,prioridad-alta" "$DAYA" "$M2" \
"SQLAlchemy con las entidades Lote, ImagenLote, AnalisisVision, Correccion (ver propuesta, sección 10). **Decisión MVP:** SQLite para las 4 horas; PostgreSQL queda en la hoja de ruta (solo cambia la URL de conexión). \`public_code\` aleatorio (CL-XXXXXX), no el id.

**Aceptación:** POST /lots, GET /lots, GET /lots/{id}."

mk "D5 Subida de imagen y endpoint de análisis" "daya,backend,ia,prioridad-alta" "$DAYA" "$M2" \
"POST /lots/{id}/images (validar que sea imagen real con Pillow, tamaño máximo, nombre de archivo generado por el servidor) y POST /images/{id}/analyze (llama al Detector, guarda detections_json y count_estimate, marca confianza baja).

**Aceptación:** devuelve cajas y conteo; archivos no-imagen dan 400."

mk "D6 Corrección humana, ficha pública y QR" "daya,backend" "$DAYA" "$M3" \
"PUT /analyses/{id}/correction (conserva el original), GET /public/lots/{public_code} (solo campos autorizados, sin datos privados) y GET /lots/{id}/qr (PNG con \`qrcode\` apuntando a la URL pública).

**Aceptación:** el QR escaneado abre la ficha."

mk "D7 Evaluación: conteo automático vs manual" "daya,ia,docs,prioridad-alta" "$DAYA" "$M3" \
"Script que compara el modelo con \`conteos_manuales.csv\`: error absoluto por imagen, MAE, falsos positivos/negativos observados, y resultados con/sin frutos superpuestos. Tabla en \`docs/resultados-ia.md\`.

**Aceptación:** números reales para mostrar al jurado (aunque sean modestos, la honestidad suma)."

mk "D8 Docker Compose y README con instrucciones de ejecución" "daya,docs,prioridad-alta" "$DAYA" "$M4" \
"\`docker-compose.yml\` (backend + frontend) y \`README.md\`: descripción, tecnologías, cómo ejecutar, estructura, limitaciones de la IA. El repo debe ser PÚBLICO.

**Aceptación:** otra persona clona y levanta el proyecto siguiendo solo el README."

mk "D9 (stretch) Fine-tuning de YOLO con nuestro dataset" "daya,ia,stretch" "$DAYA" "$M4" \
"Solo si D7 muestra mal desempeño y S1 está hecho. Entrenar pocas épocas con \`data/dataset/\`, comparar contra el preentrenado con el mismo conjunto de evaluación y documentar. Si no da tiempo, queda como hoja de ruta."

# =================== AMBOS ===================
mk "T1 Ensayo de demo y plan B" "daya,andy,docs,prioridad-alta" "$DAYA,$ANDY" "$M4" \
"Ensayar los 10 minutos con cronómetro, los dos hablando. Preparar plan B: video/capturas de la demo y 3 fotos que se sabe que funcionan. Cada uno practica explicar la parte del otro (el jurado pregunta a ambos).

**Aceptación:** demo completa sin tropiezos 2 veces."

mk "T2 Entrega: PR develop->main y formulario" "daya,andy,docs,prioridad-alta" "$DAYA,$ANDY" "$M4" \
"Congelar código a las 10:30. Lanzar Actions > 'Abrir PR develop -> main', revisar y fusionar. Confirmar que el repo es público, que el README está en main y enviar la URL en https://forms.gle/JtQGSEfXiy5yv9mK7 **antes de las 11:00**."

echo "Listo: $(gh issue list --repo "$REPO" --limit 100 --json number -q 'length') issues en $REPO"
