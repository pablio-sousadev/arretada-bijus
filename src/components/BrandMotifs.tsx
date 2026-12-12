import type { SVGProps } from "react";

export function CactusMotif(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 64 80"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M32 10v62M32 42H18a6 6 0 0 1-6-6V25M32 34h14a6 6 0 0 0 6-6V19"
        stroke="currentColor"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="32" cy="18" r="1.6" fill="currentColor" opacity="0.45" />
      <circle cx="32" cy="52" r="1.6" fill="currentColor" opacity="0.45" />
    </svg>
  );
}

export function CangaceiroHatMotif(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 140 72"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M12 50L70 10L128 50L116 62L70 36L24 62L12 50Z"
        fill="currentColor"
      />
      <path
        d="M35 58C48 51 92 51 105 58L98 66C85 60 55 60 42 66L35 58Z"
        fill="currentColor"
        opacity="0.82"
      />
      {/* 3 iconic stars from the Arretada logo */}
      <path
        d="M70 19l2.2 4.8 5.2.6-3.9 3.5 1 5.1L70 30.4 65.5 33l1-5.1-3.9-3.5 5.2-.6L70 19Z"
        fill="white"
        opacity="0.92"
      />
      <circle cx="42" cy="43" r="3" fill="white" opacity="0.88" />
      <circle cx="98" cy="43" r="3" fill="white" opacity="0.88" />
    </svg>
  );
}

export function StarMotif(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M12 1.5l2.3 7.2 7.2 2.3-7.2 2.3-2.3 7.2-2.3-7.2-7.2-2.3 7.2-2.3L12 1.5Z" />
    </svg>
  );
}

export function SertaoStitchDivider({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`flex items-center gap-3 ${className}`}
    >
      <span className="h-px flex-1 border-t-2 border-dashed border-earth/25" />
      <StarMotif className="h-3.5 w-3.5 text-brand/70" />
      <span className="h-px flex-1 border-t-2 border-dashed border-earth/25" />
    </div>
  );
}
