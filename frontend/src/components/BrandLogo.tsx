import React from "react";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  inverted?: boolean;
  showWordmark?: boolean;
}

export function BrandLogo({
  size = "md",
  inverted = false,
  showWordmark = true,
}: BrandLogoProps) {
  const iconSize = size === "sm" ? 28 : size === "lg" ? 42 : 34;
  const textClass =
    size === "sm" ? "text-base" : size === "lg" ? "text-2xl" : "text-lg";

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Ledger backing */}
        <rect
          x="3"
          y="4"
          width="30"
          height="32"
          rx="7"
          fill={inverted ? "#FAF8F3" : "#102A43"}
        />
        {/* Subtle ruled ledger lines */}
        <path
          d="M10 13H24M10 19H21"
          stroke={inverted ? "#102A43" : "#FAF8F3"}
          strokeOpacity="0.28"
          strokeWidth="2"
          strokeLinecap="round"
        />
        {/* Rupee glyph inside ledger */}
        <path
          d="M11 23H20M11 26.5H19M14.5 23C16.8 23 18 24.4 18 26.2C18 28 16.5 29.2 13.5 29.2L18.5 32.5"
          stroke={inverted ? "#102A43" : "#FAF8F3"}
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Saffron verification badge */}
        <circle cx="30" cy="29" r="8.5" fill="#F59E32" stroke={inverted ? "#081F33" : "#FAF8F3"} strokeWidth="2" />
        <path
          d="M26.5 29.2L28.8 31.5L33.5 26.8"
          stroke="#081F33"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {showWordmark && (
        <span
          className={`font-bold tracking-tight ${textClass} ${
            inverted ? "text-white" : "text-[#102A43]"
          }`}
        >
          Mehnat <span className={inverted ? "text-[#F59E32]" : "text-[#A84B08]"}>AI</span>
        </span>
      )}
    </span>
  );
}
