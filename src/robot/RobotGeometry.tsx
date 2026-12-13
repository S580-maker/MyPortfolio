"use client";
import { useRef, type Ref } from "react";
import { useFrame } from "@react-three/fiber";
import { CapsuleGeometry, ConeGeometry, CylinderGeometry, BoxGeometry, SphereGeometry, TorusGeometry, type Group, type Mesh } from "three";
import { materials } from "./RobotMaterials";
import { robot } from "./RobotController";

/** Geometries are created once at module level and shared across every part. */
const geo = {
  sphere: new SphereGeometry(1, 40, 28),
  sphereLow: new SphereGeometry(1, 16, 12),
  upper: new CapsuleGeometry(0.055, 0.2, 4, 12),
  fore: new CapsuleGeometry(0.045, 0.12, 4, 12),
  box: new BoxGeometry(1, 1, 1),
  ring: new TorusGeometry(0.53, 0.018, 8, 48),
  arcRing: new TorusGeometry(0.08, 0.008, 6, 20),
  arcRingInner: new TorusGeometry(0.046, 0.005, 6, 16),
  stick: new CylinderGeometry(0.012, 0.012, 0.16, 8),
  thruster: new CylinderGeometry(0.085, 0.055, 0.11, 14),
  // Soft tapered plumes with base at origin and apex pointing down.
  flameOuter: new ConeGeometry(0.06, 0.22, 14).rotateX(Math.PI).translate(0, -0.11, 0),
  flameCore: new ConeGeometry(0.032, 0.14, 12).rotateX(Math.PI).translate(0, -0.07, 0),
};

export function Lighting() {
  return (
    <>
      <hemisphereLight args={["#FFF9EE", "#DFD6C5", 1.35]} />
      <directionalLight position={[3, 5, 4]} intensity={1.85} color="#FFF5E4" />
      <directionalLight position={[-4, 2, -4]} intensity={0.85} color="#E8DDD0" />
    </>
  );
}

interface BodyRefs { faceRef: Ref<Group>; eyeLRef: Ref<Mesh>; eyeRRef: Ref<Mesh>; chestRef: Ref<Mesh> }

export function CoreBody({ faceRef, eyeLRef, eyeRRef, chestRef }: BodyRefs) {
  return (
    <group name="CoreBody">
      <mesh name="MainShell" geometry={geo.sphere} material={materials.shell} scale={[0.55, 0.578, 0.52]} />
      <mesh name="WaistRing" geometry={geo.ring} material={materials.joint} position={[0, -0.14, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.95, 1]} />
      <group name="FrontFace" ref={faceRef}>
        <mesh name="Visor" geometry={geo.sphere} material={materials.visor} position={[0, 0.05, 0.3]} scale={[0.4, 0.3, 0.26]} />
        <mesh name="OpticalSensorLeft" ref={eyeLRef} geometry={geo.sphereLow} material={materials.eye} position={[-0.15, 0.06, 0.545]} scale={[0.058, 0.088, 0.03]} />
        <mesh name="OpticalSensorRight" ref={eyeRRef} geometry={geo.sphereLow} material={materials.eye} position={[0.15, 0.06, 0.545]} scale={[0.058, 0.088, 0.03]} />
      </group>
      <mesh name="ChestIndicator" ref={chestRef} geometry={geo.sphereLow} material={materials.chest} position={[0, -0.28, 0.46]} scale={[0.06, 0.06, 0.02]} />
      <mesh name="AntennaStem" geometry={geo.stick} material={materials.joint} position={[0.12, 0.62, 0]} rotation={[0, 0, -0.2]} />
      <mesh name="AntennaTip" geometry={geo.sphereLow} material={materials.chest} position={[0.136, 0.71, 0]} scale={0.03} />
    </group>
  );
}

interface ArmProps { side: -1 | 1; shoulderRef: Ref<Group>; elbowRef: Ref<Group>; tipRef?: Ref<Group> }

export function Arm({ side, shoulderRef, elbowRef, tipRef }: ArmProps) {
  return (
    <group name={side < 0 ? "LeftArm" : "RightArm"} ref={shoulderRef} position={[side * 0.6, -0.02, 0]}>
      <mesh name="ShoulderJoint" geometry={geo.sphereLow} material={materials.joint} scale={0.09} />
      <mesh name="UpperArm" geometry={geo.upper} material={materials.shell} position={[0, -0.17, 0]} />
      <group name="Elbow" ref={elbowRef} position={[0, -0.34, 0]}>
        <mesh name="ElbowJoint" geometry={geo.sphereLow} material={materials.joint} scale={0.07} />
        <mesh name="Forearm" geometry={geo.fore} material={materials.shell} position={[0, -0.12, 0]} />
        <group name="Manipulator" position={[0, -0.25, 0]}>
          <mesh geometry={geo.box} material={materials.joint} position={[-0.035, 0, 0]} scale={[0.02, 0.07, 0.04]} />
          <mesh geometry={geo.box} material={materials.joint} position={[0.035, 0, 0]} scale={[0.02, 0.07, 0.04]} />
          <group name="ManipulatorTip" ref={tipRef} position={[0, -0.04, 0]}>
            {side > 0 && (
              <>
                <mesh name="WeldingTorchHousing" geometry={geo.box} material={materials.joint} position={[0, -0.035, 0.09]} rotation={[Math.PI / 2, 0, 0]} scale={[0.075, 0.16, 0.07]} />
                <mesh name="WeldingNozzle" geometry={geo.stick} material={materials.shell} position={[0, -0.02, 0.19]} rotation={[Math.PI / 2, 0, 0]} scale={[1.8, 0.9, 1.8]} />
                  <DigitalArc />
              </>
            )}
          </group>
        </group>
      </group>
    </group>
  );
}

/** A concentrated, non-blooming digital contact arc at the physical torch tip. */
function DigitalArc() {
  const arcRef = useRef<Group>(null);
  const ringRef = useRef<Mesh>(null);
  const innerRef = useRef<Mesh>(null);

  useFrame(() => {
    const activeWeld = robot.activeWelds[0];
    const targetReady = !activeWeld?.el.matches("[data-headline-piece]") ||
      activeWeld.el.dataset.fabricationState === "welding";
    const active = robot.mode === "BUILD" && robot.payload !== null && robot.work > 0.2 &&
      !robot.reduced && targetReady;
    if (arcRef.current) arcRef.current.visible = active;
    if (ringRef.current) {
      const flicker = 0.9 + Math.sin(robot.weldProgress * Math.PI * 7) * 0.08;
      ringRef.current.rotation.z = robot.weldProgress * Math.PI * 2;
      ringRef.current.scale.setScalar((0.85 + Math.sin(robot.weldProgress * Math.PI) * 0.15) * flicker);
    }
    if (innerRef.current) {
      innerRef.current.rotation.z = -robot.weldProgress * Math.PI * 3;
    }
  });

  return (
    <group ref={arcRef} position={[0, 0, 0.24]}>
      <mesh ref={ringRef} geometry={geo.arcRing} material={materials.digitalArcOuter} />
      <mesh ref={innerRef} geometry={geo.arcRingInner} material={materials.digitalArcOuter} />
      <mesh geometry={geo.sphereLow} material={materials.digitalArcCore} scale={0.028} />
    </group>
  );
}

interface PropulsionProps { glowLRef: Ref<Group>; glowRRef: Ref<Group> }

export function Propulsion({ glowLRef, glowRRef }: PropulsionProps) {
  return (
    <group name="Propulsion">
      <mesh name="LeftThruster" geometry={geo.thruster} material={materials.joint} position={[-0.2, -0.54, 0]} />
      <group name="LeftFlame" ref={glowLRef} position={[-0.2, -0.59, 0]}>
        <mesh geometry={geo.flameOuter} material={materials.glowOuter} />
        <mesh geometry={geo.flameCore} material={materials.glowCore} />
      </group>
      <mesh name="RightThruster" geometry={geo.thruster} material={materials.joint} position={[0.2, -0.54, 0]} />
      <group name="RightFlame" ref={glowRRef} position={[0.2, -0.59, 0]}>
        <mesh geometry={geo.flameOuter} material={materials.glowOuter} />
        <mesh geometry={geo.flameCore} material={materials.glowCore} />
      </group>
    </group>
  );
}
