export type WorldId =
  | 'action'
  | 'garden'
  | 'cat_cafe'
  | 'boutique'
  | 'space'
  | 'deep_sea'
  | 'boxing'
  | 'racing';

export type GameShellView =
  | 'TITLE'
  | 'STORY_STUDIO'
  | 'WORLD_SELECT'
  | 'PLAYING'
  | 'TRAILER'
  | 'BLUEPRINT'
  | 'THERAPIST';

export type PlayPhase = 'INTRO' | 'PLAYING' | 'PAUSED' | 'SUMMARY';

export interface DetectedMood {
  id: string;
  label: string;
  intensity: 'subtle' | 'moderate' | 'strong' | string;
}

export interface PersonalizedExperience {
  gameTitle: string;
  heroName: string;
  heroRole: string;
  worldSetting: string;
  openingNarrative: string;
  companionOrRival: string;
  missions: string[];
  themeAccentHex: string;
  safetyNote: string;
}

export interface StoryAnalysisResult {
  empathyResponse: string;
  detectedMoods: DetectedMood[];
  detectedInterests: string[];
  recommendedWorldId: WorldId;
  alternativeWorldIds: WorldId[];
  recommendationReason: string;
  personalizedExperience: PersonalizedExperience;
}

export interface WorldConfig {
  id: WorldId;
  name: string;
  scenarioCode: string;
  shortTag: string;
  category: string;
  emotionalPurpose: string;
  controlsHint: string;
  accentHex: string;
  secondaryHex: string;
  bgDarkHex: string;
  keyArtPath?: string;
  featuredInTrailer?: boolean;
  defaultExperience: PersonalizedExperience;
}

export interface GameSessionResult {
  worldId: WorldId;
  score: number;
  durationSec: number;
  missionsCompleted: number;
  totalMissions: number;
  rank: 'S' | 'A' | 'B' | 'C';
  highlights: string[];
  unlockedItem?: string;
  outcome: 'victory' | 'complete' | 'ended';
}

export interface SavedStoryEntry {
  id: string;
  createdAt: string;
  storySnippet: string;
  moodLabels: string[];
  worldId: WorldId;
  gameTitle: string;
  feedback?: 'great' | 'okay' | 'different';
}

export interface WorldProgress {
  bestScore: number;
  plays: number;
  unlocks: string[];
}

export interface ActiveGameProps {
  experience: PersonalizedExperience;
  paused: boolean;
  onHudUpdate: (hud: LiveHudState) => void;
  onFinish: (result: GameSessionResult) => void;
}

export interface LiveHudState {
  primaryLabel: string;
  primaryValue: string;
  secondaryLabel: string;
  secondaryValue: string;
  tertiaryLabel?: string;
  tertiaryValue?: string;
  healthPct?: number;
  healthText?: string;
  missionProgress: boolean[];
  toastMessage?: string;
}
