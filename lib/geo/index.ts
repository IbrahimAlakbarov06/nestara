import { CITIES, type City } from "./cities";
import { COUNTRIES, type Country, type CountryCode } from "./countries";
import { photoUrl, type Photo } from "./photo";
import { CITY_PHOTOS, COUNTRY_PHOTOS } from "./photos";

export { CITIES, COUNTRIES, photoUrl, type City, type Country, type CountryCode, type Photo };
export type Lang = "en" | "az";

/** Case-, accent- and dotted-i-insensitive key ("İzmir" = "izmir" = "IZMIR"). */
export const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ı/g, "i")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const countryByKey = new Map<string, Country>();
for (const c of COUNTRIES) for (const k of [c.code, c.name, c.az]) countryByKey.set(norm(k), c);
countryByKey.set(norm("Turkey"), COUNTRIES.find((c) => c.code === "TR")!);
countryByKey.set(norm("Czech Republic"), COUNTRIES.find((c) => c.code === "CZ")!);
countryByKey.set(norm("UK"), COUNTRIES.find((c) => c.code === "GB")!);
countryByKey.set(norm("USA"), COUNTRIES.find((c) => c.code === "US")!);
countryByKey.set(norm("UAE"), COUNTRIES.find((c) => c.code === "AE")!);
countryByKey.set(norm("Korea"), COUNTRIES.find((c) => c.code === "KR")!);

const citiesByCountry = new Map<string, City[]>();
const cityByKey = new Map<string, City>(); // "<code>|<name>"
const cityByName = new Map<string, City[]>(); // name only (for profiles without a known country)
for (const city of CITIES) {
  citiesByCountry.set(city.country, [...(citiesByCountry.get(city.country) ?? []), city]);
  for (const k of new Set([norm(city.name), norm(city.az), norm(city.slug)])) {
    cityByKey.set(`${city.country}|${k}`, city);
    cityByName.set(k, [...(cityByName.get(k) ?? []), city]);
  }
}

/** A country by code, English name, Azerbaijani name or common alias. */
export function findCountry(nameOrCode: string | null | undefined): Country | null {
  return nameOrCode ? (countryByKey.get(norm(nameOrCode)) ?? null) : null;
}

/** A city by name (EN/AZ/slug) within a country. Without a country, only an unambiguous name matches. */
export function findCity(country: string | null | undefined, city: string | null | undefined): City | null {
  if (!city) return null;
  const k = norm(city);
  const ctry = findCountry(country);
  if (ctry) return cityByKey.get(`${ctry.code}|${k}`) ?? null;
  const all = cityByName.get(k);
  return all?.length === 1 ? all[0]! : null;
}

export const citiesIn = (country: string | null | undefined): City[] => {
  const c = findCountry(country);
  return c ? (citiesByCountry.get(c.code) ?? []) : [];
};

/** Countries that have at least one city in the dataset (all of them), sorted by label. */
export function countryOptions(lang: Lang) {
  return [...COUNTRIES]
    .map((c) => ({ value: c.name, label: lang === "az" ? c.az : c.name, icon: c.flag, keywords: [c.name, c.az, c.code, norm(c.name), norm(c.az)] }))
    .sort((a, b) => a.label.localeCompare(b.label, lang));
}

export function cityOptions(country: string | null | undefined, lang: Lang) {
  return citiesIn(country)
    .map((c) => ({ value: c.name, label: lang === "az" ? c.az : c.name, keywords: [c.name, c.az, norm(c.name), norm(c.az)] }))
    .sort((a, b) => a.label.localeCompare(b.label, lang));
}

export function universityOptions(country: string | null | undefined, city: string | null | undefined) {
  return (findCity(country, city)?.universities ?? []).map((u) => ({ value: u, label: u }));
}

/** Display name of a stored country / city value in the UI language (free-text values pass through). */
export function countryLabel(name: string | null | undefined, lang: Lang): string {
  if (!name) return "";
  const c = findCountry(name);
  return c ? (lang === "az" ? c.az : c.name) : name;
}

export function cityLabel(country: string | null | undefined, city: string | null | undefined, lang: Lang): string {
  if (!city) return "";
  const c = findCity(country, city);
  return c ? (lang === "az" ? c.az : c.name) : city;
}

export const flagOf = (country: string | null | undefined) => findCountry(country)?.flag ?? "";

/**
 * Cover photo for a place. Fallback chain: the city's photo → the country's photo → null
 * (the caller renders a gradient with the city name). Never another city's photo.
 */
export function coverPhoto(country: string | null | undefined, city: string | null | undefined): { photo: Photo; scope: "city" | "country" } | null {
  const c = findCity(country, city);
  if (c && CITY_PHOTOS[c.slug]) return { photo: CITY_PHOTOS[c.slug]!, scope: "city" };
  const code = c?.country ?? findCountry(country)?.code;
  if (code && COUNTRY_PHOTOS[code]) return { photo: COUNTRY_PHOTOS[code]!, scope: "country" };
  return null;
}

/** Filter options for the destinations students actually have (one per city name), localized, with flag + country. */
export function cityFilterOptions(places: { city: string; country: string }[], lang: Lang) {
  const seen = new Map<string, { city: string; country: string }>();
  for (const p of places) if (p.city && !seen.has(p.city)) seen.set(p.city, p);
  return [...seen.values()]
    .map((p) => {
      const c = findCity(p.country, p.city);
      return {
        value: p.city,
        label: cityLabel(p.country, p.city, lang),
        hint: countryLabel(p.country, lang),
        icon: flagOf(p.country) || undefined,
        keywords: c ? [c.name, c.az, norm(c.name), norm(c.az)] : [norm(p.city)],
      };
    })
    .sort((a, b) => a.label.localeCompare(b.label, lang));
}

export function countryFilterOptions(countries: string[], lang: Lang) {
  return [...new Set(countries.filter(Boolean))]
    .map((name) => {
      const c = findCountry(name);
      return { value: name, label: countryLabel(name, lang), icon: c?.flag, keywords: c ? [c.name, c.az, c.code] : [name] };
    })
    .sort((a, b) => a.label.localeCompare(b.label, lang));
}

export const plainOptions = (values: string[]) =>
  [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b)).map((v) => ({ value: v, label: v }));
