export interface Session {
  name: string;
  date: string;
  time: string | null;
  end?: string;
  key?: number;
  meeting?: number;
  cancelled?: boolean;
}
export type Result = [
  driver: string,
  constructorId: string,
  position: number | null,
  points: number,
  grid: number | null,
  time: string | null,
  status: string,
  laps: number | null,
  qualifying: number | null,
  pits: number | null,
  retirementReason: string | null,
];
export interface Race extends Session {
  year: number;
  round: number;
  country: string;
  code: string;
  circuit: string;
  layout: string;
  length: number;
  turns: number;
  laps: number;
  distance: number;
  sessions: Session[];
  results: Result[];
  sprint: Result[];
}
export interface Standing {
  id: string;
  position: number | null;
  points: number | null;
  team?: string;
  progress: (number | null)[];
  starts: number;
  wins: number;
  podiums: number;
  poles: number;
  fastest: number;
}
export interface Season {
  drivers: Standing[];
  teams: Standing[];
  races: Race[];
}
export type Sample = [
  distanceFraction: number,
  speed: number,
  throttle: number,
  brake: number,
  gear: number,
  rpm: number,
  drs: number | null,
  elapsed: number,
];
export interface Trace {
  lap: number;
  time: number;
  sectors: (number | null)[];
  tyre: string;
  samples: Sample[];
}
