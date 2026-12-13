export interface Pose {
  spreadL: number;
  spreadR: number;
  swingL: number;
  swingR: number;
  elbowL: number;
  elbowR: number;
  speed: number;
  float: number;
}

export const POSE_KEYS: (keyof Pose)[] = [
  "spreadL",
  "spreadR",
  "swingL",
  "swingR",
  "elbowL",
  "elbowR",
  "speed",
  "float",
];

export const POSES: Record<string, Pose> = {
  BOOT: { spreadL: 0.16, spreadR: 0.16, swingL: 0, swingR: 0, elbowL: 0.2, elbowR: 0.2, speed: 1, float: 0.02 },
  DOCKED: { spreadL: 0.14, spreadR: 0.14, swingL: 0.05, swingR: 0.05, elbowL: 0.18, elbowR: 0.18, speed: 0.9, float: 0.012 },
  IDLE: { spreadL: 0.2, spreadR: 0.2, swingL: 0, swingR: 0, elbowL: 0.16, elbowR: 0.16, speed: 1.1, float: 0.025 },
  MOVE: { spreadL: 0.26, spreadR: 0.26, swingL: 0.18, swingR: -0.18, elbowL: 0.16, elbowR: 0.16, speed: 2, float: 0.035 },
  BUILD: { spreadL: 0.36, spreadR: 0.44, swingL: -0.45, swingR: -0.58, elbowL: 0.85, elbowR: 0.78, speed: 2.2, float: 0.02 },
  INSPECT: { spreadL: 0.16, spreadR: 0.34, swingL: 0.08, swingR: -0.52, elbowL: 0.2, elbowR: 0.92, speed: 0.9, float: 0.02 },
  LOOK_AROUND: { spreadL: 0.22, spreadR: 0.22, swingL: 0, swingR: 0, elbowL: 0.2, elbowR: 0.2, speed: 1.2, float: 0.04 },
  CELEBRATE: { spreadL: 0.85, spreadR: 0.85, swingL: -0.78, swingR: -0.78, elbowL: 0.25, elbowR: 0.25, speed: 3.6, float: 0.1 },
};
