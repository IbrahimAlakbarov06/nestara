/**
 * All imagery is hot-linked from Unsplash (free licence).
 * Swap these for your own CDN / uploads once a real backend exists.
 */
export const unsplash = (id: string, w = 800, h?: number) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}${h ? `&h=${h}` : ""}&q=75`;

export const PORTRAITS = {
  aylin: "1662850886700-4ec19bd30d11",
  nigar: "1612203304476-2ed23c55b5b9",
  leyla: "1607569708758-0270aa4651bd",
  sofia: "1578933301026-3e5e901126dc",
  aysel: "1706951413911-a4477e18ccd5",
  mina: "1614436201459-156d322d38c6",
  elena: "1606841216827-d1217fa5fe27",
  zahra: "1788589723664-d24c6aa1006b",
  murad: "1525457136159-8878648a7ad0",
  tural: "1583692331507-fc0bd348695d",
  emil: "1600603406200-5b2a104684ac",
  arjun: "1762708590808-c453c0e4fb0f",
  kenan: "1628619487925-e9b8fc4c6b08",
  rauf: "1761980958548-7babac83ef3d",
  daniel: "1763575647770-863b4822d7e5",
} as const;

export const CITY_IMAGES: Record<string, string> = {
  Istanbul: "1524231757912-21f4fe3a7200",
  Berlin: "1587330979470-3595ac045ab0",
  Warsaw: "1607427293702-036933bbf746",
  Budapest: "1616432902940-b7a1acbc60b3",
  Prague: "1564511287568-54483b52a35e",
  Milan: "1610016302534-6f67f1c968d8",
  Vienna: "1516550893923-42d28e5677af",
  London: "1513635269975-59663e0ac1ad",
  Baku: "1596306499398-8d88944a5ec4",
  Ankara: "1605259386010-d7003729af98",
  Toronto: "1543962226-818f4301073f",
  Seoul: "1546874177-9e664107314e",
  Barcelona: "1583422409516-2895a77efded",
  Rome: "1552832230-c0197dd311b5",
};

export const SCENES = {
  friends: "1543269865-cbf427effbad",
  friends2: "1681641095463-b4d3693a0ee3",
  moving: "1772724317350-520faccb15e6",
  moving2: "1758523671637-5a39ea2c129b",
  studying: "1522202176988-66273c2fd55f",
  studying2: "1523240795612-9a054b0db644",
  apartment: "1613575831056-0acd5da8f085",
  apartment2: "1665249934445-1de680641f50",
  library: "1564981797816-1043664bf78d",
  cityNight: "1603793510575-a8cf24361baa",
  cityNight2: "1645451365229-676df30167f0",
  airport: "1530521954074-e64f6810b32d",
  dorm: "1555854877-bab0e564b8d5",
  laptop: "1484788984921-03950022c9ef",
} as const;
