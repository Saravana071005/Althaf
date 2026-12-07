import fallbackBowlImage from '../assets/chicken-fried-rice-bowl.jpg';

export const FOOD_THEME = {
  background: '#000000',
  secondaryBackground: '#080808',
  gold: '#D6A642',
  amber: '#FFAA32',
  burgundy: '#650D18',
  textPrimary: '#FFFFFF',
  textSecondary: '#C8C8C8',
};

export const FRAME_COUNT = 118;
export const MAX_FRAME_INDEX = FRAME_COUNT - 1; // 117

export const SEQUENCE_CONFIG = {
  basePath: '/frames/transformation',
  manifestUrl: '/frames/transformation/manifest.json',
  frameCount: FRAME_COUNT,
  maxFrameIndex: MAX_FRAME_INDEX,
  width: 1920,
  height: 1080,
  fallbackImage: fallbackBowlImage,
  // First-load essential stride ensures frame 0, key checkpoints, and frame 118 decode cleanly before dismissing loader
  essentialStride: 8,
  desktopBatchSize: 5,
  mobileBatchSize: 3,
};

export function buildFrameUrl(index) {
  const num = String(index + 1).padStart(3, '0');
  return `${SEQUENCE_CONFIG.basePath}/ezgif-frame-${num}.jpg`;
}

export function getFrameIndexFromProgress(scrollProgress) {
  const safeProgress =
    scrollProgress >= 0.995 ? 1 : Math.max(0, Math.min(1, Number(scrollProgress) || 0));
  return Math.max(0, Math.min(MAX_FRAME_INDEX, Math.floor(safeProgress * MAX_FRAME_INDEX)));
}

export const AVAILABILITY_SECTION_COPY = {
  eyebrow: 'Live Kitchen Menu',
  headline: 'Your favourites are ready.',
  paragraph: "Explore our available products and discover today's menu.",
};

export const FINAL_CTA_COPY = {
  eyebrow: 'Experience Altaf',
  headline: 'Bring on the flavour.',
  paragraph: 'Explore the menu. Choose your favourites. Enjoy ALTAF FOOD COURT.',
};
