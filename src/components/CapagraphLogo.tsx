import React from "react";

interface CapagraphLogoProps {
  size?: number;
  variant?: "light" | "dark";
  className?: string;
}

/**
 * Capagraph Brand Mark — Concept 1 (Capability Graph "C" Monogram).
 * Supports light surfaces (#0F172A spine + #2563EB nodes) and dark navy pill nav (#FFFFFF spine + #38BDF8/#60A5FA nodes).
 */
export default function CapagraphLogo({
  size = 26,
  variant = "light",
  className,
}: CapagraphLogoProps) {
  const spineColor = variant === "dark" ? "#FFFFFF" : "#0F172A";
  const accentColor = variant === "dark" ? "#60A5FA" : "#2563EB";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Inner Electric Cobalt graph cross-links */}
      <line
        x1="25"
        y1="11"
        x2="25"
        y2="53"
        stroke={accentColor}
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <line
        x1="11"
        y1="32"
        x2="51"
        y2="20"
        stroke={accentColor}
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <line
        x1="11"
        y1="32"
        x2="51"
        y2="44"
        stroke={accentColor}
        strokeWidth="3.2"
        strokeLinecap="round"
      />

      {/* Outer "C" graph frame */}
      <polyline
        points="51,20 25,11 11,32 25,53 51,44"
        stroke={spineColor}
        strokeWidth="3.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Structural Spine Nodes */}
      <circle cx="25" cy="11" r="6" fill={spineColor} />
      <circle cx="11" cy="32" r="6.2" fill={spineColor} />
      <circle cx="25" cy="53" r="6" fill={spineColor} />

      {/* Active Capability Terminal Nodes */}
      <circle cx="51" cy="20" r="6.2" fill={accentColor} />
      <circle cx="51" cy="44" r="6.2" fill={accentColor} />
    </svg>
  );
}
