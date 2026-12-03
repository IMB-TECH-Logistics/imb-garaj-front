/**
 * Type-only escape hatch for TanStack Router `search` values.
 * Route search types are generated per route; shared components (tabs, filters,
 * notifications) build search objects dynamically, so the value is narrowed to
 * `never` (assignable to any route's search type) instead of `any`.
 * Runtime: identity function.
 */
export const looseSearch = (value: unknown): never => value as never

/** Search params as they come off the URL in shared components. */
export type UrlSearch = Record<string, string | undefined>

/** URL search params whose values may already be parsed to number/boolean by the router. */
export type ParsedUrlSearch = Record<string, string | number | boolean | undefined>
