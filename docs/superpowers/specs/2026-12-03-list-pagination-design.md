# List pagination

## Scope

These list routes can return one page:

- `GET /api/v1/users`
- `GET /api/v1/vehicles`
- `GET /api/v1/vehicle-categories`
- `GET /api/v1/reservations`
- `GET /api/v1/contracts`

Pagination is optional. If the request omits both `page` and `pageSize`, the route returns the full list as an array, as it does today. If the request includes either field, the route returns one page.

By-id reads, images, PDFs, auth, health, and writes stay as they are. Mobile list screens are placeholders and are not changed. Admin screens do not gain page controls in this change. They omit `page` and `pageSize` and keep rendering the array.

## Contract

Query fields on every list route:

- `page`: integer, minimum `1`. Used only when present.
- `pageSize`: integer, minimum `1`, maximum `100`. Used only when present.

When either field is present and the other is omitted, the omitted field uses its default: `page` is `1`, `pageSize` is `20`.

Existing filters stay. They apply to the full list, and to both the page and the total when a page is requested:

- vehicles: `status`
- reservations: `status`, and `userId` for an admin. A client still sees only their own rows.
- contracts: a client still sees only their own rows

No `page` and no `pageSize`: `200` body is the array (`T[]`).

Either field present: `200` body is:

```ts
type Page<T> = {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
};
```

`page` and `pageSize` in the body are the values used for the query. `total` is the full filtered count, not the page length.

A page past the end is `200` with `items: []` and the real `total`. A present value that is not an integer, a `page` below `1`, a `pageSize` below `1`, or a `pageSize` above `100` is `400` with `VALIDATION_ERROR`.

Order stays as it is today:

- users, vehicles, reservations: `createdAt` descending
- categories: `name` ascending
- contracts: `signedAt` descending

## Layers

`Page<T>`, `defaultPage` (`1`), `defaultPageSize` (`20`), and `maxPageSize` (`100`) live in `@rentflow/shared`.

Each list service keeps its current filter. With no page query it returns every matching row. With a page query it runs that filter twice: one count, one `limit`/`offset` page. Offset is `(page - 1) * pageSize`. The category count is the number of categories. It is not the joined vehicle rows. Reservation and contract counts use the same owner filter as the page.

`@rentflow/client` list functions take an optional query object. Omitting `page` and `pageSize` returns `T[]`. Passing either one returns `Page<T>`:

- `listUsers(client, query?)`
- `listVehicles(client, query?)` where `query` includes `status`, `page`, and `pageSize`
- `listCategories(client, query?)`
- `listReservations(client, query?)` where `query` includes the current reservation filter plus `page` and `pageSize`
- `listContracts(client, query?)`

Query keys include `page` and `pageSize` when those fields are part of the call. Admin list screens keep calling the hooks without them.

`AGENTS.md` states that these five lists return the array unless `page` or `pageSize` is sent, and then they return a page.

## Tests

API tests sit next to each list. Each list covers the unpaged array, a paged request, a later page, a page past the end, and a `pageSize` over `100`. Vehicles and reservations also cover a status filter on the array and on both `items` and `total`. Client tests cover the unpaged array, the paged query string, and the `Page` response. There are no new mobile tests and no new admin screen tests.
