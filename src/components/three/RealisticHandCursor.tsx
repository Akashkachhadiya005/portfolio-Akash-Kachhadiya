"use client";

import { motion } from "motion/react";

/**
 * High-fidelity realistic hand illustration for the interactive onboarding gesture.
 * Depicts a natural human hand (warm skin gradient, knuckle shading, 3D drop shadow)
 * performing a pinch/grab drag motion over the 3D physics balls.
 */
export function RealisticHandCursor({ isNearViewport }: { isNearViewport: boolean }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 0.85 }}
      transition={{ duration: 0.4 }}
      className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center overflow-hidden"
    >
      {/* 
        Keyframe sequence (repeats gracefully every 5 seconds):
        1. [0s - 0.8s]: Hand glides in from bottom-right towards target ball
        2. [0.8s - 1.1s]: Hand touches & pinches/grabs the ball (subtle scale down)
        3. [1.1s - 2.2s]: Hand drags the ball 55px diagonally across
        4. [2.2s - 2.6s]: Hand releases the ball (scale relaxes)
        5. [2.6s - 3.2s]: Hand glides away and fades out
        6. [3.2s - 5.0s]: Idle gap before next attract loop
      */}
      <motion.div
        animate={{
          x: [60, 0, 0, -48, -48, -20, 60],
          y: [70, 0, 0, 32, 32, 50, 70],
          scale: [0.95, 1, 0.88, 0.88, 1, 0.95, 0.95],
          rotate: [18, 12, 6, 2, 8, 15, 18],
          opacity: [0, 0.95, 1, 1, 0.9, 0, 0],
        }}
        transition={{
          duration: 4.8,
          repeat: Infinity,
          repeatDelay: 1.2,
          ease: "easeInOut",
        }}
        className="relative"
      >
        {/* Soft contact ripple ping emitted at grab moment */}
        <motion.span
          animate={{
            scale: [0.5, 1.8, 2.2],
            opacity: [0, 0.7, 0],
          }}
          transition={{
            duration: 1.2,
            repeat: Infinity,
            repeatDelay: 4.8,
            delay: 0.8,
            ease: "easeOut",
          }}
          className="absolute -top-3 -left-3 h-10 w-10 rounded-full border border-accent/80 bg-accent/25"
        />

        {/* Realistic Human Hand SVG */}
        <svg
          width="42"
          height="50"
          viewBox="0 0 42 50"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="filter drop-shadow-[0_10px_20px_rgba(0,0,0,0.65)] select-none"
        >
          <defs>
            {/* Realistic human skin tones: natural warm peach to deep amber shade */}
            <linearGradient id="handSkin" x1="15%" y1="5%" x2="85%" y2="95%">
              <stop offset="0%" stopColor="#fde0c2" />
              <stop offset="35%" stopColor="#fbbd8e" />
              <stop offset="70%" stopColor="#e89761" />
              <stop offset="100%" stopColor="#c56d3c" />
            </linearGradient>

            {/* Specular skin highlight on finger edge */}
            <linearGradient id="handHighlight" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#fed7aa" stopOpacity="0" />
            </linearGradient>

            {/* Palm crease shadow */}
            <linearGradient id="handCrease" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#8c3d19" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#8c3d19" stopOpacity="0" />
            </linearGradient>

            {/* Fingernail gradient */}
            <linearGradient id="fingernail" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fff7ed" />
              <stop offset="100%" stopColor="#fed7aa" />
            </linearGradient>
          </defs>

          {/* Wrist / Forearm */}
          <path
            d="M24 38 L34 50 L42 46 L30 34 Z"
            fill="url(#handSkin)"
            opacity="0.95"
          />

          {/* Palm Base */}
          <path
            d="M13 22 C13 18 16 16 20 17 L29 20 C33 22 34 26 33 31 L30 38 C28 41 23 42 19 40 L16 38 C13 35 12 28 13 22 Z"
            fill="url(#handSkin)"
          />

          {/* Palm crease shadow line */}
          <path
            d="M18 26 C22 27 26 29 28 34"
            stroke="url(#handCrease)"
            strokeWidth="1.5"
            strokeLinecap="round"
          />

          {/* Pinky Finger (Curled) */}
          <path
            d="M28 23 C28 21 31 20 33 22 C34 24 34 27 32 29 C30 30 28 28 28 23 Z"
            fill="url(#handSkin)"
          />

          {/* Ring Finger (Curled) */}
          <path
            d="M24 19 C25 17 28 17 29 19 C31 22 30 26 28 28 C26 28 24 24 24 19 Z"
            fill="url(#handSkin)"
          />

          {/* Middle Finger (Bent in opposition) */}
          <path
            d="M19 15 C20 12 23 12 25 14 C27 18 26 22 23 25 C21 25 19 20 19 15 Z"
            fill="url(#handSkin)"
          />

          {/* Index Finger (Reaching / Pinching) */}
          <path
            d="M12 17 C13 11 11 4 7 2 C4 0.5 2 3 3 7 C4 12 7 19 11 22 Z"
            fill="url(#handSkin)"
          />
          {/* Index Finger Highlight */}
          <path
            d="M4 6 C4.5 4 6 2 7 2 C7.5 2 7.2 4 6.5 6 C5.5 9 5 13 5.5 16"
            stroke="url(#handHighlight)"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          {/* Index Fingernail */}
          <path
            d="M4.5 4 C5 3 6.5 2.5 7 3 C7 4 6 5.5 5 5 Z"
            fill="url(#fingernail)"
            opacity="0.85"
          />

          {/* Thumb (Curved inward grasping) */}
          <path
            d="M14 26 C12 24 6 21 3 20 C1 19 0.5 22 2 24 C5 27 10 30 14 31 Z"
            fill="url(#handSkin)"
          />
          {/* Thumb Fingernail */}
          <path
            d="M2.5 21 C2 21.5 1.5 22.5 2 23 C3 23 3.5 22.5 3.5 21.8 Z"
            fill="url(#fingernail)"
            opacity="0.85"
          />
        </svg>
      </motion.div>
    </motion.div>
  );
}
