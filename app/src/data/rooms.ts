export const ROOMS = {
  studio: { name: 'Studio', x: 0, y: 0, width: 640, height: 450, floorY: 410, centerX: 320 },
  landing: { name: 'Landing', x: 640, y: 0, width: 320, height: 450, floorY: 410, centerX: 800 },
  bathroom: { name: 'Bathroom', x: 960, y: 0, width: 480, height: 450, floorY: 410, centerX: 1200 },
  living: { name: 'Living Room', x: 0, y: 450, width: 800, height: 450, floorY: 860, centerX: 400 },
  kitchen: { name: 'Kitchen', x: 800, y: 450, width: 640, height: 450, floorY: 860, centerX: 1120 },
} as const;

export const ROOM_CONNECTIONS = [
  ['studio', 'landing', 180, false],
  ['landing', 'bathroom', 180, false],
  ['landing', 'living', 0, true],
  ['living', 'kitchen', 180, false],
] as const;

export const STAIRS_TRAVEL_MS = 2500;
export const STAIRS_X = { landing: 800, living: 720 } as const;

export function shortestRoomRoute(from: keyof typeof ROOMS, to: keyof typeof ROOMS): Array<keyof typeof ROOMS> {
  if (from === to) return [from];
  const queue: Array<{ room: keyof typeof ROOMS; route: Array<keyof typeof ROOMS> }> = [{ room: from, route: [from] }];
  const visited = new Set<keyof typeof ROOMS>([from]);

  while (queue.length > 0) {
    const current = queue.shift();
    if (!current) break;
    for (const [a, b] of ROOM_CONNECTIONS) {
      const next = current.room === a ? b : current.room === b ? a : null;
      if (!next || visited.has(next)) continue;
      const route = [...current.route, next];
      if (next === to) return route;
      visited.add(next);
      queue.push({ room: next, route });
    }
  }

  return [from];
}

export function roomDistance(from: keyof typeof ROOMS, to: keyof typeof ROOMS): number {
  return shortestRoomRoute(from, to).length - 1;
}
