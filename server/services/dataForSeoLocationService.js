// Project and GEO profile models store ISO 3166-1 alpha-2 codes. DataForSEO
// instead expects a full Google location name in `location_name`.
const LOCATION_NAMES = Object.freeze({
    AR: "Argentina",
    US: "United States",
});

export const getDataForSeoLocationName = (countryCode) => LOCATION_NAMES[String(countryCode || "").trim().toUpperCase()] || "";
