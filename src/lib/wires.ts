export const WIRES = ['#7b4a2b', '#d5362c', '#ee7a1f', '#f2bd1d', '#2f9a5a', '#bc4072', '#7c4fa6'];

/** Live reading and caption for the small diagram under a demo. */
export type Signal = {
  dead?: boolean;
  sleeves?: number;
  cores?: number;
  dryFeed?: boolean;
  dryLoop?: boolean;
  pulses?: number;
  note?: string;
};

export type DemoProps = {
  onSignal: (signal: Signal) => void;
  /** Loudness, for the one demo that makes a sound. */
  onLevel: (level: number) => void;
};
