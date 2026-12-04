export type SourceRecord = {
  id: string;
  title: string;
  url: string;
  verification: "fetched_2026_12_03" | "not_independently_verified";
  note: string;
};

export const SOURCES = {
  eu261: {
    id: "eu261",
    title: "Regulation (EC) No 261/2004",
    url: "https://eur-lex.europa.eu/eli/reg/2004/261/oj",
    verification: "not_independently_verified",
    note: "Official Journal text. Article numbers used below are the original regulation. This audit did not re-parse the full Official Journal. Long arrival delay follows Your Europe, re-read on 3 December 2026, including the half-amount before 4 hours on a non-intra-EU flight over 3,500 km.",
  },
  yourEurope: {
    id: "yourEurope",
    title: "Your Europe — Air passenger rights",
    url: "https://europa.eu/youreurope/citizens/travel/passenger-rights/air/",
    verification: "fetched_2026_12_03",
    note: "Fetched and re-read on 3 December 2026. Used for compensation amounts, the 3-hour arrival threshold, the half-amount before 4 hours on long non-intra-EU flights, cancellation notice, and denied boarding. Its missed-connection sentence says \"more than 3 hours\"; Folkerts is used for the exact 3-hour boundary.",
  },
  legisSum: {
    id: "legisSum",
    title: "EUR-Lex summary of air passenger rights",
    url: "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=LEGISSUM:l24173",
    verification: "not_independently_verified",
    note: "A fetch of this summary timed out during implementation. It is listed as a starting source and is not the basis of a rule that is not also supported by Your Europe or the DGAC page.",
  },
  revised2026: {
    id: "revised2026",
    title: "Regulation (EU) 2026/2202",
    url: "https://eur-lex.europa.eu/eli/reg/2026/2202/oj",
    verification: "fetched_2026_12_03",
    note: "Fetched and re-read on 3 December 2026. The final Article 3 says the regulation enters into force on the twentieth day after publication in the Official Journal and applies from 23 October 2027. Amended compensation rules are not applied by this MVP.",
  },
  servicePublic: {
    id: "servicePublic",
    title: "Service Public — delayed flight (France)",
    url: "https://www.service-public.gouv.fr/particuliers/vosdroits/F10977?lang=en",
    verification: "fetched_2026_12_03",
    note: "English page fetched 3 December 2026, marked verified 6 February 2026. The body uses a 3-hour arrival threshold for lump-sum compensation. A summary table on the same page says 2 hours; that cell conflicts with the body and with Your Europe, and it is not used.",
  },
  dgacInfo: {
    id: "dgacInfo",
    title: "DGAC — passenger rights information",
    url: "https://droits-passagers-aeriens.aviation-civile.gouv.fr/public/je-m-informe",
    verification: "fetched_2026_12_03",
    note: "Fetched and re-read on 3 December 2026. The DGAC monitors compliance, does not decide an individual compensation request, and asks for a prior airline complaint plus at least 2 months. A departure from France is enough for French competence. An arrival in France counts when the flight left outside the EU, Norway, Iceland, and Switzerland on an EU, Norwegian, Icelandic, or Swiss carrier.",
  },
  dgacForm: {
    id: "dgacForm",
    title: "DGAC — report a dispute",
    url: "https://droits-passagers-aeriens.aviation-civile.gouv.fr/public/signalement?new-signalement=true",
    verification: "fetched_2026_12_03",
    note: "Reporting form linked from the official DGAC journey. Shown only when the prior-contact, two-calendar-month, and jurisdiction conditions in the fetched DGAC guidance are met.",
  },
  folkerts: {
    id: "folkerts",
    title: "CJEU, Folkerts, C-11/11",
    url: "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:62011CJ0011",
    verification: "fetched_2026_12_03",
    note: "Judgment fetched 3 December 2026. The operative part says Article 7 compensation can apply to a passenger on directly connecting flights who arrives at the final destination at least 3 hours late. The 2024 Commission notice (C/2024/5687) repeats a \"more than 3 hours\" summary; that phrase is not used to exclude exactly 3 hours.",
  },
  mtv: {
    id: "mtv",
    title: "Médiation Tourisme et Voyage",
    url: "https://www.mtv.travel/",
    verification: "not_independently_verified",
    note: "The URL is the one printed on the fetched DGAC information page. Membership of a particular airline was not verified. The members list printed there is https://www.mtv.travel/les-adherents/.",
  },
} as const satisfies Record<string, SourceRecord>;

export type SourceId = keyof typeof SOURCES;

export function sourceUrl(id: SourceId): string {
  return SOURCES[id].url;
}
