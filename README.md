# days-api

API en TypeScript que calcula fechas hábiles en Colombia (zona horaria America/Bogota) teniendo en cuenta:

- Días festivos nacionales (lista externa cacheada)
- Horario laboral: Lunes a Viernes 08:00 - 17:00 (almuerzo 12:00 - 13:00)
- Cálculos en hora local de Colombia; respuesta en UTC (ISO 8601 con sufijo `Z`).

---

## Endpoint

- GET /api/working-date

Query params (exactos):
- `days`: entero positivo (opcional)
- `hours`: entero positivo (opcional)
- `date`: fecha/hora inicial en formato ISO 8601 UTC con sufijo `Z` (opcional)

Reglas relevantes:
- Si no se envía `days` ni `hours` la API responde 400.
- Si se envía `date`, se interpreta como UTC y se convierte a America/Bogota para aplicar reglas.
- Si `date` está fuera del horario laboral o es un día no laborable, se aproxima hacia atrás al último instante laboral válido.
- Si se envían ambos `days` y `hours`, se aplican en orden: primero `days`, luego `hours`.

Respuesta exitosa (200):
```json
{ "date": "2025-08-01T14:00:00Z" }
```

Errores (ejemplos):
- 400 InvalidParameters (parámetros faltantes o inválidos)
- 400 InvalidDate (fecha inválida)
- 503 ServiceUnavailable (fallo al obtener feriados externos)
- 500 InternalServerError (errores inesperados)

---

## Instalación

Requisitos: Node.js 18+ (o compatible), npm

```bash
npm install
```

Scripts útiles en `package.json`:
- `npm run dev` — ejecutar en modo desarrollo (nodemon + ts-node)
- `npm run build` — compilar TypeScript
- `npm start` — ejecutar `dist/server.js`

---

## Desarrollo y pruebas

(Jest + ts-jest): Ejecutar tests:

```bash
npm test
```

---

## Notas de implementación

- Toda la lógica se hace con Luxon en la zona `America/Bogota` y se devuelve el resultado en UTC.
- La lista de feriados se obtiene desde `https://content.capta.co/Recruitment/WorkingDays.json` y se cachea en memoria (TTL 24h). Si la obtención falla, la API responde 503.
- El servicio normaliza fechas iniciales que estén fuera de jornada aproximándolas hacia atrás (p. ej. sábado 14:00 -> viernes 17:00; 12:30 -> 12:00).
- Las horas se suman con granularidad en minutos y respetan el bloque de almuerzo y el fin de jornada.

---