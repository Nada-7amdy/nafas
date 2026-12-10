import { WorldConfig, WorldId } from '../types/game';
import heroBackdropImg from '../assets/images/nafas_hero_backdrop.jpg';
import actionCitadelImg from '../assets/images/world_action_citadel_1796883991005.jpg';
import relaxingGardenImg from '../assets/images/world_relaxing_garden_1796883993801.jpg';
import catCafeImg from '../assets/images/world_cat_cafe_1796883996422.jpg';
import boxingArenaImg from '../assets/images/world_boxing_arena_1796883993837.jpg';
import carRacingImg from '../assets/images/world_car_racing_1796883990244.jpg';

export const HERO_BACKDROP_PATH = heroBackdropImg;

export const WORLDS: Record<WorldId, WorldConfig> = {
  action: {
    id: 'action',
    name: 'Obsidian Citadel',
    scenarioCode: 'Scenario A',
    shortTag: 'Action Adventure',
    category: 'Active Release · Energy',
    emotionalPurpose:
      'Channel tension into agile, non-graphic heroic movement, combo slashes, and obstacle mastery.',
    controlsHint: 'WASD Move · Space / Click Slash · Shift Dash · Esc Pause',
    accentHex: '#f59e0b',
    secondaryHex: '#fb7185',
    bgDarkHex: '#0f0c14',
    keyArtPath: actionCitadelImg,
    defaultExperience: {
      gameTitle: 'Your Story: The Forgotten Hero',
      heroName: 'Vael',
      heroRole: 'Citadel Strider',
      worldSetting:
        'Floating obsidian bridges suspended above ember clouds where ancient runes awaken beneath every stride.',
      openingNarrative:
        'When the noise of the day grows too heavy, the Citadel opens its gates. Step onto the glowing stone, shatter the shadow drones blocking your path, and reclaim your momentum.',
      companionOrRival: 'The Iron Arbiter — a relentless sentinel guarding the upper crest',
      missions: [
        'Shatter 12 Shadow Drones with energy slashes',
        'Build a 5x uninterrupted strike combo',
        'Dash cleanly past 4 incoming sentinel bursts',
      ],
      themeAccentHex: '#f59e0b',
      safetyNote: '',
    },
  },
  garden: {
    id: 'garden',
    name: 'Sunlit Sanctuary',
    scenarioCode: 'Scenario B',
    shortTag: 'Relaxing Garden',
    category: 'Unwind · Botanical Craft',
    emotionalPurpose:
      'Slow the tempo with sunlit gardening, soft watering ripples, butterflies, and unhurried visual blooming.',
    controlsHint: 'Click Plot Plant / Water · 1-4 Tools · Space Sunbeam · Esc Pause',
    accentHex: '#34d399',
    secondaryHex: '#fbbf24',
    bgDarkHex: '#131d19',
    keyArtPath: relaxingGardenImg,
    defaultExperience: {
      gameTitle: 'Golden Hour Terrace',
      heroName: 'Rowan',
      heroRole: 'Sanctuary Gardener',
      worldSetting:
        'A warm hillside stone terrace bathed in late afternoon sunbeams, lavender breezes, and drifting swallowtail butterflies.',
      openingNarrative:
        'Leave the stack of deadlines outside the wooden pergola. Plant fresh seeds along the flagstones, pour cool water, and watch quiet color return plot by plot.',
      companionOrRival: 'Saffron — a curious golden butterfly that visits blooming beds',
      missions: [
        'Plant 6 flowers across the stone terrace',
        'Bloom 4 beds to full golden radiance',
        'Place 2 garden lanterns or fountains to unlock twilight fireflies',
      ],
      themeAccentHex: '#34d399',
      safetyNote: 'A calm creative activity designed for a peaceful break.',
    },
  },
  cat_cafe: {
    id: 'cat_cafe',
    name: 'Whisker Hearth',
    scenarioCode: 'Scenario C',
    shortTag: 'Cozy Cat Café',
    category: 'Comfort · Companionship',
    emotionalPurpose:
      'Enjoy warm, tactile interactions with quirky resident cats, gentle purrs, and cozy café decorating.',
    controlsHint: 'Click Cat Pet · 1-3 Pet / Treat / Brush · D Decorate · Esc Pause',
    accentHex: '#fb923c',
    secondaryHex: '#f472b6',
    bgDarkHex: '#1c1512',
    keyArtPath: catCafeImg,
    defaultExperience: {
      gameTitle: 'Tea & Sunbeams at Whisker Hearth',
      heroName: 'Milo',
      heroRole: 'Café Host',
      worldSetting:
        'Honey-oak bookshelves, steaming matcha cups, knitted window cushions, and five expressive cats each with their own favorite routine.',
      openingNarrative:
        'The afternoon bell chimes as sunlight stretches across the wooden floorboards. Pour a warm cup, greet Mochi and Espresso, and fill the lounge with contented purrs.',
      companionOrRival: 'Mochi — a sleepy calico who loves chin scratches and salmon nibbles',
      missions: [
        'Raise 3 cats to full Purr Harmony',
        'Serve 4 artisan treats or brush sessions',
        'Decorate the café lounge with 2 cozy upgrades',
      ],
      themeAccentHex: '#fb923c',
      safetyNote: '',
    },
  },
  boutique: {
    id: 'boutique',
    name: 'Atelier Prism',
    scenarioCode: 'Scenario D',
    shortTag: 'Virtual Style Studio',
    category: 'Creativity · Expression',
    emotionalPurpose:
      'Spark lighthearted self-expression by curating silhouettes, palettes, accessories, and runway lighting.',
    controlsHint: 'Click Pieces Style · Space Runway Pose · R Shuffle · Esc Pause',
    accentHex: '#e879f9',
    secondaryHex: '#38bdf8',
    bgDarkHex: '#14111d',
    defaultExperience: {
      gameTitle: 'Spotlight at Atelier Prism',
      heroName: 'Sora',
      heroRole: 'Creative Director',
      worldSetting:
        'A glass-walled flagship atelier filled with luminous racks, metallic mirrors, and programmable runway spotlights.',
      openingNarrative:
        'Today calls for fresh color and playful reinvention. Mix silhouettes, dial in unexpected palettes, and walk your custom look under the studio lights.',
      companionOrRival: 'Celeste — the avant-garde curator scoring your runway theme',
      missions: [
        'Complete all 3 themed styling briefs',
        'Match a 90%+ palette harmony look',
        'Unlock and showcase a signature runway accessory',
      ],
      themeAccentHex: '#e879f9',
      safetyNote: '',
    },
  },
  space: {
    id: 'space',
    name: 'Astral Drift',
    scenarioCode: 'Scenario E',
    shortTag: 'Space Exploration',
    category: 'Wonder · Sci-Fi Odyssey',
    emotionalPurpose:
      'Feed curiosity and wanderlust across uncharted star clusters, orbital scans, and cosmic beacon puzzles.',
    controlsHint: 'WASD / Arrows Thrust · Space Scan Pulse · Shift Warp · Esc Pause',
    accentHex: '#38bdf8',
    secondaryHex: '#a78bfa',
    bgDarkHex: '#070b18',
    defaultExperience: {
      gameTitle: 'Voyage Beyond the Amber Rim',
      heroName: 'Captain Lyra',
      heroRole: 'Starlight Cartographer',
      worldSetting:
        'An open parallax nebula scattered with ringed ice moons, crystalline asteroid belts, and dormant relay beacons.',
      openingNarrative:
        'Sensors pick up an uncharted constellation singing on an old frequency. Fire your thrusters, chart mysterious planets, and awaken the ancient star beacons.',
      companionOrRival: 'ORION-7 — an inquisitive onboard astrogation AI',
      missions: [
        'Scan 4 uncharted planets in orbit',
        'Activate 2 ancient signal beacons',
        'Collect 10 starlight data shards without hull breach',
      ],
      themeAccentHex: '#38bdf8',
      safetyNote: '',
    },
  },
  deep_sea: {
    id: 'deep_sea',
    name: 'Abyssal Glow',
    scenarioCode: 'Scenario F',
    shortTag: 'Deep-Sea Discovery',
    category: 'Mystery · Atmospheric Dive',
    emotionalPurpose:
      'Immerse in quiet wonder among bioluminescent reefs, sonar echoes, gentle manta rays, and sunken treasures.',
    controlsHint: 'WASD / Arrows Swim · Space Sonar Ping · E / Proximity Collect · Esc Pause',
    accentHex: '#2dd4bf',
    secondaryHex: '#60a5fa',
    bgDarkHex: '#04121d',
    defaultExperience: {
      gameTitle: 'Lanterns of the Sunken Arch',
      heroName: 'Nadia',
      heroRole: 'Bathysphere Explorer',
      worldSetting:
        'Twilight cobalt trenches illuminated by pulsing jellyfish canopies, thermal vents, and ancient coral vaults.',
      openingNarrative:
        'Descend beneath the choppy surface into hush and radiance. Send out your sonar ripple to reveal hidden relics sleeping in the velvet blue.',
      companionOrRival: 'Luma — a giant bioluminescent manta gliding beside your hull',
      missions: [
        'Reveal hidden relics with 3 sonar pings',
        'Recover 5 sunken treasures from the abyssal floor',
        'Photograph or glide beside 4 glowing marine creatures',
      ],
      themeAccentHex: '#2dd4bf',
      safetyNote: '',
    },
  },
  boxing: {
    id: 'boxing',
    name: 'Iron Ring',
    scenarioCode: 'Scenario G',
    shortTag: 'Championship Boxing',
    category: 'Energy · Competitive Sport',
    emotionalPurpose:
      'Focus raw energy into crisp footwork, timed dodges, stylized punches, and cinematic slow-motion counters.',
    controlsHint: 'J / Left Jab · K / Right Hook · Space Uppercut · A/D Dodge · S Guard',
    accentHex: '#ef4444',
    secondaryHex: '#f59e0b',
    bgDarkHex: '#150d0e',
    keyArtPath: boxingArenaImg,
    featuredInTrailer: true,
    defaultExperience: {
      gameTitle: 'Lights Under the Iron Ring',
      heroName: 'Devon "Pulse"',
      heroRole: 'Challenger',
      worldSetting:
        'Warm tungsten spotlights cutting through arena haze above a crisp championship ring where rhythm beats brute force.',
      openingNarrative:
        'Lace up, choose your corner colors, and step under the lights. Read your opponent’s windup glow, slip the hook, and answer with a clean counter combo.',
      companionOrRival: 'Titan Vance — a methodical counter-punching AI rival',
      missions: [
        'Land 10 clean punches past the opponent guard',
        'Slip 3 telegraphed power swings with a timely dodge',
        'Win the bout or score a slow-motion counter knockdown',
      ],
      themeAccentHex: '#ef4444',
      safetyNote: 'Stylized, non-graphic fictional sports competition.',
    },
  },
  racing: {
    id: 'racing',
    name: 'Neon Horizon',
    scenarioCode: 'Scenario H',
    shortTag: 'High-Speed Car Racing',
    category: 'Speed · Urban Thrill',
    emotionalPurpose:
      'Experience pure kinetic flow with sweeping night highways, nitro drift boosts, and thrilling overtakes.',
    controlsHint: 'A/D or Arrows Steer · W Accelerate · Space Nitro Drift · Esc Pause',
    accentHex: '#06b6d4',
    secondaryHex: '#f59e0b',
    bgDarkHex: '#070e1a',
    keyArtPath: carRacingImg,
    featuredInTrailer: true,
    defaultExperience: {
      gameTitle: 'Midnight Apex: Coastal Express',
      heroName: 'Kairo',
      heroRole: 'Apex Driver',
      worldSetting:
        'An elevated coastal night expressway shimmering with warm amber lamps, rain-slicked tarmac, and electric skyline reflections.',
      openingNarrative:
        'The horizon opens wide ahead of your hood. Dial in your custom chassis paint, thread through rival racers at 290 km/h, and fire nitro out of every sweeping apex.',
      companionOrRival: 'Valkyrie GT — the undefeated midnight pace-setter ahead of you',
      missions: [
        'Overtake 8 rival racers cleanly on the highway',
        'Pass through 5 luminous speed gates',
        'Reach the finish skyline before the checkpoint clock runs out',
      ],
      themeAccentHex: '#06b6d4',
      safetyNote: '',
    },
  },
};

export const WORLD_LIST: WorldConfig[] = [
  WORLDS.action,
  WORLDS.garden,
  WORLDS.cat_cafe,
  WORLDS.boutique,
  WORLDS.space,
  WORLDS.deep_sea,
  WORLDS.boxing,
  WORLDS.racing,
];

export const SAMPLE_STORY_STARTERS = [
  {
    label: 'Unfair day & frustrated',
    text: 'I had a really frustrating day. Someone took credit for my work unfairly, and I just want an exciting adventure where I feel in control again.',
  },
  {
    label: 'Overwhelmed by studying',
    text: 'I have been studying nonstop all week and my head feels completely overloaded. I just want somewhere quiet, sunny, and gentle to breathe for ten minutes.',
  },
  {
    label: 'High energy & competitive',
    text: 'I am buzzing with restless energy after a long day at my desk and I love competitive sports. Put me in a boxing ring under the lights!',
  },
  {
    label: 'Craving speed at midnight',
    text: 'I feel stuck in routine and want pure adrenaline, fast cars, neon night highways, and the thrill of drifting past rivals.',
  },
  {
    label: 'Missing cozy cat company',
    text: 'Today felt a little lonely and rainy. I adore cats and warm coffee shops—give me something comforting and adorable.',
  },
  {
    label: 'Curious & adventurous',
    text: 'I have been daydreaming about sci-fi mysteries and exploring uncharted galaxies far beyond everyday life.',
  },
];

export const MOOD_OPTIONS = [
  { id: 'frustrated', label: 'Frustrated & tense' },
  { id: 'stressed', label: 'Stressed & overloaded' },
  { id: 'sad', label: 'Low & disappointed' },
  { id: 'excited', label: 'Energized & upbeat' },
  { id: 'bored', label: 'Bored & restless' },
  { id: 'lonely', label: 'Seeking comfort' },
  { id: 'curious', label: 'Curious & adventurous' },
  { id: 'peaceful', label: 'Calm & reflective' },
];
