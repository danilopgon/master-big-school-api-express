# Diseño: API REST de Gestión de Facturas

## Modelo de datos

### Factura (`Invoice`)

| Campo                 | Tipo     | Descripción                                                                    |
| --------------------- | -------- | ------------------------------------------------------------------------------ |
| `id`                  | UUID     | Identificador interno                                                          |
| `number`              | string   | Número correlativo con prefijo (ej. `BT001`). `null` mientras esté en borrador |
| `status`              | enum     | `draft` \| `final`                                                             |
| `clientCif`           | string   | CIF del cliente                                                                |
| `clientName`          | string   | Denominación social del cliente                                                |
| `clientFiscalAddress` | string   | Dirección fiscal del cliente                                                   |
| `baseAmount`          | decimal  | Importe base (sin IVA)                                                         |
| `vatAmount`           | decimal  | Importe del IVA                                                                |
| `totalAmount`         | decimal  | Base + IVA                                                                     |
| `createdAt`           | datetime | Fecha de creación                                                              |
| `finalizedAt`         | datetime | Fecha en que pasó a definitivo. `null` si borrador                             |

## Reglas de negocio

1. **Numeración**: el número correlativo (`BT001`, `BT002`…) se asigna en el momento en que la factura pasa a estado `final`. Las borradores no tienen número.
2. **Eliminación**: solo se pueden eliminar facturas en estado `draft`. Las facturas `final` son inmutables e ineliminables.
3. **Secuencia**: el contador de numeración es global y solo avanza (nunca retrocede ni reutiliza huecos).

## Endpoints propuestos

### Crear factura (siempre como borrador)

```
POST /invoices
```

Body:

```json
{
  "clientCif": "B12345678",
  "baseAmount": 1000.0,
  "vatAmount": 210.0
}
```

Respuesta `201`: factura creada con `status: "draft"` y `number: null`.  
Error `400` si los datos de entrada son inválidos (campos requeridos faltantes o valores incorrectos).

---

### Listar facturas

```
GET /invoices
```

Query params:

| Parámetro   | Tipo    | Requerido | Descripción                                              |
| ----------- | ------- | --------- | -------------------------------------------------------- |
| `status`    | enum    | No        | Filtrar por estado: `draft` \| `final`                   |
| `clientCif` | string  | No        | Filtrar por CIF del cliente                              |
| `page`      | integer | No        | Número de página (por defecto: `1`)                      |
| `limit`     | integer | No        | Resultados por página (por defecto: `20`, máximo: `100`) |

Respuesta `200`:

```json
{
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 87,
    "totalPages": 5
  }
}
```

---

### Obtener factura por ID

```
GET /invoices/:id
```

Respuesta `200`: factura. `404` si no existe.

---

### Finalizar factura (draft → final)

```
PATCH /invoices/:id/finalize
```

Sin body. Asigna el siguiente número correlativo y cambia el estado a `final`.

Respuesta `200`: factura actualizada con su número asignado.  
Error `409` si ya está en estado `final`.

---

### Eliminar factura (solo borrador)

```
DELETE /invoices/:id
```

Respuesta `204` si se elimina correctamente.  
Error `409` si la factura está en estado `final`.

---

## Notas de implementación

- El prefijo y la longitud del número correlativo son configurables por variable de entorno (`INVOICE_PREFIX`, `INVOICE_NUMBER_LENGTH`). Valores por defecto: prefijo `BT`, longitud `3` (produce `BT001`, `BT002`…).
- La numeración correlativa requiere una operación atómica (contador en BD o `SELECT MAX` con lock) para evitar duplicados en concurrencia.
- `totalAmount` puede calcularse en la aplicación (`baseAmount + vatAmount`) y no necesita enviarse en el body.
