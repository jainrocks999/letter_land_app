export const STORAGE_KEYS = {
  IS_ONBORDING: 'isOnboarding',
  USER_PERFORMANCE: 'userPermance',
  // level the home character (Buddy) is currently standing on
  CHARACTER_LEVEL: 'characterLevel',
  REWARDS: 'rewards',
  SETTINGS: 'settings',
  PROFILES: 'profiles',
  STATS: 'stats',
  PERFORMANCE: {
    LEARNING: 'learning',
    TRACING: 'tracing',
    SEARCHING: 'searching',
    MATCHING: 'matching',
    CHOOSING: 'choosing',
    FILLING: 'filling',
    BUILDING: 'building',
    MATCHING2: 'matching2',
    READING: 'reading',
  },
  IAP_PREMIUM:'iapPremium'
};

export const DEFAULT_ACTIVITIES_PRPOGRESS = {
  learning: 0,
  trancing: 0,
  searching: 0,
  matching: 0,
  choosing: 0,
  filling: 0,
  spelling: 0,
  bingo: 0,
  building: 0,
  matching2: 0,
  reading: 0,
};

export const tracingConstants = {
  VIEW_BOX_WIDTH: 240,
  VIEW_BOX_HEIGHT: 260,
  HIT_RADIUS: 32,
  PROGRESS_LOOKAHEAD: 74,
  COMPLETE_RATIO: 0.94,
  MAX_FORWARD_DISTANCE: 25,
};

export const searchingConstants = {
  ACTIVITY: {
    FIND: 'Find',
    MONSTER: 'Feeding',
    MATCH: 'Match',
  },
  TOTAL_ROUNDS: 15,
};

export const REWARD_POINTS = {
  CORRECT: 2,
  LEARN_LETTER: 1,
  TRACE_LETTER: 3,
  COMBO_EVERY: 5,
  COMBO_BONUS: 5,
  ACTIVITY_COMPLETE: 20,
};

export const VOICE_SPEED_MULTIPLIER = {
  slow: 0.75,
  normal: 1,
  fast: 1.3,
};

export const PROFILE_AVATARS = [
  '🦁',
  '🐼',
  '🦊',
  '🐰',
  '🐸',
  '🐯',
  '🦄',
  '🐨',
  '🐵',
  '🐧',
  '🐙',
  '🦖',
];

export const PROFILE_COLORS = [
  '#ff7b38',
  '#7b61ff',
  '#35c46b',
  '#ff5fa2',
  '#2fa8e0',
  '#ffb300',
];

export const MAX_PROFILES = 6;
