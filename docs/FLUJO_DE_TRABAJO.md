# Flujo de trabajo del equipo (Daya + Andy)

## Ramas
- `daya` y `andy`: ramas personales de trabajo.
- `develop`: integración. **Solo entra código por PR y lo fusiona el bot.**
- `main`: versión de entrega. **Solo la fusiona Daya** tras revisar develop.

```
daya ─┐                      (bot, si el CI pasa)        (a mano, Daya)
      ├─ PR ─► develop ─────────────────────────► PR ─► main
andy ─┘
```

## Ciclo de cada tarea
1. `git checkout daya` (o `andy`) y `git merge develop` (traer lo último).
2. Trabajar la tarea; commits pequeños con mensaje claro.
3. `git push` y abrir PR **hacia develop** con "Closes #N" en la descripción.
4. El bot activa el auto-merge; cuando el check `ci` esté verde, se fusiona solo.
5. Si hay conflicto, el bot no fusiona: `git merge develop` en tu rama, resolver, `git push`.
6. Volver al paso 1 antes de la siguiente tarea.

## Subir a main (solo Daya)
1. Probar la demo en `develop` (clonar limpio y seguir el README).
2. Actions > "Abrir PR develop -> main" > Run workflow.
3. Revisar el PR, esperar `ci` verde y fusionar.

## Reglas
- No hacer push directo a `develop` ni a `main`.
- PR con etiqueta `no-automerge` si necesitas que el bot espere.
- No subir modelos `.pt` ni bases de datos (están en `.gitignore`).
- Regla del reto: los dos deben poder explicar TODO el código. Antes de fusionar, cada uno lee el PR del otro.
