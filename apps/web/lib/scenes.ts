/**
 * Photography presets. Each "scene" is a framed crop of a real architectural
 * photograph in /public/images, so amenity cards, building tiles and page banners
 * all use actual photography instead of illustrations.
 *
 * To use a dedicated photo for a scene, drop it in /public/images and point `src`
 * at it with `zoom: 1`.
 */
export interface Scene {
  src: string;
  /** Focal point, as CSS object-position / transform-origin. */
  focus: string;
  /** Zoom factor applied around the focal point. */
  zoom: number;
  alt: string;
}

const SOCIETY_PHOTO = '/images/society-hero.jpg';

export const SCENES = {
  hero: { src: SOCIETY_PHOTO, focus: '50% 45%', zoom: 1, alt: 'Residential towers at dusk around a landscaped pool deck' },
  skyline: { src: SOCIETY_PHOTO, focus: '50% 18%', zoom: 1.15, alt: 'Evening sky over the residential towers' },
  pool: { src: SOCIETY_PHOTO, focus: '58% 80%', zoom: 1.9, alt: 'Lit swimming pool and deck' },
  clubhouse: { src: SOCIETY_PHOTO, focus: '66% 66%', zoom: 2.3, alt: 'Clubhouse pavilion beside the pool' },
  garden: { src: SOCIETY_PHOTO, focus: '18% 82%', zoom: 1.9, alt: 'Landscaped gardens and walkways' },
  towerA: { src: SOCIETY_PHOTO, focus: '14% 45%', zoom: 1.8, alt: 'Residential tower with lit balconies' },
  towerB: { src: SOCIETY_PHOTO, focus: '50% 42%', zoom: 2, alt: 'Central residential tower' },
  towerC: { src: SOCIETY_PHOTO, focus: '86% 45%', zoom: 1.8, alt: 'Residential tower at sunset' },
} satisfies Record<string, Scene>;

export type SceneName = keyof typeof SCENES;

const TOWER_SCENES: SceneName[] = ['towerA', 'towerB', 'towerC'];

/** Deterministic tower photo for a building, so each building keeps its own look. */
export function towerSceneFor(key: string): SceneName {
  let hash = 0;
  for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  return TOWER_SCENES[hash % TOWER_SCENES.length];
}
