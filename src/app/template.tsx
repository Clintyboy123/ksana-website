import { MotionRoot } from "@/components/motion/MotionRoot";

/** Re-mounts on every navigation, so each page gets its own scroll animations. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <MotionRoot>{children}</MotionRoot>;
}
