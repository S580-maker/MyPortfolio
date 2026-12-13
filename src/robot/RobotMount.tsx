"use client";
import dynamic from "next/dynamic";
import { Component, useEffect, useSyncExternalStore, type ReactNode } from "react";
import { useState } from "react";
import RobotFallback from "./RobotFallback";
import { robot } from "./RobotController";
import { useReducedMotion } from "@/hooks/useReducedMotion";

const RobotScene = dynamic(() => import("./RobotScene"), { ssr: false });

class Boundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}

let webglSupport: boolean | undefined;
function hasWebGL() {
  if (webglSupport === undefined) {
    try {
      const canvas = document.createElement("canvas");
      webglSupport = !!(canvas.getContext("webgl2") || canvas.getContext("webgl"));
    } catch {
      webglSupport = false;
    }
  }
  return webglSupport;
}

const noopSubscribe = () => () => {};

/** Mounts the persistent robot scene immediately on client hydration without leaving an empty intro. */
export default function RobotMount() {
  const reduced = useReducedMotion();
  const webgl = useSyncExternalStore(noopSubscribe, hasWebGL, () => true);
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const [failed, setFailed] = useState(false);
  const [robotBusy, setRobotBusy] = useState(false);

  useEffect(() => {
    const syncActivity = () => {
      setRobotBusy(robot.activeWelds.length > 0 || robot.mode === "MOVE" || robot.mode === "BUILD");
    };
    const unsubscribeRobot = robot.subscribe(syncActivity);
    const unsubscribeWelds = robot.subscribeWelds(syncActivity);
    syncActivity();
    return () => {
      unsubscribeRobot();
      unsubscribeWelds();
    };
  }, []);

  const sceneClassName = `pointer-events-none transition-opacity duration-500 ${robotBusy ? "opacity-100" : "opacity-0"}`;

  if (!webgl || failed) return <div className={sceneClassName}><RobotFallback /></div>;
  if (!mounted) return null;
  return (
    <Boundary onError={() => setFailed(true)}>
      <div className={sceneClassName}>
        <RobotScene reduced={reduced} onFail={() => setFailed(true)} />
      </div>
    </Boundary>
  );
}
