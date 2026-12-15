// Sun exposure: how many hours of direct sun a window facing each direction gets, by season, and what that means for each room.
// Pure, no DOM. Hours are Sakan's rough estimates for Amman. They are not measured, and a balcony, a neighbour or a tree can change them.

export const DIRECTIONS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const;
export type Direction = (typeof DIRECTIONS)[number];
export const SEASONS = ['winter', 'mid', 'summer'] as const;
export type Season = (typeof SEASONS)[number];
export const ROOMS = ['living', 'kitchen', 'bed1', 'bed2'] as const;
export type Room = (typeof ROOMS)[number];
export type Level = 'good' | 'some' | 'little';

/**
 * Direct sun hours a window gets on an average day, by facing and season. Rough figures for Amman (about 32 N).
 * In winter the sun rises south of east and sets south of west, so a north window gets none and south gets the most.
 * In summer it rises north of east and is high at noon: south windows get little direct sun, east and west get the most heat.
 */
export const SUN_HOURS: Record<Direction, Record<Season, number>> = {
  N: { winter: 0, mid: 0, summer: 4 },
  NE: { winter: 1, mid: 3, summer: 5 },
  E: { winter: 4, mid: 5, summer: 6 },
  SE: { winter: 7, mid: 7, summer: 7 },
  S: { winter: 8, mid: 9, summer: 3 },
  SW: { winter: 7, mid: 7, summer: 7 },
  W: { winter: 4, mid: 5, summer: 6 },
  NW: { winter: 1, mid: 3, summer: 5 },
};

/** Winter hours a room should get to feel bright. Living rooms want the most. */
export const WANTED: Record<Room, number> = { living: 5, kitchen: 3, bed1: 3, bed2: 3 };

/** Facing a room starts with, before the visitor changes it. */
export const DEFAULT_FACING: Record<Room, Direction> = { living: 'S', kitchen: 'E', bed1: 'NE', bed2: 'NW' };

/** Summer hours from which a window gets hot enough to need shading. */
export const HOT_SUMMER_HOURS = 6;

export function cleanDirection(x: unknown): Direction | null {
  return typeof x === 'string' && (DIRECTIONS as readonly string[]).includes(x) ? (x as Direction) : null;
}

export function levelFor(hours: number, wanted: number): Level {
  if (hours >= wanted) return 'good';
  if (hours >= wanted / 2) return 'some';
  return 'little';
}

export interface RoomSun {
  room: Room;
  direction: Direction;
  hours: Record<Season, number>;
  winter: Level;
  hot: boolean;
}

export function assess(room: Room, direction: Direction): RoomSun {
  const hours = SUN_HOURS[direction];
  return {
    room,
    direction,
    hours,
    winter: levelFor(hours.winter, WANTED[room]),
    hot: hours.summer >= HOT_SUMMER_HOURS,
  };
}

/** Each room with its facing, chosen by the visitor; unknown facings fall back to the default. */
export function assessAll(choice: Partial<Record<Room, unknown>>, defaults: Record<Room, Direction>): RoomSun[] {
  return ROOMS.map((room) => assess(room, cleanDirection(choice[room]) ?? defaults[room]));
}
