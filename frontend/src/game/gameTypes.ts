export type GameCardSpec = {
  id: string;
  name: string;
  attack: number;
  hp: number;
  people: number;
  fuel: number;
  role: string;
  positions: string[];
  bypass: boolean;
  speed: number;
  unitType: string;
  faction: string;
  support: boolean;
  description: string;
};
export type GameCombatEvent = {
  attackerId: string;
  targetId: string;
  speed: number;
  hitAtMs: number;
  damage: number;
  targetHpAfter: number;
};
