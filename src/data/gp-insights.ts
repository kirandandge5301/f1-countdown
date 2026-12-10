export interface RaceInsight {
  meetingName: string;
  circuit: string;
  historical: string;
  record: string;
  trivia: string;
}

// Stable reference facts, keyed by race name. "Record" is the official race lap
// record (set in a race, not qualifying) as of the end of the 2026 season.
// Sources are listed in PROJECT_STATUS.md.
export const RACE_INSIGHTS: Record<string, RaceInsight> = {
  'Bahrain Grand Prix': {
    meetingName: 'Bahrain Grand Prix',
    circuit: `Bahrain International Circuit in Sakhir opened in 2004. The 5.412 km Grand Prix layout, designed by Hermann Tilke, has 15 corners.`,
    historical: `The 2004 Bahrain Grand Prix was the first Formula One race in the Middle East. Michael Schumacher won it for Ferrari.`,
    record: `Pedro de la Rosa holds the race lap record of 1:31.447, set for McLaren in 2005.`,
    trivia: `The race first ran under floodlights in 2014, its tenth year at the circuit. In 2020 the short Outer layout hosted a second race, the Sakhir Grand Prix.`,
  },
  'Saudi Arabian Grand Prix': {
    meetingName: 'Saudi Arabian Grand Prix',
    circuit: `Jeddah Corniche Circuit is a street track along the Red Sea coast. Its 27 corners are the most of any track on the calendar.`,
    historical: `Saudi Arabia hosted its first Grand Prix in December 2021. Lewis Hamilton won it for Mercedes.`,
    record: `Lewis Hamilton set the race lap record of 1:30.734 in that first race in 2021.`,
    trivia: `The track was designed by Carsten Tilke, who also designed the Las Vegas Strip Circuit. Only Spa and Las Vegas have longer laps on the calendar.`,
  },
  'Australian Grand Prix': {
    meetingName: 'Australian Grand Prix',
    circuit: `Albert Park Circuit runs around Albert Park Lake in Melbourne. The track is made of normally public roads, and its run-off areas are rebuilt every year.`,
    historical: `Albert Park first hosted the Australian Grand Prix in 1996, and Damon Hill won that race for Williams. The park had also held races in the 1950s.`,
    record: `Charles Leclerc holds the race lap record of 1:19.813, set for Ferrari in 2024.`,
    trivia: `The current layout dates from 2021. On the old one, the lap record was Michael Schumacher's 1:24.125 from 2004.`,
  },
  'Chinese Grand Prix': {
    meetingName: 'Chinese Grand Prix',
    circuit: `Shanghai International Circuit is in Jiading, Shanghai, and was designed by Hermann Tilke. The lap has two "snail" sections of tightening corners, starting with Turns 1 to 4.`,
    historical: `China's first Grand Prix was held here in 2004 and won by Rubens Barrichello for Ferrari. After a break from 2020 to 2023, the race returned in 2024.`,
    record: `Michael Schumacher's 1:32.238 from 2004, the circuit's first year, is still the race lap record.`,
    trivia: `The circuit has room for 200,000 spectators. It has also hosted Formula E's Shanghai ePrix since 2024.`,
  },
  'Japanese Grand Prix': {
    meetingName: 'Japanese Grand Prix',
    circuit: `Suzuka was built by Honda as a test track and opened in 1962. Dutch designer John Hugenholtz gave it its figure-of-eight layout.`,
    historical: `Suzuka first hosted the Japanese Grand Prix in 1987, won by Gerhard Berger for Ferrari. The 1988, 1989, 1990 and 1991 world titles were all decided here.`,
    record: `Kimi Antonelli set the race lap record of 1:30.965 for Mercedes in 2025.`,
    trivia: `It is the only FIA Grade 1 track with a figure-of-eight layout. The circuit is run by a Honda subsidiary.`,
  },
  'Miami Grand Prix': {
    meetingName: 'Miami Grand Prix',
    circuit: `Miami International Autodrome is a purpose-built temporary track around Hard Rock Stadium in Miami Gardens. It was designed by Apex Circuit Design.`,
    historical: `The Miami Grand Prix joined the calendar in 2022, and Max Verstappen won the first race for Red Bull.`,
    record: `Max Verstappen set the race lap record of 1:29.708 in 2023.`,
    trivia: `Formula E uses a modified layout of the circuit for its Miami ePrix, starting with the 2025–26 season.`,
  },
  'Monaco Grand Prix': {
    meetingName: 'Monaco Grand Prix',
    circuit: `The Circuit de Monaco is the most iconic street circuit in the world. The tight 3.337 km layout winds through the streets of Monte Carlo.`,
    historical: `Monaco has hosted the Grand Prix since 1929. Ayrton Senna holds the record for most wins at Monaco with 6 victories.`,
    record: `Lewis Hamilton holds the race lap record of 1:12.909, set for Mercedes in 2021.`,
    trivia: `Monaco is one of the three races of motorsport's Triple Crown. Graham Hill was known as "Mr. Monaco" for his five wins here in the 1960s.`,
  },
  'Canadian Grand Prix': {
    meetingName: 'Canadian Grand Prix',
    circuit: `Circuit Gilles Villeneuve is on Notre Dame Island in Montreal, most of which was built up for the Expo 67 world's fair.`,
    historical: `The circuit first hosted the Canadian Grand Prix in 1978, and Gilles Villeneuve won it for Ferrari. It took his name after his death in 1982.`,
    record: `Valtteri Bottas holds the race lap record of 1:13.078, set for Mercedes in 2019.`,
    trivia: `Next door, Saint Helen's Island held the Expo 67 fairgrounds, and the fair's Biosphere still stands there.`,
  },
  'Portuguese Grand Prix': {
    meetingName: 'Portuguese Grand Prix',
    circuit: `The Algarve International Circuit, also called Portimão, was designed by Ricardo Pina and opened in 2008. The complex also includes a karting track and a hotel.`,
    historical: `Formula One first raced here in 2020, when the pandemic reshaped the calendar. Lewis Hamilton won, passing Michael Schumacher's record with his 92nd Grand Prix victory.`,
    record: `Lewis Hamilton set the race lap record of 1:18.750 for Mercedes in that 2020 race.`,
    trivia: `Hamilton won both Formula One races here, in 2020 and 2021. The circuit also hosts MotoGP's Portuguese Grand Prix.`,
  },
  'Austrian Grand Prix': {
    meetingName: 'Austrian Grand Prix',
    circuit: `Red Bull Ring in Spielberg, Styria, is a short, fast 4.326 km circuit. Its 10 corners are the fewest on the calendar.`,
    historical: `It opened in 1969 as the Österreichring and was later rebuilt as the A1-Ring. Red Bull's Dietrich Mateschitz bought and rebuilt it again, and Formula One returned in 2014.`,
    record: `Oscar Piastri set the race lap record of 1:07.924 for McLaren in 2025, on the current layout.`,
    trivia: `In 2020 and 2021 it hosted two races a year: the Austrian and the Styrian Grand Prix.`,
  },
  'British Grand Prix': {
    meetingName: 'British Grand Prix',
    circuit: `Silverstone Circuit is a fast 5.891 km track featuring some of F1's most demanding corners. Located in Northamptonshire, it's steeped in history.`,
    historical: `Silverstone hosted the first-ever World Championship race, the 1950 British Grand Prix. It has been the race's permanent home since 1987.`,
    record: `Max Verstappen holds the race lap record of 1:27.097, set for Red Bull in 2020.`,
    trivia: `Silverstone was built on RAF Silverstone, a wartime bomber station. Its three runways still lie inside the track's outline.`,
  },
  'Hungarian Grand Prix': {
    meetingName: 'Hungarian Grand Prix',
    circuit: `Hungaroring is a tight, technical 4.381 km circuit in Mogyoród, near Budapest.`,
    historical: `In 1986 the Hungaroring hosted the first Formula One race behind the Iron Curtain. Nelson Piquet won it for Williams.`,
    record: `Lewis Hamilton holds the race lap record of 1:16.627, set for Mercedes in 2020.`,
    trivia: `It was built in eight months, faster than any other Formula One circuit. Bernie Ecclestone had first wanted a race in the Soviet Union.`,
  },
  'Belgian Grand Prix': {
    meetingName: 'Belgian Grand Prix',
    circuit: `Circuit de Spa-Francorchamps is located in the Ardennes forest. At 7.004 km, it's one of F1's longest and most challenging circuits.`,
    historical: `Spa held its first Grand Prix in 1925 and was part of Formula One's first season in 1950. It has hosted the race every year since 1985, except 2003 and 2006.`,
    record: `Sergio Pérez set the race lap record of 1:44.701 for Red Bull in 2024.`,
    trivia: `Until 1978 a lap used public roads and was about 14 km long. The Eau Rouge creek was the Belgian-German border until 1920.`,
  },
  'Dutch Grand Prix': {
    meetingName: 'Dutch Grand Prix',
    circuit: `Circuit Zandvoort is a 4.259 km track located near Amsterdam on the Dutch coast. The track features banked corners and close racing.`,
    historical: `Zandvoort first hosted F1 in 1952 and returned in 2021 after a 35-year absence. The 2021 return coincided with Max Verstappen's rise to dominance.`,
    record: `Lewis Hamilton holds the race lap record of 1:11.097, set in 2021. The banked corners create unique racing dynamics.`,
    trivia: `Zandvoort's banking creates unique forces on drivers and equipment. The circuit is famous for the passionate Orange Army of F1 fans.`,
  },
  'Italian Grand Prix': {
    meetingName: 'Italian Grand Prix',
    circuit: `Autodromo Nazionale di Monza, north of Milan, is known as the "Temple of Speed" for its long straights and high-speed corners.`,
    historical: `Built in 1922, Monza is the oldest purpose-built circuit in mainland Europe. It has hosted the Italian Grand Prix every year since 1949, except 1980.`,
    record: `Lando Norris set the race lap record of 1:20.901 for McLaren in 2025, an average of almost 258 km/h.`,
    trivia: `The fast final corner, once the Parabolica, is now called Curva Alboreto. The site also holds an old banked oval, restored in the 2010s.`,
  },
  'Spanish Grand Prix': {
    meetingName: 'Spanish Grand Prix',
    circuit: `Madring is a hybrid circuit around Madrid's IFEMA exhibition centre, designed by Jarno Zaffelli. It has room for 110,000 spectators.`,
    historical: `The Spanish Grand Prix moved here in 2026 from Barcelona, its home since 1991. It was Madrid's first Grand Prix since Jarama in 1981.`,
    record: `George Russell set the first race lap record, 1:35.587, at the inaugural race in 2026.`,
    trivia: `The lap includes La Monumental, a long banked corner. Madring is the seventh Spanish venue to host Formula One.`,
  },
  'Azerbaijan Grand Prix': {
    meetingName: 'Azerbaijan Grand Prix',
    circuit: `Baku City Circuit is a 6.003 km street track through the capital city. Beside the Old City it narrows to just 7.6 m on an uphill section.`,
    historical: `Baku's first race, in 2016, was called the European Grand Prix and won by Nico Rosberg. It became the Azerbaijan Grand Prix in 2017.`,
    record: `Charles Leclerc holds the race lap record of 1:43.009, set for Ferrari in 2019.`,
    trivia: `The lap passes the Palace of the Shirvanshahs and the Maiden Tower, then a 2.2 km stretch along Neftchilar Avenue.`,
  },
  'Turkish Grand Prix': {
    meetingName: 'Turkish Grand Prix',
    circuit: `Istanbul Park was designed by Hermann Tilke and opened in 2005. It runs anti-clockwise, which loads drivers' necks the opposite way to most tracks.`,
    historical: `Turkey hosted Formula One from 2005 to 2011 and again in 2020 and 2021. In 2020 Lewis Hamilton won here to clinch his seventh world title.`,
    record: `Juan Pablo Montoya set the race lap record of 1:24.770 for McLaren in 2005.`,
    trivia: `Turn 8 is a fast left-hander with four apexes, nicknamed "Diabolica" by some.`,
  },
  'Singapore Grand Prix': {
    meetingName: 'Singapore Grand Prix',
    circuit: `Marina Bay Street Circuit winds through Singapore's harbourside streets. Its current 4.927 km layout was introduced in 2025.`,
    historical: `The 2008 Singapore Grand Prix was Formula One's first night race. Fernando Alonso won it for Renault.`,
    record: `Lewis Hamilton set the race lap record of 1:33.808 for Ferrari in 2025, on the current layout.`,
    trivia: `Every Singapore race had at least one safety car until the streak ended in 2024: 24 deployments in 17 races.`,
  },
  'United States Grand Prix': {
    meetingName: 'United States Grand Prix',
    circuit: `Circuit of the Americas, near Austin, was the first track in the US purpose-built for Formula One. Tavo Hellmund and Kevin Schwantz conceived it with Hermann Tilke.`,
    historical: `COTA first hosted the United States Grand Prix in 2012, and Lewis Hamilton won it for McLaren.`,
    record: `Charles Leclerc holds the race lap record of 1:36.169, set for Ferrari in 2019.`,
    trivia: `The circuit also hosts MotoGP, NASCAR and the World Endurance Championship.`,
  },
  'Mexico City Grand Prix': {
    meetingName: 'Mexico City Grand Prix',
    circuit: `Autódromo Hermanos Rodríguez sits inside a public park in south-east Mexico City. It is named after racing brothers Ricardo and Pedro Rodríguez.`,
    historical: `The circuit hosted the Mexican Grand Prix in two earlier periods, the last in 1992, and F1 returned in 2015. Since 2021 the race has been called the Mexico City Grand Prix.`,
    record: `Valtteri Bottas set the race lap record of 1:17.774 for Mercedes in 2021.`,
    trivia: `Near the end of the lap the track runs through the Foro Sol, a baseball stadium built inside the old Peraltada curve.`,
  },
  'Brazilian Grand Prix': {
    meetingName: 'Brazilian Grand Prix',
    circuit: `Interlagos, officially Autódromo José Carlos Pace, opened in São Paulo in 1940. The 4.309 km track runs anti-clockwise.`,
    historical: `Interlagos first hosted the Brazilian Grand Prix in 1973. In 1985 it was renamed after Brazilian driver José Carlos Pace, who died in 1977.`,
    record: `Valtteri Bottas holds the race lap record of 1:10.540, set for Mercedes in 2018.`,
    trivia: `The venue also has a kart track named after Ayrton Senna. Since 2021 the race has been called the São Paulo Grand Prix.`,
  },
  'Las Vegas Grand Prix': {
    meetingName: 'Las Vegas Grand Prix',
    circuit: `The Las Vegas Strip Circuit passes landmarks including the Sphere, Caesars Palace and the Bellagio. It was designed by Carsten Tilke.`,
    historical: `The first Las Vegas Grand Prix ran in November 2023, won by Max Verstappen. F1 had last raced in the city at the 1982 Caesars Palace Grand Prix.`,
    record: `Max Verstappen set the race lap record of 1:33.365 for Red Bull in 2025.`,
    trivia: `Its 6.201 km lap is the second longest on the calendar, after Spa.`,
  },
  'Qatar Grand Prix': {
    meetingName: 'Qatar Grand Prix',
    circuit: `Lusail International Circuit, north of Doha, opened in 2004 and was designed by Hermann Tilke. It has hosted MotoGP since its opening year.`,
    historical: `Qatar's first Grand Prix was in 2021, won by Lewis Hamilton. The race skipped 2022, when Qatar hosted the FIFA World Cup, and returned in 2023.`,
    record: `Lando Norris set the race lap record of 1:22.384 for McLaren in 2024.`,
    trivia: `In 2008 Lusail held MotoGP's first-ever night race, under permanent floodlights added in 2007.`,
  },
  'Abu Dhabi Grand Prix': {
    meetingName: 'Abu Dhabi Grand Prix',
    circuit: `Yas Marina Circuit on Yas Island was designed by Hermann Tilke. Its current layout dates from 2021.`,
    historical: `Abu Dhabi's first Grand Prix, in 2009, was F1's first day-night race, starting at 17:00 with sunset during the race. Sebastian Vettel won it for Red Bull.`,
    record: `Kevin Magnussen set the race lap record of 1:25.637 for Haas in 2024.`,
    trivia: `The pit lane exit dips under the track through a tunnel.`,
  },
};

// OpenF1 (used until Jolpica publishes a season) names two races differently from
// Jolpica. The hero shows whichever name the calendar came with, so both point to
// the same entry. This only looks up our own text; it never links data between APIs.
RACE_INSIGHTS['Mexican Grand Prix'] = RACE_INSIGHTS['Mexico City Grand Prix'];
RACE_INSIGHTS['São Paulo Grand Prix'] = RACE_INSIGHTS['Brazilian Grand Prix'];
