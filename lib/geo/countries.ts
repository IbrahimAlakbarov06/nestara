/**
 * Countries students (especially from Azerbaijan) move to — and come from.
 * `name` is the canonical English value stored on profiles; `az` is the Azerbaijani label.
 */
export interface Country {
  code: string; // ISO 3166-1 alpha-2
  name: string;
  az: string;
  flag: string;
}

export const COUNTRIES = [
  { code: "AZ", name: "Azerbaijan", az: "Azərbaycan", flag: "🇦🇿" },
  { code: "TR", name: "Türkiye", az: "Türkiyə", flag: "🇹🇷" },
  { code: "DE", name: "Germany", az: "Almaniya", flag: "🇩🇪" },
  { code: "PL", name: "Poland", az: "Polşa", flag: "🇵🇱" },
  { code: "HU", name: "Hungary", az: "Macarıstan", flag: "🇭🇺" },
  { code: "CZ", name: "Czechia", az: "Çexiya", flag: "🇨🇿" },
  { code: "IT", name: "Italy", az: "İtaliya", flag: "🇮🇹" },
  { code: "AT", name: "Austria", az: "Avstriya", flag: "🇦🇹" },
  { code: "FR", name: "France", az: "Fransa", flag: "🇫🇷" },
  { code: "ES", name: "Spain", az: "İspaniya", flag: "🇪🇸" },
  { code: "NL", name: "Netherlands", az: "Niderland", flag: "🇳🇱" },
  { code: "BE", name: "Belgium", az: "Belçika", flag: "🇧🇪" },
  { code: "GB", name: "United Kingdom", az: "Böyük Britaniya", flag: "🇬🇧" },
  { code: "IE", name: "Ireland", az: "İrlandiya", flag: "🇮🇪" },
  { code: "LV", name: "Latvia", az: "Latviya", flag: "🇱🇻" },
  { code: "LT", name: "Lithuania", az: "Litva", flag: "🇱🇹" },
  { code: "EE", name: "Estonia", az: "Estoniya", flag: "🇪🇪" },
  { code: "GE", name: "Georgia", az: "Gürcüstan", flag: "🇬🇪" },
  { code: "UA", name: "Ukraine", az: "Ukrayna", flag: "🇺🇦" },
  { code: "RU", name: "Russia", az: "Rusiya", flag: "🇷🇺" },
  { code: "KZ", name: "Kazakhstan", az: "Qazaxıstan", flag: "🇰🇿" },
  { code: "UZ", name: "Uzbekistan", az: "Özbəkistan", flag: "🇺🇿" },
  { code: "US", name: "United States", az: "ABŞ", flag: "🇺🇸" },
  { code: "CA", name: "Canada", az: "Kanada", flag: "🇨🇦" },
  { code: "KR", name: "South Korea", az: "Cənubi Koreya", flag: "🇰🇷" },
  { code: "JP", name: "Japan", az: "Yaponiya", flag: "🇯🇵" },
  { code: "CN", name: "China", az: "Çin", flag: "🇨🇳" },
  { code: "MY", name: "Malaysia", az: "Malayziya", flag: "🇲🇾" },
  { code: "AE", name: "United Arab Emirates", az: "Birləşmiş Ərəb Əmirlikləri", flag: "🇦🇪" },
  { code: "QA", name: "Qatar", az: "Qətər", flag: "🇶🇦" },
  { code: "SA", name: "Saudi Arabia", az: "Səudiyyə Ərəbistanı", flag: "🇸🇦" },
  { code: "RO", name: "Romania", az: "Rumıniya", flag: "🇷🇴" },
  { code: "BG", name: "Bulgaria", az: "Bolqarıstan", flag: "🇧🇬" },
  { code: "SK", name: "Slovakia", az: "Slovakiya", flag: "🇸🇰" },
  { code: "SI", name: "Slovenia", az: "Sloveniya", flag: "🇸🇮" },
  { code: "HR", name: "Croatia", az: "Xorvatiya", flag: "🇭🇷" },
  { code: "RS", name: "Serbia", az: "Serbiya", flag: "🇷🇸" },
  { code: "FI", name: "Finland", az: "Finlandiya", flag: "🇫🇮" },
  { code: "SE", name: "Sweden", az: "İsveç", flag: "🇸🇪" },
  { code: "NO", name: "Norway", az: "Norveç", flag: "🇳🇴" },
  { code: "DK", name: "Denmark", az: "Danimarka", flag: "🇩🇰" },
  { code: "PT", name: "Portugal", az: "Portuqaliya", flag: "🇵🇹" },
  { code: "GR", name: "Greece", az: "Yunanıstan", flag: "🇬🇷" },
  { code: "CY", name: "Cyprus", az: "Kipr", flag: "🇨🇾" },
] as const satisfies readonly Country[];

export type CountryCode = (typeof COUNTRIES)[number]["code"];
