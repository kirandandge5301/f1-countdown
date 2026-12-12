// Broadcaster cards for "How to watch". Editorial data, not live: TV rights change between seasons.
// Last checked 12 Dec 2026 against these sources:
// - Formula 1 "Country by Country" broadcaster page (2026 season)
// - US: Apple newsroom, Oct 2025 (Apple exclusive US rights from 2026, F1 TV Premium included with Apple TV)
// - UK and Ireland, Italy: Formula 1 article, 6 May 2026 (Sky UK and Ireland to 2034, Sky Italia to 2032, TV8 free-to-air)
// - Canada: Bell Media release, 4 Mar 2026 (TSN in English, RDS in French)
// - Brazil: Sportcal, 14 Jul 2025 (Globo exclusive 2026 to 2028, replacing Band)
// - Japan: Blackbook Motorsport, 8 Dec 2025 (Fuji TV exclusive 2026 to 2030, DAZN ends, F1 TV available)
// Not confirmed by any source: which countries F1 TV Pro is sold in (FR, DE, BR cards), and India and Canada deal terms beyond 2026.

export interface Broadcaster {
  name: string;
  description: string;
  region: string;
  variant: 'red' | 'dark';
  icon: 'globe' | 'tv';
  href: string;
}

export interface CountryBroadcasters {
  primary: Broadcaster;
  secondary: Broadcaster;
}

export const BROADCASTERS: Record<string, CountryBroadcasters> = {
  IN: {
    primary: {
      name: 'F1 TV Pro',
      description: 'The official Formula 1 streaming service. Every practice, qualifying, sprint and race — plus team radio, onboard cameras and live timing.',
      region: 'WORLDWIDE \u00b7 OFFICIAL',
      variant: 'red',
      icon: 'globe',
      href: 'https://f1tv.formula1.com/'
    },
    secondary: {
      name: 'FanCode',
      description: 'Official Formula 1 broadcast partner in India, with live coverage of every session.',
      region: 'INDIA',
      variant: 'dark',
      icon: 'tv',
      href: 'https://www.fancode.com/'
    }
  },
  GB: {
    primary: {
      name: 'Sky Sports F1',
      description: 'The home of Formula 1 in the UK with full race weekend coverage.',
      region: 'UNITED KINGDOM \u00b7 IRELAND',
      variant: 'dark',
      icon: 'tv',
      href: 'https://www.skysports.com/f1'
    },
    secondary: {
      name: 'Channel 4',
      description: 'Free-to-air highlights of every Grand Prix, with the British Grand Prix shown live.',
      region: 'UNITED KINGDOM \u00b7 FREE',
      variant: 'dark',
      icon: 'tv',
      href: 'https://www.channel4.com/'
    }
  },
  US: {
    primary: {
      name: 'Apple TV',
      description: 'The exclusive home of Formula 1 in the US. Select races and every practice session are free in the Apple TV app.',
      region: 'UNITED STATES',
      variant: 'dark',
      icon: 'tv',
      href: 'https://tv.apple.com/'
    },
    secondary: {
      name: 'F1 TV Premium',
      description: 'Included at no extra cost with an Apple TV subscription in the US.',
      region: 'UNITED STATES \u00b7 OFFICIAL',
      variant: 'red',
      icon: 'globe',
      href: 'https://f1tv.formula1.com/'
    }
  },
  FR: {
    primary: {
      name: 'Canal+',
      description: 'Full coverage of the F1 season with French commentary and exclusive content.',
      region: 'FRANCE',
      variant: 'dark',
      icon: 'tv',
      href: 'https://www.canalplus.com/'
    },
    secondary: {
      name: 'F1 TV Pro',
      description: 'The official Formula 1 streaming service. Every practice, qualifying, sprint and race.',
      region: 'WORLDWIDE \u00b7 OFFICIAL',
      variant: 'red',
      icon: 'globe',
      href: 'https://f1tv.formula1.com/'
    }
  },
  DE: {
    primary: {
      name: 'Sky Sport F1',
      description: 'Comprehensive F1 coverage in Germany with expert analysis and German commentary.',
      region: 'GERMANY',
      variant: 'dark',
      icon: 'tv',
      href: 'https://www.sky.de/sport/formel-1'
    },
    secondary: {
      name: 'F1 TV Pro',
      description: 'The official Formula 1 streaming service. Every practice, qualifying, sprint and race.',
      region: 'WORLDWIDE \u00b7 OFFICIAL',
      variant: 'red',
      icon: 'globe',
      href: 'https://f1tv.formula1.com/'
    }
  },
  AU: {
    primary: {
      name: 'Fox Sports',
      description: 'Full F1 race weekend coverage across Australia with local commentary team.',
      region: 'AUSTRALIA',
      variant: 'dark',
      icon: 'tv',
      href: 'https://www.foxtel.com.au/'
    },
    secondary: {
      name: 'Kayo Sports',
      description: 'Stream every F1 session live and on-demand with Kayo Sports.',
      region: 'AUSTRALIA \u00b7 STREAMING',
      variant: 'dark',
      icon: 'tv',
      href: 'https://www.kayosports.com.au/'
    }
  },
  CA: {
    primary: {
      name: 'TSN',
      description: 'English-language coverage of the F1 season in Canada, with streaming on TSN+.',
      region: 'CANADA',
      variant: 'dark',
      icon: 'tv',
      href: 'https://www.tsn.ca/'
    },
    secondary: {
      name: 'RDS',
      description: 'French-language coverage of all F1 sessions for Quebec and French Canada.',
      region: 'CANADA \u00b7 FRAN\u00c7AIS',
      variant: 'dark',
      icon: 'tv',
      href: 'https://www.rds.ca/'
    }
  },
  BR: {
    primary: {
      name: 'Globo',
      description: 'The home of F1 in Brazil from 2026 to 2028, on TV Globo, Sportv and Globoplay.',
      region: 'BRAZIL',
      variant: 'dark',
      icon: 'tv',
      href: 'https://globoplay.globo.com/'
    },
    secondary: {
      name: 'F1 TV Pro',
      description: 'The official Formula 1 streaming service. Every practice, qualifying, sprint and race.',
      region: 'WORLDWIDE \u00b7 OFFICIAL',
      variant: 'red',
      icon: 'globe',
      href: 'https://f1tv.formula1.com/'
    }
  },
  JP: {
    primary: {
      name: 'Fuji TV',
      description: 'The exclusive home of F1 in Japan from 2026 to 2030, on its pay channels and the FOD streaming service.',
      region: 'JAPAN',
      variant: 'dark',
      icon: 'tv',
      href: 'https://www.fujitv.com/'
    },
    secondary: {
      name: 'F1 TV Pro',
      description: 'The official Formula 1 streaming service, available in Japan from 2026.',
      region: 'JAPAN \u00b7 OFFICIAL',
      variant: 'red',
      icon: 'globe',
      href: 'https://f1tv.formula1.com/'
    }
  },
  IT: {
    primary: {
      name: 'Sky Sport F1',
      description: 'Complete F1 coverage in Italy with Italian commentary.',
      region: 'ITALY',
      variant: 'dark',
      icon: 'tv',
      href: 'https://www.sky.it/sport/formula-1'
    },
    secondary: {
      name: 'TV8',
      description: 'Selected F1 races available free-to-air on TV8.',
      region: 'ITALY \u00b7 FREE',
      variant: 'dark',
      icon: 'tv',
      href: 'https://www.tv8.it/'
    }
  }
};

export const COUNTRY_OPTIONS = [
  { code: 'IN', flag: '\ud83c\uddee\ud83c\uddf3', label: 'INDIA' },
  { code: 'GB', flag: '\ud83c\uddec\ud83c\udde7', label: 'UK' },
  { code: 'US', flag: '\ud83c\uddfa\ud83c\uddf8', label: 'USA' },
  { code: 'FR', flag: '\ud83c\uddeb\ud83c\uddf7', label: 'FRANCE' },
  { code: 'DE', flag: '\ud83c\udde9\ud83c\uddea', label: 'GERMANY' },
  { code: 'AU', flag: '\ud83c\udde6\ud83c\uddfa', label: 'AUSTRALIA' },
  { code: 'CA', flag: '\ud83c\udde8\ud83c\udde6', label: 'CANADA' },
  { code: 'BR', flag: '\ud83c\udde7\ud83c\uddf7', label: 'BRAZIL' },
  { code: 'JP', flag: '\ud83c\uddef\ud83c\uddf5', label: 'JAPAN' },
  { code: 'IT', flag: '\ud83c\uddee\ud83c\uddf9', label: 'ITALY' }
];

