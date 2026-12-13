import { robot } from "@/robot/RobotController";

/** Pointer, hover, click and resize listeners that feed the robot without blocking the DOM. */
export function bindRobotInteractions(): () => void {
  const onMove = (e: PointerEvent) => {
    robot.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    robot.pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
    const rx = ((robot.pos.x + 1) / 2) * window.innerWidth;
    const ry = ((1 - robot.pos.y) / 2) * window.innerHeight;
    robot.hover = Math.hypot(e.clientX - rx, e.clientY - ry) < robot.pixelRadius * 1.45;
  };

  // Hit-test the robot manually so the WebGL canvas remains pointer-events-none.
  const onClick = (e: MouseEvent) => {
    const rx = ((robot.pos.x + 1) / 2) * window.innerWidth;
    const ry = ((1 - robot.pos.y) / 2) * window.innerHeight;
    if (Math.hypot(e.clientX - rx, e.clientY - ry) < robot.pixelRadius * 1.2) {
      robot.nudge();
    }
  };

  const onResize = () => robot.setLayout(window.innerWidth < 1024, robot.reduced);

  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("click", onClick);
  window.addEventListener("resize", onResize);
  return () => {
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("click", onClick);
    window.removeEventListener("resize", onResize);
  };
}
