# Arquitectura: Capas mínimas en monolito

Este documento define la estructura interna del código que implementa el contrato funcional descrito en [0001 - api-design.md](./0001%20-%20api-design.md). No describe qué hace el sistema, sino cómo se organiza.

## Principios

1. **Monolito** como unidad de despliegue. Sin microservicios ni módulos distribuidos.
2. **Vertical slicing por feature**: cada recurso del API vive en su propia carpeta con todas sus capas contenidas.
3. **Sin abstracciones especulativas**: no se introduce indirección para una única implementación conocida (reglas 2 y 7 de AGENTS.md).
4. **Funciones antes que clases**: preferir funciones puras exportadas; clases solo cuando gestionen estado propio de forma no trivial.
5. **Tipos del dominio compartidos**: un solo tipo `Invoice` para todo el feature; no se duplica en DTOs salvo que haya transformación real.

## Capas

| Capa           | Carpeta                     | Responsabilidad                                                          | Depende de              |
| -------------- | --------------------------- | ------------------------------------------------------------------------ | ----------------------- |
| Domain         | `<feature>/domain/`         | Entidad, value objects, reglas puras (numeración, transiciones, cálculo) | (nada del feature)      |
| Application    | `<feature>/application/`    | Casos de uso: orquesta domain + persistencia                             | `domain`, store         |
| Infrastructure | `<feature>/infrastructure/` | Adaptadores HTTP (Express) y de persistencia (in-memory)                 | `domain`, `application` |

**Regla de dependencia**: las flechas apuntan hacia adentro. `domain` no importa de ninguna capa del feature. `infrastructure` puede importar de `domain` y `application`. No se permiten ciclos.

- **Domain** define la entidad y sus invariantes. Sin Express, sin imports de otras capas del feature. TypeScript puro.
- **Application** expone funciones-caso-de-uso (`createInvoice`, `finalizeInvoice`, …). No conoce `req` ni `res`; recibe y devuelve tipos del dominio. Importa el store directamente, sin port/interface: si en el futuro se introduce un segundo adaptador de persistencia, es el momento de añadir la abstracción.
- **Infrastructure / HTTP** parsea `req`, valida la forma del cuerpo, llama al caso de uso y mapea el resultado a un status HTTP. Es el único punto que conoce Express.
- **Infrastructure / Persistencia** implementa la lectura y escritura sobre la estructura de datos concreta (hoy in-memory).

## Estructura de carpetas

```text
src/
  invoices/
    domain/
      invoice.ts              # tipo Invoice + reglas puras (numeración, transiciones, totalAmount)
    application/
      invoices.service.ts     # casos de uso (createInvoice, listInvoices, finalizeInvoice, …)
    infrastructure/
      invoices.routes.ts      # adaptador HTTP — Express Router
      invoices.store.ts       # adaptador de persistencia — array in-memory
    invoices.test.ts          # tests de integración (cruzan las tres capas)
  app.ts                      # ensambla Express, configura middleware, monta routers
  index.ts                    # bootstrap — importa app y llama listen
```

- `app.ts` importa el router de cada feature desde `<feature>/infrastructure/<feature>.routes.ts`.
- `index.ts` no contiene lógica; solo obtiene el puerto y llama `app.listen`.
- Los tests de integración viven en la raíz del feature porque atraviesan todas las capas y no pertenecen a ninguna.
- Si una capa crece, se divide en múltiples archivos dentro de su carpeta (p. ej. `domain/invoice.ts` + `domain/invoice-number.ts`). No se añaden capas nuevas.

## Qué evitar

- Interfaces "para flexibilidad futura" cuando solo hay una implementación conocida (ports sin segundo adapter).
- DI containers, factorías o service locators.
- DTOs duplicados cuando el tipo del dominio es suficiente.
- Mappers entre capas cuando los tipos coinciden.
- Clases cuando funciones puras alcanzan.
- Barrel files (`index.ts` por carpeta) hasta que el número de exports lo justifique.
- Carpetas horizontales globales (`src/controllers/`, `src/services/`, `src/repositories/`) que rompan el vertical slicing.
- Imports que violen la regla de dependencia (p. ej. `domain/` importando de `infrastructure/`).

## Tests

Los tests de integración por feature (`invoices.test.ts`) son la red de seguridad principal: golpean la app completa vía `supertest` y verifican el comportamiento observable desde el HTTP, sin mockear capas intermedias.

Los tests unitarios se añaden solo cuando la lógica de `domain/` o `application/` sea lo suficientemente compleja como para justificar el aislamiento (p. ej. la generación atómica del número correlativo). No son la norma, son la excepción. Los tests deben codificar el porqué del comportamiento, no solo el qué (regla 8 de AGENTS.md).

## Notas de implementación

- El contrato funcional (modelo, reglas de negocio, endpoints) está definido en [`0001 - api-design.md`](./0001%20-%20api-design.md); la especificación formal del transporte, en [`openapi.yaml`](./openapi.yaml).
- La persistencia actual es in-memory. Cuando se introduzca una BD real, el cambio queda contenido en `<feature>/infrastructure/<feature>.store.ts`; las capas superiores no se tocan.
- Cada feature nueva replica exactamente este patrón bajo su propia carpeta en `src/`.
