"use client";
import { motion, useReducedMotion } from "motion/react";

/** Page enter transition for every signed-in screen. */
export default function Template({ children }: { children: React.ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <motion.div initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0, transitionEnd: { transform: "none" } }}
      transition={{ type: "spring", stiffness: 260, damping: 30 }}>
      {children}
    </motion.div>
  );
}
