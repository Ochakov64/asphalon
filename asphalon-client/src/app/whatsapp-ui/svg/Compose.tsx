import React from "react";

// Compose/Write icon — pencil on paper, like WhatsApp's "new chat" button
export default function ComposeIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      height={24}
      width={24}
      preserveAspectRatio="xMidYMid meet"
    >
      <path
        className={className}
        d="M20.11 3.89a3.02 3.02 0 00-4.27 0l-1.72 1.72-8.5 8.5a1 1 0 00-.26.47l-1.05 4.76a.75.75 0 00.9.9l4.76-1.05a1 1 0 00.47-.26l8.5-8.5 1.72-1.72a3.02 3.02 0 000-4.27l-.55-.55zm-3.21 1.06a1.52 1.52 0 012.15 0l.55.55a1.52 1.52 0 010 2.15l-1.19 1.19-2.7-2.7 1.19-1.19zm-2.25 2.25l2.7 2.7-7.44 7.44-3.5.77.77-3.5 7.47-7.41z"
      />
    </svg>
  );
}
