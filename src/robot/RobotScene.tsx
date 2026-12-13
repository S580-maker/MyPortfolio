"use client";
import { useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import RobotModel from "./RobotModel";
import DigitalFabrication from "./DigitalFabrication";
import { Lighting } from "./RobotGeometry";
import { robot } from "./RobotController";
import { bindRobotInteractions } from "@/animations/InteractionAnimation";

/** If the first ~2.5 seconds run slowly, drop the pixel ratio once. */
function AdaptiveQuality() {
  const setDpr = useThree((s) => s.setDpr);
  const accRef = useRef({ n: 0, sum: 0, done: false });
  useFrame((_, dt) => {
    const acc = accRef.current;
    if (acc.done) return;
    acc.n++;
    if (acc.n > 30) acc.sum += dt;
    if (acc.n === 150) {
      acc.done = true;
      if (acc.sum / 120 > 0.03) setDpr(1);
    }
  });
  return null;
}

/** With reduced motion the loop is on-demand: redraw only when the robot is told something. */
function Invalidator() {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const kick = () => { invalidate(); requestAnimationFrame(invalidate); };
    const off = robot.subscribe(kick);
    kick();
    return off;
  }, [invalidate]);
  return null;
}

function VisibilityController({ reduced }: { reduced: boolean }) {
  const setFrameloop = useThree((state) => state.setFrameloop);
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    const update = () => {
      if (document.hidden) {
        setFrameloop("never");
      } else {
        setFrameloop(reduced ? "demand" : "always");
        invalidate();
      }
    };
    document.addEventListener("visibilitychange", update);
    update();
    return () => document.removeEventListener("visibilitychange", update);
  }, [invalidate, reduced, setFrameloop]);

  return null;
}

export default function RobotScene({ reduced, onFail }: { reduced: boolean; onFail: () => void }) {
  const [tier, setTier] = useState<"mobile" | "tablet" | "desktop">(() =>
    window.innerWidth < 640 ? "mobile" : window.innerWidth < 1024 ? "tablet" : "desktop",
  );
  useEffect(() => {
    const updateTier = () => {
      setTier(window.innerWidth < 640 ? "mobile" : window.innerWidth < 1024 ? "tablet" : "desktop");
    };
    window.addEventListener("resize", updateTier, { passive: true });
    robot.setLayout(window.innerWidth < 1024, reduced);
    robot.boot();
    const unbind = bindRobotInteractions();
    // While docked, the welder occasionally surveys its work area instead of
    // sitting frozen — short glances only, and never while it is building.
    const idleGlance = window.setInterval(() => {
      if (document.hidden || robot.mode !== "DOCKED") return;
      robot.look(reduced ? 2.8 : 1.7 + Math.random() * 1.4);
    }, reduced ? 15000 : 9000);
    return () => {
      window.removeEventListener("resize", updateTier);
      unbind();
      window.clearInterval(idleGlance);
    };
  }, [reduced]);

  return (
    <>
      {!reduced && <DigitalFabrication />}
      <div aria-hidden className="pointer-events-none fixed inset-0 z-30">
        <Canvas
          style={{ pointerEvents: "none" }}
          camera={{ position: [0, 0, 7], fov: 35 }}
          dpr={[1, tier === "desktop" ? 1.75 : tier === "tablet" ? 1.5 : 1.25]}
          gl={{ alpha: true, antialias: tier !== "mobile", powerPreference: "high-performance" }}
          frameloop={reduced ? "demand" : "always"}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener("webglcontextlost", (e) => { e.preventDefault(); onFail(); });
          }}
        >
          <Lighting />
          <RobotModel />
          <VisibilityController reduced={reduced} />
          {reduced ? <Invalidator /> : <AdaptiveQuality />}
        </Canvas>
      </div>
    </>
  );
}
