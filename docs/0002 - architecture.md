# Arquitectura: Capas mínimas en monolito

Este documento define la estructura interna del código que implementa el contrato funcional descrito en [0001 - api-design.md](./0001%20-%20api-design.md). No describe qué hace el sistema, sino cómo se organiza.

## Principios

1. **Monolito** como unidad de despliegue. Sin microservicios ni módulos distribuidos.
2. **Vertical slicing por feature**: cada recurso del API vive en su propia carpeta con todas sus capas contenidas.
3. **Sin abstracciones especulativas**: no se introduce indirección para una única implementación sin segundo adaptador planificado. El port `InvoiceRepository` es la excepción justificada: el segundo adaptador (BD real) es un próximo paso conocido, no una hipótesis.
4. **Funciones antes que clases**: preferir funciones puras exportadas; clases solo cuando gestionen estado propio de forma no trivial.
5. **Tipos del dominio compartidos**: un solo tipo `Invoice` para todo el feature; no se duplica en DTOs salvo que haya transformación real.
6. **Composición en el borde**: `app.ts` es el único punto donde se instancian los adaptadores y se inyectan las dependencias. Las capas internas reciben lo que necesitan vía parámetro; no se instancian entre sí.

## Capas

| Capa                         | Carpeta                                 | Responsabilidad                                                          | Depende de              |
| ---------------------------- | --------------------------------------- | ------------------------------------------------------------------------ | ----------------------- |
| Domain                       | `<feature>/domain/`                     | Entidad, value objects, reglas puras (numeración, transiciones, cálculo) | (nada del feature)      |
| Application                  | `<feature>/application/`                | Casos de uso: orquesta domain + repo. Define el port de persistencia.    | `domain`                |
| Infrastructure / Persistence | `<feature>/infrastructure/persistence/` | Implementa `InvoiceRepository` (hoy in-memory)                           | `domain`, `application` |
| Infrastructure / Transport   | `<feature>/infrastructure/transport/`   | Adaptador HTTP: parseo de req/res (controller) y registro de rutas       | `domain`, `application` |

**Regla de dependencia**: las flechas apuntan hacia adentro. `domain` no importa de ninguna capa del feature. `infrastructure` puede importar de `domain` y `application`. No se permiten ciclos.

- **Domain** define la entidad y sus invariantes. Sin Express, sin imports de otras capas del feature. TypeScript puro.
- **Application** expone casos de uso a través de `createInvoicesService(repo)`, una factory que recibe el port `InvoiceRepository` y devuelve los métodos de negocio. No conoce `req` ni `res`; recibe y devuelve tipos del dominio. Define también el port `InvoiceRepository` (la interfaz que persistence implementa).
- **Infrastructure / Persistence** implementa `InvoiceRepository` sobre la estructura de datos concreta (hoy in-memory). Cuando se introduzca una BD real, solo cambia este adaptador; las capas superiores no se tocan.
- **Infrastructure / Transport** se divide en dos responsabilidades distintas:
  - **Controller** (`invoices.controller.ts`): parsea `req`, valida la forma del cuerpo, llama al caso de uso y mapea el resultado a un status HTTP. Es el único punto que conoce Express a nivel de handlers.
  - **Routes** (`invoices.routes.ts`): registra los paths en el `Router` de Express y conecta cada path con su handler del controller. Sin lógica de negocio ni de parseo.

## Validación

Hay dos tipos de validación con responsabilidades distintas:

- **Validación de forma HTTP** (presencia de campos, tipos primitivos): en el controller, antes de llamar al caso de uso. Responde 400 si la petición no tiene la forma esperada.
- **Invariantes de negocio** (transiciones de estado, reglas de numeración): en `domain/`. El controller no conoce estas reglas; las recibe como excepciones tipadas (`NotFoundError`, `ConflictError`) que mapea a códigos HTTP.

## Inyección de dependencias

La composición ocurre en `app.ts`:

```
repo  → service → controller → router → app
```

Ninguna capa instancia directamente a otra; recibe lo que necesita como parámetro. Esto permite sustituir el adaptador de persistencia sin tocar nada por encima.

## Estructura de carpetas

```text
src/
  invoices/
    domain/
      invoice.ts                    # tipo Invoice + reglas puras (numeración, transiciones, totalAmount)
    application/
      invoices.service.ts           # factory createInvoicesService(repo) — casos de uso
      invoice.repository.ts         # port — interfaz InvoiceRepository
    infrastructure/
      persistence/
        invoices.repository.ts      # implementa InvoiceRepository (in-memory)
      transport/
        invoices.controller.ts      # parsea req, valida, llama service, mapea HTTP
        invoices.routes.ts          # registra paths en Express Router
    invoices.test.ts                # tests de integración (cruzan todas las capas)
  app.ts                            # ensambla Express, configura middleware, compone DI
  index.ts                          # bootstrap — importa app y llama listen
```

- `app.ts` instancia el repo, crea el service vía factory, y monta el router.
- `index.ts` no contiene lógica; solo obtiene el puerto y llama `app.listen`.
- Los tests de integración viven en la raíz del feature porque atraviesan todas las capas y no pertenecen a ninguna.
- Si una capa crece, se divide en múltiples archivos dentro de su carpeta (p. ej. `domain/invoice.ts` + `domain/invoice-number.ts`). No se añaden capas nuevas.

## Qué evitar

- Interfaces "para flexibilidad futura" cuando solo hay una implementación conocida y no planificada (ports sin segundo adapter concreto en el horizonte).
- DI containers, factorías o service locators. La composición manual en `app.ts` es suficiente.
- DTOs duplicados cuando el tipo del dominio es suficiente.
- Mappers entre capas cuando los tipos coinciden.
- Clases cuando funciones puras alcanzan.
- Barrel files (`index.ts` por carpeta) hasta que el número de exports lo justifique.
- Carpetas horizontales globales (`src/controllers/`, `src/services/`, `src/repositories/`) que rompan el vertical slicing. `persistence/` y `transport/` son sub-carpetas _dentro de cada feature_, no carpetas globales.
- Imports que violen la regla de dependencia (p. ej. `domain/` importando de `infrastructure/`).

## Tests

Los tests de integración por feature (`invoices.test.ts`) son la red de seguridad principal: golpean la app completa vía `supertest` y verifican el comportamiento observable desde el HTTP, sin mockear capas intermedias.

Los tests unitarios se añaden solo cuando la lógica de `domain/` o `application/` sea lo suficientemente compleja como para justificar el aislamiento (p. ej. la generación atómica del número correlativo). No son la norma, son la excepción. Los tests deben codificar el porqué del comportamiento, no solo el qué (regla 8 de AGENTS.md).

## Notas de implementación

- El contrato funcional (modelo, reglas de negocio, endpoints) está definido en [`0001 - api-design.md`](./0001%20-%20api-design.md); la especificación formal del transporte, en [`openapi.yaml`](./openapi.yaml).
- La persistencia actual es in-memory. Cuando se introduzca una BD real, solo cambia `<feature>/infrastructure/persistence/invoices.repository.ts`; el service, el controller y el router no se tocan.
- `clearInvoices()` se exporta desde `infrastructure/persistence/invoices.repository.ts` exclusivamente para tests. No forma parte del port `InvoiceRepository`.
- Cada feature nueva replica exactamente este patrón bajo su propia carpeta en `src/`.
