import type { River, Station } from "./types";

export const STATIONS: Station[] = [
  {
    id: "K1",
    number: 1,
    river: "Kematu",
    location: "Sefali–Kematu River Confluence, Purok Langka",
    municipality: "T'boli, South Cotabato",
    latitude: 6.22098,
    longitude: 124.82777,
    coordinatesVerified: true,
  },
  {
    id: "K2",
    number: 2,
    river: "Kematu",
    location: "Downstream, Sitio Lamblete",
    municipality: "T'boli, South Cotabato",
    latitude: 6.20759,
    longitude: 124.84811,
    coordinatesVerified: true,
  },
  {
    id: "K3",
    number: 3,
    river: "Kematu",
    location: "Upstream of Motor Bridge, Sitio Lamblete",
    municipality: "T'boli, South Cotabato",
    latitude: 6.20613,
    longitude: 124.85006,
    coordinatesVerified: true,
  },
  {
    id: "K4",
    number: 4,
    river: "Kematu",
    location: "Sitio Lamla",
    municipality: "T'boli, South Cotabato",
    latitude: 6.20508,
    longitude: 124.85809,
    coordinatesVerified: true,
  },
  {
    id: "K5",
    number: 5,
    river: "Kematu",
    location: "Downstream after Creek inside TMC Compound, Sitio Tunnel",
    municipality: "T'boli, South Cotabato",
    latitude: 6.20306,
    longitude: 124.85334,
    coordinatesVerified: true,
  },
  {
    id: "K6",
    number: 6,
    river: "Kematu",
    location: "Upstream before TMC Compound",
    municipality: "T'boli, South Cotabato",
    latitude: 6.20058,
    longitude: 124.85797,
    coordinatesVerified: true,
  },
  {
    id: "T1",
    number: 1,
    river: "Taplan",
    location: "Marbel–Taplan Confluence, Brgy. Sto. Niño",
    municipality: "Koronadal City, South Cotabato",
    latitude: 6.4941,
    longitude: 124.87258,
    coordinatesVerified: true,
  },
  {
    id: "T2",
    number: 2,
    river: "Taplan",
    location: "NIA Dam, Brgy. Magsaysay",
    municipality: "Tampakan, South Cotabato",
    latitude: 6.47405,
    longitude: 124.92039,
    coordinatesVerified: true,
  },
  {
    id: "T3",
    number: 3,
    river: "Taplan",
    location: "Brgy. Taplan–Sta. Cruz Junction Bridge",
    municipality: "Tampakan, South Cotabato",
    latitude: 6.47049,
    longitude: 124.95083,
    coordinatesVerified: true,
  },
  {
    id: "T4",
    number: 4,
    river: "Taplan",
    location: "Bridge, Brgy. Buto",
    municipality: "Tampakan, South Cotabato",
    latitude: 6.47052,
    longitude: 124.96154,
    coordinatesVerified: true,
  },
  {
    id: "T5",
    number: 5,
    river: "Taplan",
    location: "Overflow Bridge, Brgy. Liberty",
    municipality: "Tampakan, South Cotabato",
    latitude: 6.45473,
    longitude: 124.97796,
    coordinatesVerified: true,
  },
  {
    id: "T6",
    number: 6,
    river: "Taplan",
    location: "NIA Dam, Brgy. Lampitak",
    municipality: "Tampakan, South Cotabato",
    latitude: 6.44644,
    longitude: 124.98227,
    coordinatesVerified: true,
  },
  {
    id: "S1",
    number: 1,
    river: "Silway",
    location: "Station 1 (S1)",
    municipality: "South Cotabato / General Santos City",
    latitude: null,
    longitude: null,
    coordinatesVerified: false,
  },
  {
    id: "S2",
    number: 2,
    river: "Silway",
    location: "Station 2 (S2)",
    municipality: "South Cotabato / General Santos City",
    latitude: null,
    longitude: null,
    coordinatesVerified: false,
  },
  {
    id: "S3",
    number: 3,
    river: "Silway",
    location: "Station 3 (S3)",
    municipality: "South Cotabato / General Santos City",
    latitude: null,
    longitude: null,
    coordinatesVerified: false,
  },
  {
    id: "S4",
    number: 4,
    river: "Silway",
    location: "Station 4 (S4)",
    municipality: "South Cotabato / General Santos City",
    latitude: null,
    longitude: null,
    coordinatesVerified: false,
  },
  {
    id: "S5",
    number: 5,
    river: "Silway",
    location: "Station 5 (S5)",
    municipality: "South Cotabato / General Santos City",
    latitude: null,
    longitude: null,
    coordinatesVerified: false,
  },
  {
    id: "S6",
    number: 6,
    river: "Silway",
    location: "Station 6 (S6)",
    municipality: "South Cotabato / General Santos City",
    latitude: null,
    longitude: null,
    coordinatesVerified: false,
  },
];

export const RIVER_DETAILS: Record<
  River,
  { label: string; municipality: string; description: string }
> = {
  Kematu: {
    label: "Kematu River",
    municipality: "T'boli, South Cotabato",
    description:
      "A 6-station monitoring network in T'boli, South Cotabato, following the Kematu sub-basin.",
  },
  Taplan: {
    label: "Taplan River",
    municipality: "Tampakan & Koronadal City, South Cotabato",
    description:
      "A 6-station monitoring network crossing Tampakan and Koronadal City, with verified upstream-to-downstream connections from T6 to T1.",
  },
  Silway: {
    label: "Silway River",
    municipality: "South Cotabato & General Santos City",
    description:
      "A 6-station monitoring network with historical records. Original station coordinates remain pending confirmation, so no map pins are plotted.",
  },
};

export function getStation(id: string): Station | undefined {
  return STATIONS.find((station) => station.id === id);
}

export function getStations(river: River | "All Rivers"): Station[] {
  return river === "All Rivers"
    ? STATIONS
    : STATIONS.filter((station) => station.river === river);
}

export const STATIONS_BY_RIVER: Record<River, Station[]> = {
  Kematu: STATIONS.filter((station) => station.river === "Kematu"),
  Taplan: STATIONS.filter((station) => station.river === "Taplan"),
  Silway: STATIONS.filter((station) => station.river === "Silway"),
};
