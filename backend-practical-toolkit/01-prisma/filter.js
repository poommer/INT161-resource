/**
 * Country filter example based on a Country 1:N City relation.
 * Expected scalar fields: continent (String), population (Int).
 * Expected relation field: cities (City[]).
 * Rename these fields to match your own schema.prisma.
 */
function badRequest(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

function optionalNumber(value, fieldName) {
  if (value === undefined || value === null) return undefined;
  if (typeof value === "string" && value.trim() === "") return undefined;

  const number = Number(value);
  if (!Number.isSafeInteger(number) || number < 0) {
    throw badRequest(`${fieldName} must be a non-negative integer.`);
  }

  return number;
}

function optionalBoolean(value, fieldName) {
  if (value === undefined || value === null || value === "") return undefined;
  if (value === true || (typeof value === "string" && value.trim().toLowerCase() === "true")) return true;
  if (value === false || (typeof value === "string" && value.trim().toLowerCase() === "false")) return false;
  throw badRequest(`${fieldName} must be true or false.`);
}

export function buildCountryFilters(query = {}) {
  const where = {};

  // Exact or partial continent filter. `contains` uses your database collation rules.
  if (typeof query.continent === "string" && query.continent.trim()) {
    where.continent = { contains: query.continent.trim() };
  }

  // Population range supports min only, max only, or both.
  const minPopulation = optionalNumber(query.minPopulation, "minPopulation");
  const maxPopulation = optionalNumber(query.maxPopulation, "maxPopulation");

  if (minPopulation !== undefined || maxPopulation !== undefined) {
    if (minPopulation !== undefined && maxPopulation !== undefined && minPopulation > maxPopulation) {
      throw badRequest("minPopulation must be less than or equal to maxPopulation.");
    }

    where.population = {};
    if (minPopulation !== undefined) where.population.gte = minPopulation;
    if (maxPopulation !== undefined) where.population.lte = maxPopulation;
  }

  // Relation filter: countries with cities / countries without cities.
  const hasCities = optionalBoolean(query.hasCities, "hasCities");
  if (hasCities === true) where.cities = { some: {} };
  if (hasCities === false) where.cities = { none: {} };

  return where;
}

/* Example:
const where = combineWhere(
  buildSearchWhere(req.query.search, ["name", "country_code"]),
  buildCountryFilters(req.query)
);
const countries = await prisma.country.findMany({ where });

NOTE: If your model is named `countries` in schema.prisma, the generated delegate
may be `prisma.countries` rather than `prisma.country`.
*/
