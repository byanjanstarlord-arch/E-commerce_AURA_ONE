export const CHAPTERS = ["reveal", "silhouette", "detail", "engineering", "illumination", "lifestyle", "purchase"] as const;

export interface Shot {
  x: number; yaw: number;
  cameraX: number; cameraY: number; cameraZ: number;
  targetX: number; targetY: number; targetZ: number;
  explode: number; light: number; room: number; desk: number;
}

// All camera properties have one owner: the scene's frame callback reads these shots.
export const SHOTS: readonly Shot[] = [
  { x: 1.5, yaw: -.18, cameraX: .35, cameraY: 2.45, cameraZ: 7.9, targetX: 0, targetY: .25, targetZ: 0, explode: 0, light: 1, room: 1, desk: 0 },
  { x: -1.45, yaw: .38, cameraX: -.6, cameraY: 1.45, cameraZ: 8.2, targetX: -.08, targetY: .18, targetZ: 0, explode: 0, light: .8, room: .9, desk: 0 },
  { x: 1.4, yaw: .65, cameraX: .45, cameraY: 3.3, cameraZ: 5.9, targetX: .1, targetY: 1.46, targetZ: 0, explode: 0, light: .65, room: .85, desk: 0 },
  { x: -1.4, yaw: -.18, cameraX: -.45, cameraY: 2.15, cameraZ: 9.3, targetX: -.03, targetY: .55, targetZ: 0, explode: 1, light: .3, room: .85, desk: 0 },
  { x: 1.45, yaw: -.32, cameraX: .8, cameraY: 1.4, cameraZ: 8.3, targetX: .1, targetY: .04, targetZ: 0, explode: 0, light: 2.2, room: .28, desk: 0 },
  { x: 1.0, yaw: -.32, cameraX: 1.1, cameraY: 3.6, cameraZ: 10.8, targetX: 0, targetY: -.1, targetZ: -.1, explode: 0, light: 1.6, room: .65, desk: 1 },
  { x: 1.5, yaw: .06, cameraX: .15, cameraY: 2.5, cameraZ: 8.3, targetX: 0, targetY: .25, targetZ: 0, explode: 0, light: 1.1, room: 1, desk: 0 },
];

export function chapterProgress(scrollPixels: number, offsets: readonly number[]): number {
  for (let i = offsets.length - 1; i >= 0; i--) {
    if (scrollPixels >= offsets[i]) {
      if (i === offsets.length - 1) return i;
      return i + Math.min(1, (scrollPixels - offsets[i]) / Math.max(1, offsets[i + 1] - offsets[i]));
    }
  }
  return 0;
}
