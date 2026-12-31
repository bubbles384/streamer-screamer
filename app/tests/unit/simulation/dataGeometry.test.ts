import { describe, expect, it } from 'vitest';
import { ANCHORS } from '../../../src/data/anchors';
import { ROOMS } from '../../../src/data/rooms';

describe('anchor geometry', () => {
  it('keeps every anchor rectangle inside its room', () => {
    const outside = Object.entries(ANCHORS).flatMap(([id, anchor]) => {
      const room = ROOMS[anchor.room];
      const left = anchor.x - anchor.width / 2;
      const top = anchor.y - anchor.height / 2;
      const right = anchor.x + anchor.width / 2;
      const bottom = anchor.y + anchor.height / 2;
      return left < room.x || top < room.y || right > room.x + room.width || bottom > room.y + room.height ? [id] : [];
    });

    expect(outside).toEqual([]);
  });
});
