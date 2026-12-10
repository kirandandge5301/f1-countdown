export interface CircuitInfo {
  laps: number;
  length: string;
  distance: string;
  fact?: string;
}

// Stable reference facts, keyed by race name. Laps and distance are from the most
// recent race held there (scheduled distance), lengths are the current layout.
// Sources are listed in PROJECT_STATUS.md.
export const CIRCUIT_INFO: Record<string, CircuitInfo> = {
  "Bahrain Grand Prix": {
    laps: 57,
    length: "5.412 km",
    distance: "308.238 km",
    fact: "5.412 km and 15 corners in the Sakhir desert, designed by Hermann Tilke. Turn 1 is named after Michael Schumacher."
  },

  "Saudi Arabian Grand Prix": {
    laps: 50,
    length: "6.174 km",
    distance: "308.450 km",
    fact: "A 6.174 km street circuit on the Jeddah Corniche beside the Red Sea, with 27 corners."
  },

  "Australian Grand Prix": {
    laps: 58,
    length: "5.278 km",
    distance: "306.124 km",
    fact: "A 5.278 km, 14-corner track around Albert Park Lake in Melbourne, on roads that are public for the rest of the year."
  },

  "Japanese Grand Prix": {
    laps: 53,
    length: "5.807 km",
    distance: "307.471 km",
    fact: "A 5.807 km figure-of-eight: the back straight crosses over the front section on a bridge."
  },

  "Chinese Grand Prix": {
    laps: 56,
    length: "5.451 km",
    distance: "305.066 km",
    fact: "A 5.451 km, 16-corner Hermann Tilke design in Shanghai, with a 1.17 km back straight between Turns 13 and 14."
  },

  "Miami Grand Prix": {
    laps: 57,
    length: "5.412 km",
    distance: "308.326 km",
    fact: "A 5.412 km, 19-corner temporary circuit built around Hard Rock Stadium in Miami Gardens."
  },

  "Canadian Grand Prix": {
    laps: 70,
    length: "4.361 km",
    distance: "305.270 km",
    fact: "A 4.361 km, 14-corner track on Notre Dame Island, a man-made island in the St. Lawrence River."
  },

  "Monaco Grand Prix": {
    laps: 78,
    length: "3.337 km",
    distance: "260.286 km",
    fact: "3.337 km and 19 corners through Monte Carlo and La Condamine, around the harbour."
  },

  "Portuguese Grand Prix": {
    laps: 66,
    length: "4.653 km",
    distance: "306.826 km",
    fact: "A 4.653 km, 15-corner circuit in Portimão, in Portugal's Algarve region."
  },

  "British Grand Prix": {
    laps: 52,
    length: "5.891 km",
    distance: "306.198 km",
    fact: "5.891 km and 18 corners on a former wartime airfield in Northamptonshire."
  },

  "Austrian Grand Prix": {
    laps: 71,
    length: "4.326 km",
    distance: "307.026 km",
    fact: "A 4.326 km lap with only 10 corners, the fewest on the calendar, in Spielberg, Styria."
  },

  "Belgian Grand Prix": {
    laps: 44,
    length: "7.004 km",
    distance: "308.052 km",
    fact: "At 7.004 km, the longest lap on the calendar, through the Ardennes forest."
  },

  "Hungarian Grand Prix": {
    laps: 70,
    length: "4.381 km",
    distance: "306.630 km",
    fact: "A tight 4.381 km, 14-corner track in Mogyoród, just outside Budapest."
  },

  "Italian Grand Prix": {
    laps: 53,
    length: "5.793 km",
    distance: "306.720 km",
    fact: "5.793 km and 11 corners in the royal park of Monza, known as the Temple of Speed."
  },

  "Spanish Grand Prix": {
    laps: 57,
    length: "5.414 km",
    distance: "308.399 km",
    fact: "A 5.414 km, 22-corner circuit around the IFEMA exhibition centre in Madrid."
  },

  "Azerbaijan Grand Prix": {
    laps: 51,
    length: "6.003 km",
    distance: "306.042 km",
    fact: "A 6.003 km, 20-corner street circuit through Baku, starting near Baku Boulevard."
  },

  "Turkish Grand Prix": {
    laps: 58,
    length: "5.338 km",
    distance: "309.396 km",
    fact: "A 5.338 km, 14-corner anti-clockwise track in Istanbul's Tuzla district."
  },

  "Singapore Grand Prix": {
    laps: 62,
    length: "4.927 km",
    distance: "305.337 km",
    fact: "A 4.927 km, 19-corner street circuit around Marina Bay, raced at night."
  },

  "United States Grand Prix": {
    laps: 56,
    length: "5.513 km",
    distance: "308.432 km",
    fact: "A 5.513 km, 20-corner track in Austin, Texas: the first in the US built for Formula One."
  },

  "Mexico City Grand Prix": {
    laps: 71,
    length: "4.304 km",
    distance: "305.584 km",
    fact: "A 4.304 km, 17-corner track in Mexico City's Magdalena Mixhuca sports park."
  },

  "Brazilian Grand Prix": {
    laps: 71,
    length: "4.309 km",
    distance: "305.879 km",
    fact: "A 4.309 km, 15-corner track in São Paulo that runs anti-clockwise."
  },

  "Las Vegas Grand Prix": {
    laps: 50,
    length: "6.201 km",
    distance: "309.958 km",
    fact: "A 6.201 km, 17-corner street circuit along the Las Vegas Strip."
  },

  "Qatar Grand Prix": {
    laps: 57,
    length: "5.419 km",
    distance: "308.611 km",
    fact: "A 5.419 km, 16-corner track north of Doha, edged with artificial grass to keep the sand off."
  },

  "Abu Dhabi Grand Prix": {
    laps: 58,
    length: "5.281 km",
    distance: "306.188 km",
    fact: "A 5.281 km, 16-corner track on Yas Island that passes under the W Abu Dhabi hotel."
  }
};

// OpenF1 (used until Jolpica publishes a season) names two races differently from
// Jolpica. The hero shows whichever name the calendar came with, so both point to
// the same entry. This only looks up our own text; it never links data between APIs.
CIRCUIT_INFO["Mexican Grand Prix"] = CIRCUIT_INFO["Mexico City Grand Prix"];
CIRCUIT_INFO["São Paulo Grand Prix"] = CIRCUIT_INFO["Brazilian Grand Prix"];
