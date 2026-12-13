/**
 * All imagery is hot-linked from Unsplash (free licence).
 * Swap these for your own CDN / uploads once a real backend exists.
 */
export const unsplash = (id: string, w = 800, h?: number) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}${h ? `&h=${h}` : ""}&q=75`;

// City and country photos live in lib/geo/photos.ts (with Unsplash attribution).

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
