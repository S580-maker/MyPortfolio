"use client";
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CircleGeometry, MathUtils, Vector3, type Group, type Mesh } from "three";
import { Arm, CoreBody, Propulsion } from "./RobotGeometry";
import { COLOR_OFF, COLOR_ON, materials } from "./RobotMaterials";
import { damp, robot } from "./RobotController";
import { POSES, POSE_KEYS, type Pose } from "./RobotState";

const TAU = Math.PI * 2;
const torchContactLocal = new Vector3(0, -0.02, 0.27);
const torchContactWorld = new Vector3();
const shadowGeometry = new CircleGeometry(0.6, 36);

/**
 * Renders the robot and animates it from the controller every frame.
 * All per-frame values live in refs: React never re-renders while it moves.
 */
export default function RobotModel() {
  const root = useRef<Group>(null);
  const body = useRef<Group>(null);
  const face = useRef<Group>(null);
  const armL = useRef<Group>(null), armR = useRef<Group>(null);
  const elbowL = useRef<Group>(null), elbowR = useRef<Group>(null);
  const tipR = useRef<Group>(null);
  const eyeL = useRef<Mesh>(null), eyeR = useRef<Mesh>(null), chest = useRef<Mesh>(null);
  const flameL = useRef<Group>(null), flameR = useRef<Group>(null);
  const shadow = useRef<Mesh>(null);

  const s = useRef({
    t: 0, spin: 0, scale: 0.9, hover: 0, thrust: 0, blinkT: 1, nextBlink: 2.2,
    look: { x: 0, y: 0 },
    pose: { ...POSES.BOOT } as Pose,
  });

  useFrame((state, dtRaw) => {
    robot.tick(dtRaw);
    const dt = Math.min(dtRaw, 0.05);
    const S = s.current;
    const k = robot.reduced ? 1000 : 1; // reduced motion: snap, don't glide
    const rm = robot.reduced ? 0 : 1; // reduced motion: no ambient oscillation
    S.t += dt;
    const t = S.t;
    const m = robot.mode;
    const { viewport, size, camera } = state;

    // ---- Scale: larger when actively constructing, compact when resting in the corner dock
    const isDocked = m === "DOCKED";
    const activeScale = size.width < 640 ? 0.36 : size.width < 1024 ? 0.44 : 0.52;
    const dockedScale = size.width < 640 ? 0.22 : size.width < 1024 ? 0.34 : 0.4;
    const targetScale = isDocked ? dockedScale : activeScale;
    S.scale = damp(S.scale, targetScale, 5 * k, dt);

    const speed = Math.hypot(robot.vel.x, robot.vel.y);
    const arcY = Math.min(0.14, speed * 0.045) * rm;

    root.current!.position.set(
      (robot.pos.x * viewport.width) / 2,
      (robot.pos.y * viewport.height) / 2 + arcY,
      0,
    );
    root.current!.scale.setScalar(S.scale);
    robot.pixelRadius = 0.72 * S.scale * (size.height / viewport.height);

    // ---- Grounded contact shadow: tightens and fades as the hull climbs
    const lift = Math.min(0.6, arcY * 4 + S.hover * 0.12);
    materials.groundShadow.opacity = 0.2 * (1 - lift) * robot.eye;
    if (shadow.current) {
      const spread = 1 + lift * 0.9;
      shadow.current.scale.set(1.55 * spread, 0.62 * spread, 1);
    }

    // ---- Pose blending: calm when docked, purposeful precision during BUILD / INSPECT
    const target = POSES[m];
    for (const key of POSE_KEYS) S.pose[key] = damp(S.pose[key], target[key], 5.5 * k, dt);
    const p = S.pose;

    let oscL = 0, oscR = 0, oscEL = 0, oscER = 0;
    if (m === "BUILD") {
      // Left arm braces steadily while right manipulator performs precision alignment pulses.
      oscL = Math.sin(t * 1.6) * 0.05;
      oscR = Math.sin(t * 4.5) * 0.12;
      oscER = Math.cos(t * 9) * 0.08;
    } else if (m === "CELEBRATE") {
      oscL = Math.sin(t * 9) * 0.25;
      oscR = Math.sin(t * 9 + 1) * 0.25;
    } else if (m === "INSPECT") {
      oscR = Math.sin(t * 2) * 0.08;
    }
    oscL *= rm; oscR *= rm; oscEL *= rm; oscER *= rm;

    S.hover = damp(S.hover, robot.hover ? 1 : 0, 6 * k, dt);
    const wave = Math.sin(t * 16) * 0.24 * robot.poke * rm;

    armL.current!.rotation.z = -p.spreadL - robot.work * 0.24;
    armL.current!.rotation.x = -(p.swingL + oscL + robot.work * 0.18);
    const weldSweep = Math.sin(robot.weldProgress * Math.PI);
    armR.current!.rotation.z = robot.weldDirection * (
      p.spreadR + S.hover * 0.22 + robot.poke * 0.85 + robot.work * (0.32 + weldSweep * 0.18)
    );
    armR.current!.rotation.x = -(p.swingR + oscR + S.hover * 0.18 + wave + robot.work * 0.3);
    armR.current!.rotation.y = m === "BUILD"
      ? (robot.weldProgress - 0.5) * 0.28
      : damp(armR.current!.rotation.y, 0, 7 * k, dt);
    elbowL.current!.rotation.x = -(p.elbowL + oscEL + robot.work * 0.55);
    elbowR.current!.rotation.x = -(p.elbowR + oscER + S.hover * 0.15 + robot.work * 0.8);
    elbowR.current!.rotation.z = m === "BUILD"
      ? robot.weldDirection * robot.work * (0.14 + weldSweep * 0.28)
      : damp(elbowR.current!.rotation.z, 0, 7 * k, dt);

    // ---- Gaze direction (screen-space, -1..1)
    let lx = MathUtils.clamp((robot.pointer.x - robot.pos.x) * 0.65, -0.85, 0.85);
    let ly = MathUtils.clamp((robot.pointer.y - robot.pos.y) * 0.65, -0.85, 0.85);
    if (m === "LOOK_AROUND") {
      lx = Math.sin(t * 1.6) * 0.85;
      ly = Math.sin(t * 1.1) * 0.2;
    } else if (m === "INSPECT") {
      lx = -Math.sign(robot.pos.x || 1) * 0.4 + Math.sin(t * 1.2) * 0.1 * rm;
      ly = -0.1;
    } else if (m === "BUILD") {
      lx = MathUtils.clamp((robot.workTarget.x - robot.pos.x) * 0.8, -0.75, 0.75);
      ly = MathUtils.clamp((robot.workTarget.y - robot.pos.y) * 0.8, -0.45, 0.45);
    } else if (m === "MOVE") {
      lx = MathUtils.clamp(robot.vel.x * 0.45, -1, 1);
      ly = MathUtils.clamp(robot.vel.y * 0.25, -0.4, 0.4);
    } else if (m === "DOCKED") {
      lx = MathUtils.clamp((robot.pointer.x - robot.pos.x) * 0.35, -0.55, 0.55);
      ly = MathUtils.clamp((robot.pointer.y - robot.pos.y) * 0.35, -0.45, 0.45);
    }
    S.look.x = damp(S.look.x, lx, 6 * k, dt);
    S.look.y = damp(S.look.y, ly, 6 * k, dt);

    S.spin = damp(S.spin, robot.spinTurns * TAU, 3.6 * k, dt);
    const b = body.current!;
    b.rotation.y = S.look.x * 0.52 + S.spin;
    b.rotation.x = -S.look.y * 0.28 + (m === "MOVE" ? Math.min(0.16, speed * 0.07) : 0);
    b.rotation.z = MathUtils.clamp(-robot.vel.x * 0.15, -0.26, 0.26) * rm + (m === "INSPECT" ? 0.08 : 0);

    // ---- Subtle float, hop and celebratory bounce
    const bounce = m === "CELEBRATE" ? Math.abs(Math.sin(t * 5)) * 0.1 : 0;
    const hop = Math.sin(robot.poke * Math.PI) * 0.14;
    b.position.y = (Math.sin(t * p.speed) * p.float + bounce) * rm + hop;
    b.position.x = (isDocked ? 0 : Math.sin(t * 0.7) * 0.01) * rm;

    face.current!.position.set(S.look.x * 0.04, S.look.y * 0.025, 0);

    // ---- Optical sensors: wake-up slit, blink, expression scale
    let power = robot.eye;
    if (m === "BOOT") power *= 0.75 + 0.25 * Math.sin(t * 36);
    power = MathUtils.clamp(power + robot.poke * 0.3 + S.hover * 0.15, 0, 1);
    materials.eye.color.lerpColors(COLOR_OFF, COLOR_ON, power);

    S.nextBlink -= dt;
    if (S.nextBlink <= 0) {
      S.blinkT = 0;
      S.nextBlink = 2.6 + Math.random() * 3.4;
    }
    if (S.blinkT < 0.15) S.blinkT += dt;
    const blink = S.blinkT < 0.15 ? 1 - Math.sin((Math.PI * S.blinkT) / 0.15) * 0.92 : 1;
    const wakeScale = MathUtils.clamp(robot.eye * 1.15, 0.15, 1);
    const baseEyeY = 0.088 * wakeScale * blink * (1 + S.hover * 0.14);
    eyeL.current!.scale.y = baseEyeY;
    eyeR.current!.scale.y = m === "INSPECT" ? baseEyeY * 0.8 : baseEyeY;

    const pulse = 0.72 + 0.28 * Math.sin(t * (m === "BUILD" ? 6 : 2.5));
    materials.chest.color.lerpColors(COLOR_OFF, COLOR_ON, robot.eye * pulse);
    chest.current!.scale.setScalar(0.06 * (1 + 0.08 * Math.sin(t * 2.5) * rm));

    // ---- Thrusters: flare proportionally to movement velocity, calm pilot glow when docked
    const targetThrust = m === "MOVE" ? MathUtils.clamp(0.45 + speed * 0.5, 0.45, 1.2) : m === "BUILD" ? 0.35 : isDocked ? 0.05 : 0.2;
    S.thrust = damp(S.thrust, targetThrust, 6 * k, dt);
    const flicker = 0.88 + 0.12 * Math.sin(t * 24) * rm;
    const flameY = S.thrust * flicker * robot.eye;
    flameL.current!.scale.set(0.8 + S.thrust * 0.2, flameY, 0.8 + S.thrust * 0.2);
    flameR.current!.scale.set(0.8 + S.thrust * 0.2, (S.thrust * (0.88 + 0.12 * Math.sin(t * 24 + 2) * rm)) * robot.eye, 0.8 + S.thrust * 0.2);

    if (tipR.current) {
      root.current!.updateWorldMatrix(true, true);
      torchContactWorld.copy(torchContactLocal).applyMatrix4(tipR.current.matrixWorld);
      robot.torchWorld.x = torchContactWorld.x;
      robot.torchWorld.y = torchContactWorld.y;
      robot.torchWorld.z = torchContactWorld.z;
      torchContactWorld.project(camera);
      robot.torchScreen.x = ((torchContactWorld.x + 1) / 2) * size.width;
      robot.torchScreen.y = ((1 - torchContactWorld.y) / 2) * size.height;
      const activeWeld = robot.activeWelds[0];
      const targetReady = !activeWeld?.el.matches("[data-headline-piece]") ||
        activeWeld.el.dataset.fabricationState === "welding";
      robot.torchScreen.active = m === "BUILD" && robot.payload !== null && !robot.reduced && targetReady;
    } else {
      robot.torchScreen.active = false;
    }

  });

  return (
    <>
      <group name="Robot" ref={root}>
        <mesh ref={shadow} name="GroundShadow" geometry={shadowGeometry} material={materials.groundShadow} position={[0, -0.86, -0.06]} renderOrder={-1} />
        <group name="Body" ref={body}>
          <CoreBody faceRef={face} eyeLRef={eyeL} eyeRRef={eyeR} chestRef={chest} />
          <Arm side={-1} shoulderRef={armL} elbowRef={elbowL} />
          <Arm side={1} shoulderRef={armR} elbowRef={elbowR} tipRef={tipR} />
          <Propulsion glowLRef={flameL} glowRRef={flameR} />
        </group>
      </group>
    </>
  );
}
