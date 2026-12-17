# Frontend SPA - Campeonato Relámpago (`torneo-relampago-frontend`)

Aplicación de página única (**React + Vite + Tailwind CSS**) para visualizar y administrar campeonatos relámpago:

- **Visualización pública sin login obligatorio** y botón **Acceso Admin** con Google Sign-In.
- **Generador de fixture por bolillos (`Equipo 1..N`)** con distribución automática/editable por jornada, horarios puntuales y verificación de restricciones (apertura única por equipo, sin partidos seguidos, descanso objetivo ≥ 2 partidos).
- **Sorteo de equipos reales**, registro de marcadores y **Tabla de Posiciones** automática.

## Desarrollo local

```bash
npm install
BACKEND_API_URL=http://localhost:8080 npm run dev
```
