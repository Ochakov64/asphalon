import React from "react";

// Flat camera icon — no colored circle background
export default function CameraIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      height={24}
      width={24}
    >
      <circle className={className || "fill-green_1"} cx="12" cy="12" r="3.2" />
      <path
        className={className || "fill-green_1"}
        d="M9 2L7.17 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2h-3.17L15 2H9zm3 15c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5z"
      />
    </svg>
  );
}
