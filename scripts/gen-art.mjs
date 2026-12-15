// ---------------------------------------------------------------------------
// Darbar Auctions — "Archive Plate" artwork generator
// Deterministic, script-drawn SVG plates rendered to PNG via resvg.
// Usage: node scripts/gen-art.mjs [onlyId ...]
// ---------------------------------------------------------------------------
import { Resvg } from "@resvg/resvg-js";
import fs from "node:fs";
import path from "node:path";

const OUT = path.resolve("public/images/auctions");
fs.mkdirSync(OUT, { recursive: true });

const W = 1200;
const H = 900;

// deterministic rng
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const h2 = (s) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

const n = (v) => Math.round(v * 100) / 100;

// ------------------------------ palettes -----------------------------------
const PALETTES = {
  ink: { bg0: "#15223a", bg1: "#0a1322", glow: "#cfa856", line: "#d9bd7e", lineSoft: "#8a97ab", accent: "#bd9142" },
  wine: { bg0: "#2a1420", bg1: "#120a12", glow: "#d9a05a", line: "#e2c088", lineSoft: "#a58c8f", accent: "#c0704a" },
  moss: { bg0: "#16261f", bg1: "#0a1410", glow: "#c9b06a", line: "#d8c488", lineSoft: "#8a9a8d", accent: "#9b8c4e" },
  slate: { bg0: "#1b2230", bg1: "#0c1018", glow: "#b9c2d0", line: "#cdd5e0", lineSoft: "#7f8a9b", accent: "#9aa8bc" },
  plum: { bg0: "#231a33", bg1: "#0f0b18", glow: "#c9a2d6", line: "#e0cbe8", lineSoft: "#9288a6", accent: "#b08cc0" },
  teal: { bg0: "#10292e", bg1: "#081417", glow: "#8fc7c0", line: "#cfe6e0", lineSoft: "#7c9a98", accent: "#5fa8a0" },
  ember: { bg0: "#2e1b12", bg1: "#140c08", glow: "#e0a060", line: "#e6c592", lineSoft: "#a08a7a", accent: "#c98650" },
  indigo: { bg0: "#1a1e42", bg1: "#0b0d22", glow: "#b7a8e8", line: "#d0c8f0", lineSoft: "#8a8ab0", accent: "#8f7fd0" },
};

// ------------------------------ defs ---------------------------------------
function defs(p, seed) {
  return `<defs>
  <linearGradient id="bg" x1="0" y1="0" x2="0.9" y2="1">
    <stop offset="0" stop-color="${p.bg0}"/><stop offset="1" stop-color="${p.bg1}"/>
  </linearGradient>
  <radialGradient id="glow" cx="0.5" cy="0.42" r="0.62">
    <stop offset="0" stop-color="${p.glow}" stop-opacity="0.34"/>
    <stop offset="0.55" stop-color="${p.glow}" stop-opacity="0.08"/>
    <stop offset="1" stop-color="${p.glow}" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="vig" cx="0.5" cy="0.5" r="0.75">
    <stop offset="0.55" stop-color="#000000" stop-opacity="0"/>
    <stop offset="1" stop-color="#000000" stop-opacity="0.55"/>
  </radialGradient>
  <radialGradient id="floor" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#000000" stop-opacity="0.62"/>
    <stop offset="1" stop-color="#000000" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="sheen" x1="0" y1="0" x2="1" y2="0.2">
    <stop offset="0" stop-color="#ffffff" stop-opacity="0"/>
    <stop offset="0.42" stop-color="#ffffff" stop-opacity="0.16"/>
    <stop offset="0.55" stop-color="#ffffff" stop-opacity="0.02"/>
    <stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
  </linearGradient>
  <pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
    <line x1="0" y1="0" x2="0" y2="7" stroke="${p.line}" stroke-width="0.9" stroke-opacity="0.55"/>
  </pattern>
  <pattern id="hatch2" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-34)">
    <line x1="0" y1="0" x2="0" y2="6" stroke="${p.line}" stroke-width="0.8" stroke-opacity="0.4"/>
  </pattern>
  <filter id="soft" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="16"/></filter>
  <filter id="soft2" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="5"/></filter>
  <filter id="grain" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="${seed % 97}" stitchTiles="stitch"/>
    <feColorMatrix type="saturate" values="0"/>
    <feComponentTransfer><feFuncA type="linear" slope="0.09"/></feComponentTransfer>
  </filter>
  <linearGradient id="fadeOut" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
  </linearGradient>
</defs>`;
}

function frame(p, label) {
  const draw = label
    ? `<text x="74" y="822" font-family="Georgia, 'DejaVu Serif', serif" font-style="italic" font-size="22" fill="${p.line}" fill-opacity="0.62" letter-spacing="1.5">${label}</text>
       <g transform="translate(1092,806)" stroke="${p.line}" stroke-opacity="0.55" fill="none">
         <circle r="25" stroke-width="1.1"/><circle r="19" stroke-width="0.7"/>
         <path d="M-11 -3 h22 M0 -14 v22 M-7 8 h14" stroke-width="1.6"/>
       </g>`
    : "";
  return `<g fill="none" stroke="${p.line}" stroke-opacity="0.5">
    <rect x="34" y="34" width="${W - 68}" height="${H - 68}" stroke-width="1.2"/>
    <rect x="46" y="46" width="${W - 92}" height="${H - 92}" stroke-width="0.6" stroke-opacity="0.35"/>
    <path d="M34 94 h-0 v-0" />
  </g>
  <g stroke="${p.line}" stroke-opacity="0.7" stroke-width="1.4" fill="none">
    <path d="M34 76 v-42 h42"/><path d="M${W - 34} 76 v-42 h-42"/>
    <path d="M34 ${H - 76} v42 h42"/><path d="M${W - 34} ${H - 76} v42 h-42"/>
  </g>
  ${draw}`;
}

function backdrop(p) {
  return `<rect width="${W}" height="${H}" fill="url(#bg)"/>
  <rect width="${W}" height="${H}" fill="url(#glow)"/>
  <g opacity="0.5">
    ${Array.from({ length: 26 }, (_, i) => {
      const x = 60 + i * 42;
      return `<line x1="${x}" y1="60" x2="${x + 60}" y2="${H - 60}" stroke="${p.line}" stroke-opacity="0.035" stroke-width="1"/>`;
    }).join("")}
  </g>`;
}

function ground(p, y = 690, rx = 300) {
  return `<ellipse cx="600" cy="${y + 26}" rx="${rx}" ry="${rx * 0.13}" fill="url(#floor)"/>
  <ellipse cx="600" cy="${y + 6}" rx="${rx * 0.72}" ry="${rx * 0.05}" fill="#000" opacity="0.4" filter="url(#soft2)"/>`;
}

function pathline(d, p, w = 2, o = 1, fill = "none") {
  return `<path d="${d}" fill="${fill}" stroke="${p.line}" stroke-width="${w}" stroke-opacity="${o}" stroke-linecap="round" stroke-linejoin="round"/>`;
}

// reflective polish on shapes
function shade(p) {
  return `<rect width="${W}" height="${H}" fill="url(#sheen)" opacity="0.55" style="mix-blend-mode:soft-light"/>`;
}

// ===========================================================================
// SUBJECTS — each returns svg string drawn around a center point
// ===========================================================================

// ---- Classic sedan (side profile) ----------------------------------------
function sedan(p) {
  const body = "M170 640 C176 566 220 518 310 510 L420 500 C450 440 486 400 540 380 C610 370 690 388 736 426 L770 500 L900 514 C960 522 1000 560 1004 612 L1000 648 L908 654 C904 594 856 552 800 552 C744 552 700 594 694 654 L446 654 C440 594 396 554 340 554 C284 554 240 594 234 654 L176 648 Z";
  let wheels = "";
  for (const cx of [340, 800]) {
    wheels += `<circle cx="${cx}" cy="662" r="70" fill="${p.bg1}" stroke="${p.line}" stroke-width="3"/>
      <circle cx="${cx}" cy="662" r="46" fill="none" stroke="${p.line}" stroke-opacity="0.8" stroke-width="2"/>
      ${Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2;
        return `<line x1="${cx + Math.cos(a) * 12}" y1="${662 + Math.sin(a) * 12}" x2="${cx + Math.cos(a) * 44}" y2="${662 + Math.sin(a) * 44}" stroke="${p.line}" stroke-opacity="0.55" stroke-width="1.6"/>`;
      }).join("")}
      <circle cx="${cx}" cy="662" r="12" fill="${p.line}" fill-opacity="0.85"/>`;
  }
  const bodySvg = `<path d="${body}" fill="${p.bg1}" fill-opacity="0.65" stroke="${p.line}" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="${body}" fill="url(#hatch)" opacity="0.28"/>`;
  const detail = `
    <path d="M432 500 L540 392 C604 384 676 398 720 430 L748 500 Z" fill="${p.line}" fill-opacity="0.07" stroke="${p.line}" stroke-width="1.6"/>
    <line x1="640" y1="392" x2="648" y2="498" stroke="${p.line}" stroke-opacity="0.7" stroke-width="1.6"/>
    <path d="M160 588 h60 M980 580 l24 6" stroke="${p.line}" stroke-width="2" stroke-opacity="0.8"/>
    <path d="M300 548 h540" stroke="${p.line}" stroke-opacity="0.6" stroke-width="1.4" stroke-dasharray="3 5"/>
    <path d="M214 612 h0" />
    <circle cx="950" cy="560" r="11" fill="${p.line}" fill-opacity="0.9"/>
    <path d="M508 380 C560 362 640 362 700 384" fill="none" stroke="${p.line}" stroke-width="1.4" stroke-opacity="0.6"/>
    <path d="M760 500 C790 512 840 516 880 516" fill="none" stroke="${p.line}" stroke-width="1.6" stroke-opacity="0.7"/>`;
  return ground(p, 700, 400) + bodySvg + wheels + detail + shade(p);
}

// ---- Motorcycle ----------------------------------------------------------
function motorcycle(p) {
  let wheels = "";
  for (const cx of [330, 850]) {
    wheels += `<circle cx="${cx}" cy="640" r="96" fill="none" stroke="${p.line}" stroke-width="16" stroke-opacity="0.9"/>
      <circle cx="${cx}" cy="640" r="78" fill="none" stroke="${p.line}" stroke-width="1.6" stroke-opacity="0.7"/>
      <circle cx="${cx}" cy="640" r="24" fill="none" stroke="${p.line}" stroke-width="3"/>
      ${Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return `<line x1="${cx + Math.cos(a) * 26}" y1="${640 + Math.sin(a) * 26}" x2="${cx + Math.cos(a) * 76}" y2="${640 + Math.sin(a) * 76}" stroke="${p.line}" stroke-opacity="0.5" stroke-width="1.4"/>`;
      }).join("")}`;
  }
  return (
    ground(p, 700, 360) +
    wheels +
    `<path d="M330 640 L470 520 L610 520 L520 640 Z" fill="${p.bg1}" stroke="${p.line}" stroke-width="2.4"/>
     <path d="M520 640 L700 640 L740 520 L610 500 Z" fill="${p.bg1}" stroke="${p.line}" stroke-width="2.4"/>
     <path d="M470 520 C500 440 560 420 640 420 L740 430 C780 440 800 470 812 520" fill="${p.bg1}" stroke="${p.line}" stroke-width="2.6"/>
     <path d="M560 430 C600 380 680 372 730 392 L740 430 Z" fill="${p.line}" fill-opacity="0.1" stroke="${p.line}" stroke-width="2"/>
     <line x1="850" y1="640" x2="742" y2="430" stroke="${p.line}" stroke-width="7" stroke-linecap="round"/>
     <line x1="742" y1="430" x2="700" y2="372" stroke="${p.line}" stroke-width="5" stroke-linecap="round"/>
     <line x1="684" y1="366" x2="722" y2="362" stroke="${p.line}" stroke-width="7" stroke-linecap="round"/>
     <circle cx="880" cy="470" r="24" fill="${p.line}" fill-opacity="0.2" stroke="${p.line}" stroke-width="2.4"/>
     <path d="M610 520 C640 560 680 590 700 640" fill="none" stroke="${p.line}" stroke-width="2" stroke-opacity="0.6"/>
     <path d="M440 522 L390 370 L480 356 L560 372" fill="none" stroke="${p.line}" stroke-width="2.4" stroke-opacity="0.9" stroke-linejoin="round"/>
     <line x1="470" y1="372" x2="450" y2="330" stroke="${p.line}" stroke-width="5" stroke-linecap="round"/>
     <line x1="430" y1="326" x2="470" y2="322" stroke="${p.line}" stroke-width="6" stroke-linecap="round"/>
     <circle cx="610" cy="558" r="42" fill="${p.bg1}" stroke="${p.line}" stroke-width="2.4"/>
     <circle cx="610" cy="558" r="14" fill="${p.line}" fill-opacity="0.5"/>` +
    shade(p)
  );
}

// ---- Vintage sports car (rounded, low) -----------------------------------
function coupe(p) {
  const body = "M150 620 C160 560 220 532 300 526 L432 518 C470 450 520 410 600 404 C690 404 764 436 812 492 L944 506 C996 512 1024 552 1026 604 L1022 640 L930 642 C926 588 880 548 826 548 C772 548 726 588 724 642 L452 646 C448 592 404 552 350 552 C296 552 252 592 250 648 L166 644 Z";
  let wheels = "";
  for (const cx of [350, 826]) {
    wheels += `<circle cx="${cx}" cy="650" r="56" fill="${p.bg1}" stroke="${p.line}" stroke-width="4"/>
      <circle cx="${cx}" cy="650" r="36" fill="none" stroke="${p.line}" stroke-opacity="0.8" stroke-width="2"/>
      ${Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return `<line x1="${cx + Math.cos(a) * 10}" y1="${650 + Math.sin(a) * 10}" x2="${cx + Math.cos(a) * 34}" y2="${650 + Math.sin(a) * 34}" stroke="${p.line}" stroke-opacity="0.7" stroke-width="2"/>`;
      }).join("")}
      <circle cx="${cx}" cy="650" r="9" fill="${p.line}"/>`;
  }
  return (
    ground(p, 700, 420) +
    `<path d="${body}" fill="${p.bg1}" fill-opacity="0.66" stroke="${p.line}" stroke-width="2.8" stroke-linejoin="round"/>
     <path d="${body}" fill="url(#hatch2)" opacity="0.3"/>
     <path d="M470 510 C510 448 560 420 610 416 C680 418 742 448 784 496 L600 510 Z" fill="${p.line}" fill-opacity="0.09" stroke="${p.line}" stroke-width="1.8"/>
     <line x1="612" y1="418" x2="606" y2="508" stroke="${p.line}" stroke-opacity="0.7" stroke-width="1.8"/>
     <path d="M250 592 h760" stroke="${p.line}" stroke-opacity="0.55" stroke-width="1.4" stroke-dasharray="2 6"/>
     <circle cx="992" cy="560" r="12" fill="${p.line}" fill-opacity="0.9"/>
     <circle cx="960" cy="560" r="7" fill="${p.line}" fill-opacity="0.6"/>
     <path d="M540 404 C580 392 640 390 700 404" fill="none" stroke="${p.line}" stroke-width="1.4" stroke-opacity="0.6"/>` +
    wheels +
    shade(p)
  );
}

// ---- SUV ------------------------------------------------------------------
function suv(p) {
  const body = "M170 640 L180 500 C188 462 226 442 290 438 L440 432 L500 330 C520 312 560 306 620 306 L790 310 C850 314 890 336 912 380 L950 470 C980 474 998 496 1000 530 L1000 648 L916 652 C912 600 872 564 820 564 C768 564 728 600 724 652 L452 652 C448 600 408 566 356 566 C304 566 264 600 260 652 L176 648 Z";
  let wheels = "";
  for (const cx of [356, 820]) {
    wheels += `<circle cx="${cx}" cy="660" r="64" fill="${p.bg1}" stroke="${p.line}" stroke-width="4"/>
      <circle cx="${cx}" cy="660" r="40" fill="none" stroke="${p.line}" stroke-opacity="0.8" stroke-width="2"/>
      ${Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2 + 0.3;
        return `<line x1="${cx + Math.cos(a) * 10}" y1="${660 + Math.sin(a) * 10}" x2="${cx + Math.cos(a) * 38}" y2="${660 + Math.sin(a) * 38}" stroke="${p.line}" stroke-opacity="0.7" stroke-width="3"/>`;
      }).join("")}
      <circle cx="${cx}" cy="660" r="10" fill="${p.line}"/>`;
  }
  const win = `
    <path d="M468 426 L524 342 C540 330 566 326 600 326 L662 326 L662 426 Z" fill="${p.line}" fill-opacity="0.08" stroke="${p.line}" stroke-width="1.8"/>
    <path d="M680 326 L790 330 C834 334 858 350 872 380 L890 426 L680 426 Z" fill="${p.line}" fill-opacity="0.08" stroke="${p.line}" stroke-width="1.8"/>
    <line x1="672" y1="322" x2="672" y2="430" stroke="${p.line}" stroke-width="2" stroke-opacity="0.8"/>
    <path d="M300 490 h640" stroke="${p.line}" stroke-opacity="0.55" stroke-width="1.4" stroke-dasharray="2 6"/>
    <rect x="200" y="452" width="44" height="14" rx="4" fill="${p.line}" fill-opacity="0.7"/>
    <circle cx="974" cy="536" r="11" fill="${p.line}" fill-opacity="0.9"/>`;
  return (
    ground(p, 706, 420) +
    `<path d="${body}" fill="${p.bg1}" fill-opacity="0.66" stroke="${p.line}" stroke-width="2.8" stroke-linejoin="round"/>
     <path d="${body}" fill="url(#hatch)" opacity="0.26"/>` +
    win +
    wheels +
    shade(p)
  );
}

// ---- Yacht ----------------------------------------------------------------
function yacht(p) {
  const hull = "M140 560 C220 590 420 610 640 606 C820 602 980 580 1060 544 C1034 600 986 648 900 672 C760 708 420 706 270 668 C204 648 160 610 140 560 Z";
  return (
    `<g opacity="0.9">
      ${Array.from({ length: 5 }, (_, i) => {
        const y = 690 + i * 22;
        return `<path d="M${110 + (i % 2) * 30} ${y} q 60 -12 120 0 t 120 0 t 120 0 t 120 0 t 120 0 t 120 0 t 120 0" fill="none" stroke="${p.line}" stroke-width="1.6" stroke-opacity="${0.5 - i * 0.08}"/>`;
      }).join("")}
    </g>
    <path d="${hull}" fill="${p.bg1}" fill-opacity="0.7" stroke="${p.line}" stroke-width="2.8"/>
    <path d="${hull}" fill="url(#hatch)" opacity="0.25"/>
    <path d="M200 566 C420 596 760 592 1020 540" fill="none" stroke="${p.line}" stroke-width="2" stroke-opacity="0.8"/>
    <path d="M470 520 L470 350 L478 350 L478 520 Z" fill="${p.line}" fill-opacity="0.85"/>
    <path d="M478 360 L478 512 L720 512 Z" fill="${p.line}" fill-opacity="0.1" stroke="${p.line}" stroke-width="2"/>
    <path d="M462 360 L700 512 L462 512 Z" fill="${p.line}" fill-opacity="0.06" stroke="${p.line}" stroke-width="1.6" stroke-opacity="0.8"/>
    <path d="M300 512 C380 470 600 462 760 474 C800 478 828 492 846 510 L846 524 L300 524 Z" fill="${p.bg1}" stroke="${p.line}" stroke-width="2.4"/>
    <rect x="360" y="482" width="70" height="22" rx="4" fill="${p.line}" fill-opacity="0.3"/>
    <rect x="450" y="478" width="90" height="26" rx="4" fill="${p.line}" fill-opacity="0.3"/>
    <rect x="560" y="476" width="110" height="28" rx="4" fill="${p.line}" fill-opacity="0.3"/>
    <rect x="690" y="480" width="70" height="24" rx="4" fill="${p.line}" fill-opacity="0.3"/>
    <circle cx="478" cy="340" r="7" fill="${p.line}"/>
    <path d="M780 600 C840 596 900 588 960 574" fill="none" stroke="${p.line}" stroke-width="1.6" stroke-opacity="0.7" stroke-dasharray="4 6"/>` +
    shade(p)
  );
}

// ---- Prop plane -----------------------------------------------------------
function plane(p) {
  return (
    ground(p, 720, 320) +
    `<path d="M200 560 C240 520 300 500 380 496 L760 496 C820 496 880 510 930 540 L880 566 L360 566 C300 566 240 568 200 560 Z" fill="${p.bg1}" fill-opacity="0.7" stroke="${p.line}" stroke-width="2.6"/>
     <path d="M200 560 C180 520 150 500 110 492 C170 486 220 500 250 530 Z" fill="${p.line}" fill-opacity="0.15" stroke="${p.line}" stroke-width="2.2"/>
     <path d="M440 496 L620 330 L700 330 L700 496 Z" fill="${p.line}" fill-opacity="0.08" stroke="${p.line}" stroke-width="2.2"/>
     <path d="M640 330 L760 340 L780 380 L660 400 Z" fill="${p.line}" fill-opacity="0.07" stroke="${p.line}" stroke-width="2"/>
     <line x1="520" y1="500" x2="520" y2="622" stroke="${p.line}" stroke-width="4"/>
     <line x1="640" y1="500" x2="640" y2="622" stroke="${p.line}" stroke-width="4"/>
     <circle cx="520" cy="640" r="26" fill="${p.bg1}" stroke="${p.line}" stroke-width="4"/>
     <circle cx="640" cy="640" r="26" fill="${p.bg1}" stroke="${p.line}" stroke-width="4"/>
     <line x1="872" y1="548" x2="968" y2="548" stroke="${p.line}" stroke-width="5"/>
     <ellipse cx="968" cy="548" rx="10" ry="48" fill="none" stroke="${p.line}" stroke-width="3"/>
     <ellipse cx="968" cy="548" rx="10" ry="48" fill="${p.line}" fill-opacity="0.1" transform="rotate(18 968 548)"/>
     <circle cx="800" cy="540" r="6" fill="${p.line}"/>
     <path d="M700 470 L740 470 M700 454 L760 454" stroke="${p.line}" stroke-width="1.4" stroke-opacity="0.7"/>` +
    shade(p)
  );
}

// ---- Grand piano ----------------------------------------------------------
function piano(p) {
  return (
    ground(p, 690, 360) +
    `<path d="M230 470 C230 400 360 360 520 360 C700 360 880 400 940 470 C960 492 950 520 910 528 L790 548 L790 470 C790 470 700 482 600 486 C470 492 330 486 250 476 Z" fill="${p.bg1}" fill-opacity="0.72" stroke="${p.line}" stroke-width="2.8"/>
     <path d="M700 392 C800 404 880 436 910 472" fill="none" stroke="${p.line}" stroke-width="2" stroke-opacity="0.8"/>
     <line x1="640" y1="372" x2="640" y2="486" stroke="${p.line}" stroke-width="2" stroke-opacity="0.6"/>
     <line x1="860" y1="432" x2="700" y2="560" stroke="${p.line}" stroke-width="3" stroke-linecap="round"/>
     <line x1="700" y1="560" x2="700" y2="690" stroke="${p.line}" stroke-width="6" stroke-linecap="round"/>
     <line x1="700" y1="690" x2="670" y2="700" stroke="${p.line}" stroke-width="5"/>
     <line x1="700" y1="690" x2="730" y2="700" stroke="${p.line}" stroke-width="5"/>
     <line x1="290" y1="500" x2="276" y2="688" stroke="${p.line}" stroke-width="7" stroke-linecap="round"/>
     <line x1="250" y1="476" x2="420" y2="482 L420 524 L250 514 Z" fill="${p.bg1}" stroke="${p.line}" stroke-width="2.2"/>
     ${Array.from({ length: 16 }, (_, i) => `<line x1="${262 + i * 9}" y1="${486 + i * 0.6}" x2="${262 + i * 9}" y2="${516 + i * 0.6}" stroke="${p.line}" stroke-width="3" stroke-opacity="${i % 7 === 2 || i % 7 === 6 ? 0.15 : 0.85}"/>`).join("")}
     <path d="M240 462 C300 420 420 392 560 388" fill="none" stroke="${p.line}" stroke-width="1.4" stroke-opacity="0.6"/>` +
    shade(p)
  );
}

// ---- Guitar ---------------------------------------------------------------
function guitar(p) {
  return (
    ground(p, 720, 240) +
    `<g transform="rotate(-24 600 470)">
      <path d="M600 250 C660 250 690 300 680 356 C674 396 640 420 646 456 C654 500 730 520 730 600 C730 690 660 740 600 740 C540 740 470 690 470 600 C470 520 546 500 554 456 C560 420 526 396 520 356 C510 300 540 250 600 250 Z" fill="${p.bg1}" fill-opacity="0.76" stroke="${p.line}" stroke-width="2.8"/>
      <path d="M600 250 C660 250 690 300 680 356 C674 396 640 420 646 456 C654 500 730 520 730 600 C730 690 660 740 600 740 C540 740 470 690 470 600 C470 520 546 500 554 456 C560 420 526 396 520 356 C510 300 540 250 600 250 Z" fill="url(#hatch2)" opacity="0.22"/>
      <circle cx="600" cy="410" r="40" fill="${p.bg1}" stroke="${p.line}" stroke-width="2.4"/>
      <circle cx="600" cy="598" r="52" fill="${p.bg1}" stroke="${p.line}" stroke-width="2.4"/>
      <circle cx="600" cy="598" r="44" fill="none" stroke="${p.line}" stroke-width="1.2" stroke-dasharray="3 5" stroke-opacity="0.7"/>
      <rect x="576" y="180" width="48" height="70" rx="6" fill="${p.bg1}" stroke="${p.line}" stroke-width="2.4"/>
      <line x1="586" y1="180" x2="586" y2="120" stroke="${p.line}" stroke-width="2"/>
      <line x1="600" y1="180" x2="600" y2="112" stroke="${p.line}" stroke-width="2"/>
      <line x1="614" y1="180" x2="614" y2="120" stroke="${p.line}" stroke-width="2"/>
      <rect x="578" y="116" width="44" height="16" rx="4" fill="${p.line}" fill-opacity="0.2" stroke="${p.line}" stroke-width="2"/>
      ${[576, 585, 594, 603, 612, 621].map((x) => `<line x1="${x}" y1="420" x2="${x}" y2="720" stroke="${p.line}" stroke-width="1.1" stroke-opacity="0.75"/>`).join("")}
      <path d="M492 620 C486 650 488 690 500 712 M708 620 C714 650 712 690 700 712" fill="none" stroke="${p.line}" stroke-width="1.4" stroke-opacity="0.6"/>
    </g>` +
    shade(p)
  );
}

// ---- Camera ---------------------------------------------------------------
function camera(p) {
  return (
    ground(p, 700, 300) +
    `<rect x="300" y="400" width="600" height="300" rx="26" fill="${p.bg1}" fill-opacity="0.76" stroke="${p.line}" stroke-width="2.8"/>
     <rect x="300" y="400" width="600" height="300" rx="26" fill="url(#hatch)" opacity="0.22"/>
     <rect x="330" y="352" width="130" height="56" rx="10" fill="${p.bg1}" stroke="${p.line}" stroke-width="2.6"/>
     <rect x="700" y="356" width="84" height="46" rx="8" fill="${p.bg1}" stroke="${p.line}" stroke-width="2.6"/>
     <circle cx="742" cy="378" r="10" fill="${p.line}" fill-opacity="0.8"/>
     <rect x="350" y="430" width="110" height="30" rx="6" fill="none" stroke="${p.line}" stroke-width="1.6" stroke-opacity="0.7"/>
     <circle cx="600" cy="550" r="132" fill="${p.bg1}" stroke="${p.line}" stroke-width="4"/>
     <circle cx="600" cy="550" r="108" fill="none" stroke="${p.line}" stroke-width="2"/>
     <circle cx="600" cy="550" r="84" fill="none" stroke="${p.line}" stroke-width="2" stroke-opacity="0.8"/>
     <circle cx="600" cy="550" r="58" fill="${p.line}" fill-opacity="0.14" stroke="${p.line}" stroke-width="2"/>
     <circle cx="576" cy="524" r="16" fill="${p.line}" fill-opacity="0.5"/>
     ${Array.from({ length: 14 }, (_, i) => {
       const a = (i / 14) * Math.PI * 2;
       return `<line x1="${600 + Math.cos(a) * 136}" y1="${550 + Math.sin(a) * 136}" x2="${600 + Math.cos(a) * 146}" y2="${550 + Math.sin(a) * 146}" stroke="${p.line}" stroke-width="2" stroke-opacity="0.7"/>`;
     }).join("")}
     <circle cx="840" cy="450" r="14" fill="none" stroke="${p.line}" stroke-width="2"/>
     <path d="M320 700 h560" stroke="${p.line}" stroke-width="1.4" stroke-opacity="0.4"/>` +
    shade(p)
  );
}

// ---- Radio ---------------------------------------------------------------
function radio(p) {
  return (
    ground(p, 700, 300) +
    `<rect x="300" y="370" width="600" height="330" rx="40" fill="${p.bg1}" fill-opacity="0.76" stroke="${p.line}" stroke-width="2.8"/>
     <rect x="300" y="370" width="600" height="330" rx="40" fill="url(#hatch2)" opacity="0.2"/>
     <rect x="345" y="430" width="250" height="200" rx="16" fill="${p.line}" fill-opacity="0.07" stroke="${p.line}" stroke-width="2"/>
     ${Array.from({ length: 7 }, (_, i) => `<line x1="${362 + i * 36}" y1="442" x2="${362 + i * 36}" y2="618" stroke="${p.line}" stroke-width="1.6" stroke-opacity="0.6"/>`).join("")}
     ${Array.from({ length: 6 }, (_, i) => `<line x1="356" y1="${452 + i * 30}" x2="584" y2="${452 + i * 30}" stroke="${p.line}" stroke-width="1" stroke-opacity="0.3"/>`).join("")}
     <circle cx="740" cy="480" r="44" fill="none" stroke="${p.line}" stroke-width="3"/>
     <line x1="740" y1="480" x2="768" y2="450" stroke="${p.line}" stroke-width="4" stroke-linecap="round"/>
     <circle cx="740" cy="480" r="7" fill="${p.line}"/>
     <circle cx="830" cy="480" r="30" fill="none" stroke="${p.line}" stroke-width="2.4"/>
     <circle cx="656" cy="480" r="30" fill="none" stroke="${p.line}" stroke-width="2.4"/>
     <rect x="650" y="560" width="200" height="60" rx="10" fill="none" stroke="${p.line}" stroke-width="2"/>
     <text x="750" y="600" text-anchor="middle" font-family="Georgia, serif" font-size="26" fill="${p.line}" fill-opacity="0.8" letter-spacing="5">FM · AM</text>
     <line x1="820" y1="370" x2="900" y2="250" stroke="${p.line}" stroke-width="3" stroke-linecap="round"/>
     <circle cx="900" cy="250" r="7" fill="${p.line}"/>` +
    shade(p)
  );
}

// ---- Gramophone -----------------------------------------------------------
function gramophone(p) {
  return (
    ground(p, 700, 300) +
    `<rect x="360" y="560" width="420" height="150" rx="10" fill="${p.bg1}" fill-opacity="0.78" stroke="${p.line}" stroke-width="2.8"/>
     <circle cx="500" cy="560" r="96" fill="${p.bg1}" stroke="${p.line}" stroke-width="2.8"/>
     <ellipse cx="500" cy="560" rx="96" ry="26" fill="none" stroke="${p.line}" stroke-width="2"/>
     <ellipse cx="500" cy="560" rx="60" ry="16" fill="none" stroke="${p.line}" stroke-width="1.4" stroke-opacity="0.7"/>
     <circle cx="500" cy="560" r="10" fill="${p.line}"/>
     <path d="M600 560 C640 520 660 460 680 400" fill="none" stroke="${p.line}" stroke-width="5" stroke-linecap="round"/>
     <path d="M600 560 L640 560" stroke="${p.line}" stroke-width="5"/>
     <path d="M516 552 C620 420 760 300 930 210 L960 300 C860 420 740 520 640 560 Z" fill="${p.line}" fill-opacity="0.1" stroke="${p.line}" stroke-width="2.6" stroke-linejoin="round"/>
     <path d="M930 210 C990 180 1020 200 1010 260 C1000 310 980 330 960 300 Z" fill="${p.line}" fill-opacity="0.16" stroke="${p.line}" stroke-width="2.6"/>
     <path d="M640 520 C720 420 820 330 920 260" fill="none" stroke="${p.line}" stroke-width="1.2" stroke-opacity="0.6" stroke-dasharray="3 6"/>
     <circle cx="800" cy="610" r="34" fill="none" stroke="${p.line}" stroke-width="2.4"/>
     <circle cx="800" cy="610" r="7" fill="${p.line}"/>
     <rect x="380" y="700" width="380" height="8" fill="${p.line}" fill-opacity="0.6"/>` +
    shade(p)
  );
}

// ---- Typewriter -----------------------------------------------------------
function typewriter(p) {
  return (
    ground(p, 700, 310) +
    `<path d="M300 640 L330 470 C338 420 380 396 440 392 L760 392 C820 396 862 420 870 470 L900 640 Z" fill="${p.bg1}" fill-opacity="0.78" stroke="${p.line}" stroke-width="2.8"/>
     <path d="M300 640 L330 470 C338 420 380 396 440 392 L760 392 C820 396 862 420 870 470 L900 640 Z" fill="url(#hatch)" opacity="0.22"/>
     <rect x="360" y="300" width="480" height="80" rx="8" fill="${p.bg1}" stroke="${p.line}" stroke-width="2.6"/>
     <line x1="330" y1="290" x2="870" y2="290" stroke="${p.line}" stroke-width="5" stroke-linecap="round"/>
     <circle cx="330" cy="290" r="14" fill="none" stroke="${p.line}" stroke-width="3"/>
     <circle cx="870" cy="290" r="14" fill="none" stroke="${p.line}" stroke-width="3"/>
     <rect x="420" y="240" width="360" height="60" rx="4" fill="${p.line}" fill-opacity="0.1" stroke="${p.line}" stroke-width="2"/>
     ${Array.from({ length: 6 }, (_, i) => `<line x1="446" y1="${258 + i * 7}" x2="${420 + (i % 2 ? 280 : 220)}" y2="${258 + i * 7}" stroke="${p.line}" stroke-width="2" stroke-opacity="0.5"/>`).join("")}
     ${Array.from({ length: 4 }, (_, r) => Array.from({ length: 10 }, (_, c) => {
       const x = 372 + c * 48 + (r % 2) * 8;
       const y = 508 + r * 32;
       return `<circle cx="${x + 6}" cy="${y}" r="15" fill="${p.bg1}" stroke="${p.line}" stroke-width="2.4"/><circle cx="${x + 6}" cy="${y}" r="4" fill="${p.line}" fill-opacity="0.8"/>`;
     }).join("")).join("")}
     <rect x="470" y="430" width="260" height="16" rx="6" fill="none" stroke="${p.line}" stroke-width="2"/>` +
    shade(p)
  );
}

// ---- Classical bust / marble head ------------------------------------------
function bust(p) {
  return (
    ground(p, 730, 240) +
    `<rect x="470" y="580" width="260" height="130" rx="8" fill="${p.bg1}" stroke="${p.line}" stroke-width="2.8"/>
     <rect x="430" y="560" width="340" height="26" rx="6" fill="${p.bg1}" stroke="${p.line}" stroke-width="2.6"/>
     <rect x="450" y="708" width="300" height="22" rx="4" fill="${p.bg1}" stroke="${p.line}" stroke-width="2.6"/>
     <path d="M486 560 C476 500 500 460 540 440 C520 420 520 380 548 360 C540 300 574 240 626 226 C700 206 760 250 758 330 C758 370 744 394 728 408 C734 448 714 482 682 500 C736 516 770 540 772 560 Z" fill="${p.bg1}" fill-opacity="0.8" stroke="${p.line}" stroke-width="2.8" stroke-linejoin="round"/>
     <path d="M548 360 C566 344 590 344 604 360 M646 358 C664 340 692 340 708 358" fill="none" stroke="${p.line}" stroke-width="2.2" stroke-opacity="0.8"/>
     <path d="M600 400 C598 424 590 440 578 452 C590 462 606 462 618 452" fill="none" stroke="${p.line}" stroke-width="2.2" stroke-opacity="0.8"/>
     <path d="M586 482 C606 494 640 494 660 478" fill="none" stroke="${p.line}" stroke-width="2.2" stroke-opacity="0.8"/>
     <path d="M540 440 C510 452 500 484 508 512 C530 540 576 548 606 548 M760 330 C790 356 790 420 764 452" fill="none" stroke="${p.line}" stroke-width="1.6" stroke-opacity="0.5"/>
     <path d="M540 452 C560 470 560 500 540 520" fill="none" stroke="${p.line}" stroke-width="1.4" stroke-opacity="0.5"/>` +
    shade(p)
  );
}

// ---- Granite pillar / monument --------------------------------------------
function pillar(p) {
  return (
    ground(p, 730, 320) +
    `<rect x="400" y="688" width="400" height="34" rx="4" fill="${p.bg1}" stroke="${p.line}" stroke-width="2.8"/>
     <rect x="440" y="660" width="320" height="30" rx="4" fill="${p.bg1}" stroke="${p.line}" stroke-width="2.6"/>
     ${Array.from({ length: 3 }, (_, i) => `<rect x="${500 + i * 6}" y="${420 - i * 0}" width="${200 - i * 12}" height="240" fill="none"/>`).join("")}
     <rect x="520" y="340" width="160" height="322" fill="${p.bg1}" fill-opacity="0.7" stroke="${p.line}" stroke-width="2.8"/>
     ${Array.from({ length: 6 }, (_, i) => `<path d="M${536 + i * 24} 350 V652" stroke="${p.line}" stroke-width="1.4" stroke-opacity="0.5"/>`).join("")}
     <path d="M490 340 L600 262 L710 340 Z" fill="${p.bg1}" stroke="${p.line}" stroke-width="2.8"/>
     <path d="M488 340 H712" stroke="${p.line}" stroke-width="3"/>
     <path d="M560 300 h80 M572 286 h56 M584 318 h32" stroke="${p.line}" stroke-width="2" stroke-opacity="0.7"/>
     <path d="M360 662 C420 600 480 560 520 420" fill="none" stroke="${p.line}" stroke-width="1.4" stroke-opacity="0.4" stroke-dasharray="2 7"/>
     <path d="M840 662 C790 600 730 560 690 420" fill="none" stroke="${p.line}" stroke-width="1.4" stroke-opacity="0.4" stroke-dasharray="2 7"/>` +
    shade(p)
  );
}

// ---- Armchair -------------------------------------------------------------
function armchair(p) {
  return (
    ground(p, 710, 280) +
    `<path d="M400 420 C400 330 440 290 500 290 L700 290 C760 290 800 330 800 420 L800 600 L400 600 Z" fill="${p.bg1}" fill-opacity="0.76" stroke="${p.line}" stroke-width="2.8"/>
     <path d="M400 420 C400 330 440 290 500 290 L700 290 C760 290 800 330 800 420 L800 600 L400 600 Z" fill="url(#hatch2)" opacity="0.24"/>
     ${Array.from({ length: 5 }, (_, i) => `<circle cx="${600 + (i - 2) * 22 + (i % 2 ? 0 : 11)}" cy="${380 + (i % 2) * 26}" r="4" fill="${p.line}" fill-opacity="0.75"/>`).join("")}
     <path d="M340 500 C296 480 280 540 300 600 L300 720 L344 720 L344 600 Z" fill="${p.bg1}" stroke="${p.line}" stroke-width="2.8"/>
     <path d="M860 500 C904 480 920 540 900 600 L900 720 L856 720 L856 600 Z" fill="${p.bg1}" stroke="${p.line}" stroke-width="2.8"/>
     <path d="M400 560 L800 560 L800 620 C800 640 786 652 766 652 L434 652 C414 652 400 640 400 620 Z" fill="${p.bg1}" stroke="${p.line}" stroke-width="2.8"/>
     <path d="M600 560 V652" stroke="${p.line}" stroke-width="1.8" stroke-opacity="0.7"/>
     <path d="M420 652 L404 720 M780 652 L796 720 M600 652 L600 720" stroke="${p.line}" stroke-width="6" stroke-linecap="round"/>
     <path d="M430 470 C500 456 700 456 770 470" fill="none" stroke="${p.line}" stroke-width="1.4" stroke-opacity="0.5"/>` +
    shade(p)
  );
}

// ---- Writing desk ---------------------------------------------------------
function desk(p) {
  return (
    ground(p, 710, 330) +
    `<path d="M220 420 L980 420 L1000 460 L200 460 Z" fill="${p.bg1}" stroke="${p.line}" stroke-width="2.8"/>
     <rect x="296" y="460" width="608" height="120" fill="${p.bg1}" fill-opacity="0.7" stroke="${p.line}" stroke-width="2.8"/>
     ${[380, 480, 580, 680].map((x) => `<rect x="${x - 40}" y="482" width="80" height="76" rx="4" fill="none" stroke="${p.line}" stroke-width="2"/><circle cx="${x}" cy="520" r="6" fill="${p.line}"/>`).join("")}
     ${[240, 320, 880, 960].map((x) => `<path d="M${x} 460 L${x} 712 M${x} 712 l-14 0 M${x} 712 l14 0" stroke="${p.line}" stroke-width="6" stroke-linecap="round"/>`).join("")}
     <path d="M260 420 V312 C260 268 300 250 348 250 L420 250" fill="none" stroke="${p.line}" stroke-width="2.4"/>
     <rect x="520" y="382" width="180" height="38" rx="6" fill="${p.bg1}" stroke="${p.line}" stroke-width="2.4"/>
     <rect x="540" y="392" width="140" height="18" rx="3" fill="${p.line}" fill-opacity="0.3"/>
     <line x1="700" y1="382" x2="820" y2="296" stroke="${p.line}" stroke-width="4" stroke-linecap="round"/>
     <path d="M812 302 L830 286 L840 300 Z" fill="${p.line}" fill-opacity="0.7"/>` +
    shade(p)
  );
}

// ---- Persian rug (perspective) ---------------------------------------------
function rug(p) {
  let lattice = "";
  for (let i = 0; i < 6; i++) {
    for (let j = 0; j < 3; j++) {
      const x = 400 + i * 68 + j * 34;
      const y = 380 + j * 62 - i * 4;
      lattice += `<path d="M${x} ${y + 80} l34 -40 l34 40 l-34 40 Z" fill="none" stroke="${p.line}" stroke-width="1.6" stroke-opacity="0.55"/>`;
    }
  }
  return (
    ground(p, 720, 340) +
    `<path d="M300 360 L900 360 L1010 700 L190 700 Z" fill="${p.bg1}" fill-opacity="0.82" stroke="${p.line}" stroke-width="3"/>
     <path d="M330 384 L870 384 L962 674 L238 674 Z" fill="none" stroke="${p.line}" stroke-width="1.6" stroke-opacity="0.7"/>
     <path d="M362 410 L838 410 L912 648 L288 648 Z" fill="none" stroke="${p.line}" stroke-width="1.2" stroke-opacity="0.5" stroke-dasharray="4 6"/>
     <g>${lattice}</g>
     <path d="M600 400 l60 124 l-60 124 l-60 -124 Z" fill="${p.line}" fill-opacity="0.08" stroke="${p.line}" stroke-width="2.4"/>
     <path d="M600 470 l30 54 l-30 54 l-30 -54 Z" fill="${p.line}" fill-opacity="0.18" stroke="${p.line}" stroke-width="1.8"/>
     <path d="M190 700 v18 M230 700 v18 M270 700 v18 M310 700 v18 M350 700 v18 M390 700 v18 M430 700 v18 M470 700 v18 M510 700 v18 M550 700 v18 M590 700 v18 M630 700 v18 M670 700 v18 M710 700 v18 M750 700 v18 M790 700 v18 M830 700 v18 M870 700 v18 M910 700 v16 M950 700 v16 M990 700 v14" stroke="${p.line}" stroke-width="2.4" stroke-opacity="0.7"/>` +
    shade(p)
  );
}

// ---- Brass urn / antique vessel --------------------------------------------
function urn(p) {
  return (
    ground(p, 700, 240) +
    `<rect x="500" y="640" width="200" height="60" rx="8" fill="${p.bg1}" stroke="${p.line}" stroke-width="2.8"/>
     <rect x="540" y="560" width="120" height="82" fill="${p.bg1}" stroke="${p.line}" stroke-width="2.8"/>
     <path d="M600 560 C500 560 440 480 420 400 C410 360 430 320 470 300 L460 270 C460 250 480 240 500 240 L700 240 C720 240 740 250 740 270 L730 300 C770 320 790 360 780 400 C760 480 700 560 600 560 Z" fill="${p.bg1}" fill-opacity="0.78" stroke="${p.line}" stroke-width="2.8"/>
     <path d="M600 560 C500 560 440 480 420 400 C410 360 430 320 470 300 L460 270 C460 250 480 240 500 240 L700 240 C720 240 740 250 740 270 L730 300 C770 320 790 360 780 400 C760 480 700 560 600 560 Z" fill="url(#hatch)" opacity="0.22"/>
     <path d="M420 400 C360 380 340 430 380 470 C400 490 430 480 450 460" fill="none" stroke="${p.line}" stroke-width="3"/>
     <path d="M780 400 C840 380 860 430 820 470 C800 490 770 480 750 460" fill="none" stroke="${p.line}" stroke-width="3"/>
     <path d="M440 380 C520 410 680 410 760 380 M452 440 C530 466 670 466 748 440" fill="none" stroke="${p.line}" stroke-width="1.6" stroke-opacity="0.6"/>
     ${Array.from({ length: 9 }, (_, i) => `<circle cx="${480 + i * 30}" cy="${490 - Math.abs(4 - i) * 8}" r="5" fill="none" stroke="${p.line}" stroke-width="1.6" stroke-opacity="0.7"/>`).join("")}` +
    shade(p)
  );
}

// ---- Teapot / silverware ---------------------------------------------------
function teapot(p) {
  return (
    ground(p, 700, 240) +
    `<path d="M600 360 C700 360 760 430 760 520 C760 610 700 670 600 670 C500 670 440 610 440 520 C440 430 500 360 600 360 Z" fill="${p.bg1}" fill-opacity="0.78" stroke="${p.line}" stroke-width="2.8"/>
     <path d="M600 360 C700 360 760 430 760 520 C760 610 700 670 600 670 C500 670 440 610 440 520 C440 430 500 360 600 360 Z" fill="url(#hatch2)" opacity="0.24"/>
     <path d="M760 480 C840 470 880 420 900 350 L940 360 C920 460 860 530 760 560" fill="${p.bg1}" stroke="${p.line}" stroke-width="2.8" stroke-linejoin="round"/>
     <path d="M440 460 C360 450 320 500 340 580 C360 640 420 640 450 600" fill="none" stroke="${p.line}" stroke-width="14" stroke-linecap="round"/>
     <path d="M520 362 C520 320 560 300 600 300 C640 300 680 320 680 362" fill="${p.bg1}" stroke="${p.line}" stroke-width="2.8"/>
     <circle cx="600" cy="286" r="20" fill="${p.bg1}" stroke="${p.line}" stroke-width="2.8"/>
     <path d="M470 520 C540 560 660 560 730 520" fill="none" stroke="${p.line}" stroke-width="1.6" stroke-opacity="0.6"/>
     <path d="M510 430 C560 446 640 446 690 430" fill="none" stroke="${p.line}" stroke-width="1.4" stroke-opacity="0.5"/>` +
    shade(p)
  );
}

// ---- Lotus / temple lamp (diya) --------------------------------------------
function lamp(p) {
  return (
    ground(p, 700, 250) +
    `<path d="M600 620 C480 620 380 560 340 470 C420 500 500 510 600 510 C700 510 780 500 860 470 C820 560 720 620 600 620 Z" fill="${p.bg1}" fill-opacity="0.8" stroke="${p.line}" stroke-width="2.8"/>
     <path d="M600 620 C480 620 380 560 340 470 C420 500 500 510 600 510 C700 510 780 500 860 470 C820 560 720 620 600 620 Z" fill="url(#hatch)" opacity="0.22"/>
     ${[0, 1, 2, 3, 4].map((i) => {
       const a = -0.6 + i * 0.3;
       const cx = 600 + Math.sin(a) * 170;
       const cy = 430 - Math.cos(a) * 60;
       return `<path d="M${600 + (i - 2) * 46} 530 C${cx - 30} ${cy + 20} ${cx - 24} ${cy - 50} ${cx} ${cy - 90} C${cx + 24} ${cy - 50} ${cx + 30} ${cy + 20} ${600 + (i - 2) * 46 + 30} 530 Z" fill="${p.line}" fill-opacity="${0.08 + (2 - Math.abs(i - 2)) * 0.04}" stroke="${p.line}" stroke-width="2"/>`;
     }).join("")}
     <path d="M600 300 C600 300 570 340 570 360 C570 380 584 392 600 392 C616 392 630 380 630 360 C630 340 600 300 600 300 Z" fill="${p.line}" fill-opacity="0.5" stroke="${p.line}" stroke-width="2.2"/>
     <path d="M600 300 C600 300 584 330 584 350" fill="none" stroke="${p.line}" stroke-width="1.6"/>` +
    shade(p)
  );
}

// ---- Ganesha style idol -----------------------------------------------------
function idol(p) {
  return (
    ground(p, 710, 240) +
    `<rect x="420" y="672" width="360" height="30" rx="6" fill="${p.bg1}" stroke="${p.line}" stroke-width="2.8"/>
     <path d="M600 280 C660 280 700 320 700 380 C700 420 690 440 676 458 C740 480 790 540 800 640 L790 672 L410 672 L400 640 C410 540 460 480 524 458 C510 440 500 420 500 380 C500 320 540 280 600 280 Z" fill="${p.bg1}" fill-opacity="0.8" stroke="${p.line}" stroke-width="2.8"/>
     <path d="M600 386 C600 420 574 448 548 470 C580 486 620 486 648 464" fill="none" stroke="${p.line}" stroke-width="2.6" stroke-linecap="round"/>
     <path d="M610 310 C628 356 628 396 606 420 M690 420 C740 452 772 500 780 560" fill="none" stroke="${p.line}" stroke-width="2" stroke-opacity="0.7"/>
     <circle cx="600" cy="252" r="34" fill="none" stroke="${p.line}" stroke-width="2.6" stroke-dasharray="6 5"/>
     <path d="M440 640 C500 560 700 560 760 640" fill="none" stroke="${p.line}" stroke-width="1.6" stroke-opacity="0.5"/>
     <path d="M480 560 C440 540 400 560 380 600 M720 560 C760 540 800 560 820 600" fill="none" stroke="${p.line}" stroke-width="2.6" stroke-linecap="round"/>` +
    shade(p)
  );
}

// ---- Pocket watch ----------------------------------------------------------
function pocketwatch(p) {
  return (
    ground(p, 700, 250) +
    `<circle cx="640" cy="470" r="190" fill="${p.bg1}" fill-opacity="0.8" stroke="${p.line}" stroke-width="3"/>
     <circle cx="640" cy="470" r="170" fill="none" stroke="${p.line}" stroke-width="1.6" stroke-opacity="0.7"/>
     ${Array.from({ length: 60 }, (_, i) => {
       const a = (i / 60) * Math.PI * 2;
       const r1 = i % 5 === 0 ? 150 : 160;
       return `<line x1="${640 + Math.cos(a) * r1}" y1="${470 + Math.sin(a) * r1}" x2="${640 + Math.cos(a) * 168}" y2="${470 + Math.sin(a) * 168}" stroke="${p.line}" stroke-width="${i % 5 === 0 ? 3 : 1.4}" stroke-opacity="0.85"/>`;
     }).join("")}
     ${[12, 3, 6, 9].map((h, i) => {
       const a = (i / 4) * Math.PI * 2 - Math.PI / 2;
       return `<text x="${640 + Math.cos(a) * 118}" y="${474 + Math.sin(a) * 118}" text-anchor="middle" font-family="Georgia, serif" font-size="40" fill="${p.line}" fill-opacity="0.85">${h}</text>`;
     }).join("")}
     <line x1="640" y1="470" x2="590" y2="400" stroke="${p.line}" stroke-width="6" stroke-linecap="round"/>
     <line x1="640" y1="470" x2="730" y2="430" stroke="${p.line}" stroke-width="4" stroke-linecap="round"/>
     <circle cx="640" cy="470" r="10" fill="${p.line}"/>
     <rect x="618" y="200" width="44" height="46" rx="10" fill="${p.bg1}" stroke="${p.line}" stroke-width="2.8"/>
     <circle cx="640" cy="180" r="20" fill="none" stroke="${p.line}" stroke-width="4"/>
     <path d="M640 250 C640 250 640 300 640 300" stroke="${p.line}" stroke-width="4"/>
     <circle cx="640" cy="310" r="10" fill="${p.line}" fill-opacity="0.8"/>
     <path d="M600 470 C640 420 700 420 740 470" fill="none" stroke="${p.line}" stroke-width="1.2" stroke-opacity="0.5" stroke-dasharray="2 6"/>` +
    shade(p)
  );
}

// ---- Sword / talwar --------------------------------------------------------
function sword(p) {
  return (
    ground(p, 720, 320) +
    `<g transform="rotate(26 600 460)">
      <path d="M600 80 C640 200 654 380 640 560 L600 600 L560 560 C546 380 560 200 600 80 Z" fill="${p.bg1}" fill-opacity="0.8" stroke="${p.line}" stroke-width="2.8"/>
      <line x1="600" y1="100" x2="600" y2="580" stroke="${p.line}" stroke-width="1.6" stroke-opacity="0.7"/>
      <line x1="588" y1="160" x2="588" y2="560" stroke="${p.line}" stroke-width="1" stroke-opacity="0.4"/>
      <path d="M600 600 C560 630 500 636 460 620 C500 660 560 664 600 640 C640 664 700 660 740 620 C700 636 640 630 600 600 Z" fill="${p.line}" fill-opacity="0.14" stroke="${p.line}" stroke-width="2.8"/>
      <path d="M520 640 l18 -6 M680 640 l-18 -6 M600 644 v18" stroke="${p.line}" stroke-width="2.4"/>
      <rect x="578" y="600" width="44" height="130" rx="10" fill="${p.bg1}" stroke="${p.line}" stroke-width="2.8"/>
      ${Array.from({ length: 5 }, (_, i) => `<line x1="582" y1="${618 + i * 22}" x2="618" y2="${i % 2 ? 630 + i * 22 : 618 + i * 22}" stroke="${p.line}" stroke-width="1.6" stroke-opacity="0.6"/>`).join("")}
      <circle cx="600" cy="748" r="18" fill="${p.bg1}" stroke="${p.line}" stroke-width="2.8"/>
      <circle cx="600" cy="748" r="6" fill="${p.line}"/>
    </g>` +
    shade(p)
  );
}

// ---- Stamp / coin (philately & numismatics) ---------------------------------
function stamp(p, seed, label) {
  const r = rng(seed);
  const teeth = 30;
  let perfs = "";
  for (let i = 0; i < teeth; i++) {
    const t = i / teeth;
    perfs += `<circle cx="${300 + t * 600}" cy="300" r="7" fill="${p.bg1}"/><circle cx="${300 + t * 600}" cy="660" r="7" fill="${p.bg1}"/>`;
    perfs += `<circle cx="300" cy="${300 + t * 360}" r="7" fill="${p.bg1}"/><circle cx="900" cy="${300 + t * 360}" r="7" fill="${p.bg1}"/>`;
  }
  return (
    ground(p, 720, 320) +
    `<rect x="300" y="300" width="600" height="360" fill="${p.bg1}" stroke="${p.line}" stroke-width="2.8"/>
     ${perfs}
     <rect x="336" y="336" width="528" height="288" fill="none" stroke="${p.line}" stroke-width="2.2"/>
     <rect x="356" y="356" width="488" height="248" fill="${p.line}" fill-opacity="0.06" stroke="${p.line}" stroke-width="1.2" stroke-opacity="0.7"/>
     <circle cx="600" cy="470" r="78" fill="none" stroke="${p.line}" stroke-width="2.4"/>
     <circle cx="600" cy="470" r="52" fill="none" stroke="${p.line}" stroke-width="1.6" stroke-opacity="0.7"/>
     ${Array.from({ length: 16 }, (_, i) => {
       const a = (i / 16) * Math.PI * 2;
       return `<line x1="${600 + Math.cos(a) * 60}" y1="${470 + Math.sin(a) * 60}" x2="${600 + Math.cos(a) * 72}" y2="${470 + Math.sin(a) * 72}" stroke="${p.line}" stroke-width="2" stroke-opacity="0.7"/>`;
     }).join("")}
     <text x="380" y="620" font-family="Georgia, serif" font-size="26" fill="${p.line}" fill-opacity="0.7" letter-spacing="6">${label}</text>
     <text x="820" y="620" text-anchor="end" font-family="Georgia, serif" font-style="italic" font-size="22" fill="${p.line}" fill-opacity="0.6">${Math.floor(4 + r() * 10)} Annas</text>
     <path d="M360 388 h200 M360 404 h140" stroke="${p.line}" stroke-width="2" stroke-opacity="0.5"/>` +
    shade(p)
  );
}

// ---- Map (cartography) -------------------------------------------------------
function map(p, seed) {
  const r = rng(seed);
  let roads = "";
  for (let i = 0; i < 9; i++) {
    const x0 = 260 + r() * 680;
    const y0 = 280 + r() * 380;
    roads += `<path d="M${x0} ${y0} q ${40 - r() * 80} ${60 + r() * 40} ${100 - r() * 60} ${130 + r() * 60} t ${40 - r() * 80} ${120 + r() * 60}" fill="none" stroke="${p.line}" stroke-width="${1 + r() * 1.4}" stroke-opacity="0.5"/>`;
  }
  let contours = "";
  for (let i = 0; i < 7; i++) {
    const cx = 380 + r() * 400;
    const cy = 360 + r() * 220;
    const rx = 50 + r() * 90;
    contours += `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${rx * 0.62}" fill="none" stroke="${p.line}" stroke-width="1.2" stroke-opacity="0.42"/>`;
  }
  return (
    ground(p, 740, 380) +
    `<g transform="rotate(-3 600 470)">
      <rect x="250" y="250" width="700" height="460" fill="${p.bg1}" fill-opacity="0.84" stroke="${p.line}" stroke-width="3"/>
      <rect x="284" y="284" width="632" height="392" fill="none" stroke="${p.line}" stroke-width="1.4" stroke-opacity="0.7"/>
      ${Array.from({ length: 7 }, (_, i) => `<line x1="${390 + i * 86}" y1="290" x2="${390 + i * 86}" y2="670" stroke="${p.line}" stroke-width="0.8" stroke-opacity="0.25"/><line x1="290" y1="${330 + i * 52}" x2="910" y2="${330 + i * 52}" stroke="${p.line}" stroke-width="0.8" stroke-opacity="0.25"/>`).join("")}
      ${contours}${roads}
      <path d="M360 560 C440 520 520 540 600 500 C680 460 760 480 840 430" fill="none" stroke="${p.line}" stroke-width="2.6" stroke-dasharray="10 8"/>
      <circle cx="360" cy="560" r="10" fill="${p.line}"/><circle cx="840" cy="430" r="10" fill="${p.line}"/>
      <circle cx="600" cy="500" r="6" fill="${p.line}"/>
      <text x="600" y="634" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="30" fill="${p.line}" fill-opacity="0.75" letter-spacing="4">SURVEY OF INDIA</text>
      <g transform="translate(856,330)" stroke="${p.line}" stroke-width="2" fill="none"><circle r="26"/><path d="M0 -36 L8 0 L0 36 L-8 0 Z" fill="${p.line}" fill-opacity="0.6"/></g>
      <path d="M300 656 h40 M300 666 h70" stroke="${p.line}" stroke-width="2" stroke-opacity="0.6"/>
    </g>` +
    shade(p)
  );
}

// ---- Temple / heritage building ---------------------------------------------
function temple(p) {
  return (
    ground(p, 720, 380) +
    `<rect x="240" y="676" width="720" height="30" fill="${p.bg1}" stroke="${p.line}" stroke-width="2.8"/>
     ${[0, 1, 2, 3, 4, 5, 6].map((i) => `<rect x="${270 + i * 28}" y="${676 - (i < 4 ? i + 1 : 7 - i) * 26}" width="26" height="${(i < 4 ? i + 1 : 7 - i) * 26}" fill="${p.bg1}" stroke="${p.line}" stroke-width="2"/>`).join("")}
     <path d="M470 676 V470 L600 300 L730 470 V676 Z" fill="${p.bg1}" fill-opacity="0.8" stroke="${p.line}" stroke-width="2.8"/>
     ${Array.from({ length: 7 }, (_, i) => `<path d="M${492 + i * 32} 670 V480" stroke="${p.line}" stroke-width="1.4" stroke-opacity="0.4"/>`).join("")}
     ${Array.from({ length: 4 }, (_, i) => `<path d="M${480 + i * 8} ${470 + i * 44} H${720 - i * 8}" stroke="${p.line}" stroke-width="1.6" stroke-opacity="0.6"/>`).join("")}
     <path d="M560 676 V600 C560 574 580 556 600 556 C620 556 640 574 640 600 V676 Z" fill="${p.bg1}" stroke="${p.line}" stroke-width="2.4"/>
     <path d="M560 560 L600 300 L640 560" fill="none" stroke="${p.line}" stroke-width="2.4"/>
     <circle cx="600" cy="286" r="16" fill="none" stroke="${p.line}" stroke-width="2.4"/>
     <path d="M600 270 V220 M588 240 h24" stroke="${p.line}" stroke-width="2.4"/>
     <path d="M800 676 V540 L860 470 L920 540 V676 Z" fill="${p.bg1}" fill-opacity="0.8" stroke="${p.line}" stroke-width="2.6"/>
     <path d="M810 676 V600 C810 580 826 566 860 566 C894 566 910 580 910 600 V676 Z" fill="${p.bg1}" stroke="${p.line}" stroke-width="2.2"/>
     <circle cx="860" cy="452" r="12" fill="none" stroke="${p.line}" stroke-width="2.2"/>
     <path d="M860 440 V410" stroke="${p.line}" stroke-width="2.2"/>
     <path d="M250 640 C380 560 520 520 600 470" fill="none" stroke="${p.line}" stroke-width="1.2" stroke-opacity="0.35" stroke-dasharray="2 8"/>` +
    shade(p)
  );
}

// ---- Developer plot / layout plan --------------------------------------------
function plot(p) {
  return (
    `<rect x="0" y="0" width="${W}" height="${H}" fill="url(#bg)"/>
     <rect width="${W}" height="${H}" fill="url(#glow)"/>
     <g transform="rotate(-2 600 450)">
       <path d="M200 220 L980 180 L1020 700 L240 760 Z" fill="${p.bg1}" fill-opacity="0.85" stroke="${p.line}" stroke-width="3"/>
       <path d="M250 280 L930 246 L964 660 L284 712 Z" fill="none" stroke="${p.line}" stroke-width="2" stroke-dasharray="10 8"/>
       ${Array.from({ length: 8 }, (_, i) => `<line x1="${250 + (i + 1) * 76}" y1="${280 - i * 3.8}" x2="${284 + (i + 1) * 76}" y2="${712 - i * 5.8}" stroke="${p.line}" stroke-width="1.5" stroke-opacity="0.6"/>`).join("")}
       ${Array.from({ length: 3 }, (_, i) => `<line x1="${214 + i * 14}" y1="${400 + i * 86}" x2="${960 + i * 16}" y2="${366 + i * 82}" stroke="${p.line}" stroke-width="1.5" stroke-opacity="0.6"/>`).join("")}
       <path d="M200 220 L980 180 L1020 700 L240 760 Z" fill="url(#hatch)" opacity="0.16"/>
       ${[0, 1, 2, 3, 4, 5, 6].map((i) => `<rect x="${330 + (i % 4) * 150}" y="${330 + Math.floor(i / 4) * 150}" width="${70 + (i % 3) * 10}" height="${60 + (i % 2) * 20}" fill="${p.line}" fill-opacity="0.14" stroke="${p.line}" stroke-width="2"/>`).join("")}
       <path d="M260 560 L930 520" stroke="${p.line}" stroke-width="6" stroke-opacity="0.5" stroke-dasharray="26 14"/>
       <circle cx="600" cy="470" r="46" fill="none" stroke="${p.line}" stroke-width="2"/>
       <path d="M600 430 L620 470 L600 510 L580 470 Z" fill="${p.line}" fill-opacity="0.7"/>
       <text x="600" y="640" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="26" fill="${p.line}" fill-opacity="0.7" letter-spacing="4">PLOTTED · SURVEYED · REGISTERED</text>
       <g transform="translate(880,260)"><circle r="30" fill="none" stroke="${p.line}" stroke-width="2"/><path d="M0 -42 L10 0 L0 42 L-10 0 Z" fill="${p.line}" fill-opacity="0.5"/><text y="-48" text-anchor="middle" font-family="Georgia, serif" font-size="22" fill="${p.line}">N</text></g>
     </g>
     <rect width="${W}" height="${H}" fill="url(#vig)"/>`
  );
}

// ---- Navigation / astrolabe / yantra instruments -----------------------------
function instrument(p) {
  return (
    ground(p, 710, 280) +
    `<circle cx="600" cy="430" r="190" fill="${p.bg1}" fill-opacity="0.74" stroke="${p.line}" stroke-width="3"/>
     <circle cx="600" cy="430" r="160" fill="none" stroke="${p.line}" stroke-width="1.6" stroke-opacity="0.7"/>
     <circle cx="600" cy="430" r="120" fill="none" stroke="${p.line}" stroke-width="1.4" stroke-opacity="0.6"/>
     <circle cx="600" cy="430" r="70" fill="none" stroke="${p.line}" stroke-width="1.4" stroke-opacity="0.6"/>
     ${Array.from({ length: 24 }, (_, i) => {
       const a = (i / 24) * Math.PI * 2;
       return `<line x1="${600 + Math.cos(a) * 160}" y1="${430 + Math.sin(a) * 160}" x2="${600 + Math.cos(a) * 190}" y2="${430 + Math.sin(a) * 190}" stroke="${p.line}" stroke-width="${i % 6 === 0 ? 3 : 1.4}" stroke-opacity="0.8"/>`;
     }).join("")}
     ${Array.from({ length: 6 }, (_, i) => {
       const a = (i / 6) * Math.PI * 2;
       return `<circle cx="${600 + Math.cos(a) * 120}" cy="${430 + Math.sin(a) * 120}" r="30" fill="none" stroke="${p.line}" stroke-width="1.6" stroke-opacity="0.75"/>`;
     }).join("")}
     <circle cx="600" cy="430" r="30" fill="${p.line}" fill-opacity="0.18" stroke="${p.line}" stroke-width="2.4"/>
     <line x1="600" y1="430" x2="760" y2="330" stroke="${p.line}" stroke-width="5" stroke-linecap="round"/>
     <line x1="600" y1="430" x2="440" y2="500" stroke="${p.line}" stroke-width="3" stroke-linecap="round"/>
     <circle cx="600" cy="430" r="10" fill="${p.line}"/>
     <path d="M500 640 L600 600 L700 640 L600 690 Z" fill="${p.bg1}" stroke="${p.line}" stroke-width="2.6"/>
     <path d="M600 600 V540" stroke="${p.line}" stroke-width="4"/>
     <rect x="470" y="680" width="260" height="26" rx="6" fill="${p.bg1}" stroke="${p.line}" stroke-width="2.6"/>` +
    shade(p)
  );
}

// ---- Telescope ---------------------------------------------------------------
function telescope(p) {
  return (
    ground(p, 730, 300) +
    `<line x1="600" y1="470" x2="440" y2="700" stroke="${p.line}" stroke-width="8" stroke-linecap="round"/>
     <line x1="600" y1="470" x2="760" y2="700" stroke="${p.line}" stroke-width="8" stroke-linecap="round"/>
     <line x1="600" y1="470" x2="600" y2="720" stroke="${p.line}" stroke-width="8" stroke-linecap="round"/>
     <path d="M600 470 L560 690" stroke="${p.line}" stroke-width="3" stroke-opacity="0.6"/>
     <circle cx="600" cy="470" r="22" fill="${p.bg1}" stroke="${p.line}" stroke-width="3"/>
     <g transform="rotate(-32 600 400)">
       <rect x="360" y="360" width="440" height="70" rx="14" fill="${p.bg1}" fill-opacity="0.85" stroke="${p.line}" stroke-width="2.8"/>
       <rect x="800" y="340" width="70" height="110" rx="10" fill="${p.bg1}" stroke="${p.line}" stroke-width="2.8"/>
       <rect x="250" y="386" width="110" height="22" rx="8" fill="${p.bg1}" stroke="${p.line}" stroke-width="2.6"/>
       <rect x="430" y="348" width="40" height="94" rx="6" fill="${p.bg1}" stroke="${p.line}" stroke-width="2.4"/>
       <rect x="630" y="348" width="20" height="94" rx="6" fill="${p.line}" fill-opacity="0.3" stroke="${p.line}" stroke-width="2"/>
       <circle cx="420" cy="395" r="10" fill="${p.line}" fill-opacity="0.7"/>
     </g>` +
    shade(p)
  );
}

// ---- Globe ---------------------------------------------------------------------
function globe(p) {
  return (
    ground(p, 730, 240) +
    `<circle cx="600" cy="420" r="200" fill="${p.bg1}" fill-opacity="0.8" stroke="${p.line}" stroke-width="3"/>
     <ellipse cx="600" cy="420" rx="200" ry="60" fill="none" stroke="${p.line}" stroke-width="1.4" stroke-opacity="0.6"/>
     <ellipse cx="600" cy="420" rx="200" ry="128" fill="none" stroke="${p.line}" stroke-width="1.2" stroke-opacity="0.45"/>
     <ellipse cx="600" cy="420" rx="70" ry="200" fill="none" stroke="${p.line}" stroke-width="1.4" stroke-opacity="0.6"/>
     <ellipse cx="600" cy="420" rx="140" ry="200" fill="none" stroke="${p.line}" stroke-width="1.2" stroke-opacity="0.45"/>
     <line x1="600" y1="200" x2="600" y2="640" stroke="${p.line}" stroke-width="1.2" stroke-opacity="0.5"/>
     <path d="M470 330 C500 300 560 296 590 316 C610 330 600 366 580 380 C560 394 530 380 520 400 C512 418 490 430 470 416 C450 400 446 352 470 330 Z" fill="${p.line}" fill-opacity="0.2" stroke="${p.line}" stroke-width="1.8"/>
     <path d="M640 460 C670 440 720 450 730 480 C736 506 710 530 680 526 C652 522 630 500 640 460 Z" fill="${p.line}" fill-opacity="0.2" stroke="${p.line}" stroke-width="1.8"/>
     <path d="M640 260 C704 320 744 420 744 520 L780 520 C776 420 738 320 668 250 Z" fill="${p.line}" fill-opacity="0.55" stroke="${p.line}" stroke-width="2"/>
     <path d="M600 620 L560 700 L640 700 Z" fill="${p.bg1}" stroke="${p.line}" stroke-width="2.8"/>
     <rect x="500" y="700" width="200" height="26" rx="6" fill="${p.bg1}" stroke="${p.line}" stroke-width="2.8"/>
     <circle cx="600" cy="196" r="14" fill="${p.bg1}" stroke="${p.line}" stroke-width="3"/>` +
    shade(p)
  );
}

// ---- Gem / solitaire ------------------------------------------------------------
function gem(p) {
  return (
    ground(p, 720, 280) +
    `<g transform="translate(600 430)">
       <path d="M0 -190 L180 -70 L130 110 L0 200 L-130 110 L-180 -70 Z" fill="${p.bg1}" fill-opacity="0.8" stroke="${p.line}" stroke-width="3"/>
       <path d="M0 -190 L-70 -70 L0 -30 L70 -70 Z M-180 -70 L-70 -70 M180 -70 L70 -70 M-70 -70 L-130 110 M70 -70 L130 110 M0 -30 L-130 110 M0 -30 L130 110 M0 -30 L0 200" fill="none" stroke="${p.line}" stroke-width="1.8" stroke-opacity="0.85"/>
       <path d="M0 -190 L-70 -70 L0 -30 Z" fill="${p.line}" fill-opacity="0.25"/>
       <path d="M0 -30 L70 -70 L130 110 L0 200 Z" fill="${p.line}" fill-opacity="0.12"/>
       <path d="M-180 -70 L-70 -70 L-130 110 Z" fill="${p.line}" fill-opacity="0.18"/>
       <circle cx="-30" cy="-140" r="6" fill="${p.line}" fill-opacity="0.9"/>
       <circle cx="90" cy="-40" r="4" fill="${p.line}" fill-opacity="0.8"/>
       ${Array.from({ length: 8 }, (_, i) => {
         const a = (i / 8) * Math.PI * 2;
         return `<line x1="${Math.cos(a) * 210}" y1="${Math.sin(a) * 210}" x2="${Math.cos(a) * 236}" y2="${Math.sin(a) * 236}" stroke="${p.line}" stroke-width="2" stroke-opacity="0.55"/>`;
       }).join("")}
     </g>` +
    shade(p)
  );
}

// ---- Jewelled pendant -------------------------------------------------------------
function pendant(p) {
  let chain = "";
  for (let i = 0; i < 26; i++) {
    const t = i / 25;
    const x = 380 + t * 440;
    const y = 170 + Math.sin(t * Math.PI) * 190;
    chain += `<ellipse cx="${x}" cy="${y}" rx="9" ry="5" transform="rotate(${(t - 0.5) * 110} ${x} ${y})" fill="none" stroke="${p.line}" stroke-width="1.6" stroke-opacity="0.7"/>`;
  }
  return (
    ground(p, 710, 240) +
    chain +
    `<path d="M600 360 L710 470 L600 700 L490 470 Z" fill="${p.bg1}" fill-opacity="0.85" stroke="${p.line}" stroke-width="3"/>
     <path d="M600 400 L670 470 L600 630 L530 470 Z" fill="${p.line}" fill-opacity="0.14" stroke="${p.line}" stroke-width="2"/>
     <path d="M600 360 L600 700 M490 470 L710 470 M600 360 L530 470 L600 630 L670 470 Z" fill="none" stroke="${p.line}" stroke-width="1.4" stroke-opacity="0.7"/>
     ${Array.from({ length: 12 }, (_, i) => {
       const a = (i / 12) * Math.PI * 2;
       return `<circle cx="${600 + Math.cos(a) * 128}" cy="470" r="7" fill="${p.line}" fill-opacity="0.5"/>`;
     }).join("")}
     <circle cx="600" cy="356" r="16" fill="none" stroke="${p.line}" stroke-width="3"/>
     <circle cx="470" cy="690" r="10" fill="${p.line}" fill-opacity="0.6"/>
     <circle cx="730" cy="690" r="10" fill="${p.line}" fill-opacity="0.6"/>` +
    shade(p)
  );
}

// ---- Hi-fi speaker / audio ----------------------------------------------------------
function audio(p) {
  return (
    ground(p, 720, 260) +
    `<rect x="420" y="210" width="360" height="520" rx="26" fill="${p.bg1}" fill-opacity="0.84" stroke="${p.line}" stroke-width="3"/>
     <circle cx="600" cy="360" r="86" fill="${p.bg1}" stroke="${p.line}" stroke-width="3"/>
     <circle cx="600" cy="360" r="56" fill="none" stroke="${p.line}" stroke-width="2" stroke-opacity="0.8"/>
     <circle cx="600" cy="360" r="26" fill="${p.line}" fill-opacity="0.3" stroke="${p.line}" stroke-width="2"/>
     <circle cx="600" cy="600" r="104" fill="${p.bg1}" stroke="${p.line}" stroke-width="3"/>
     <circle cx="600" cy="600" r="76" fill="none" stroke="${p.line}" stroke-width="2" stroke-opacity="0.8"/>
     <circle cx="600" cy="600" r="42" fill="${p.line}" fill-opacity="0.24" stroke="${p.line}" stroke-width="2.4"/>
     <circle cx="600" cy="600" r="12" fill="${p.line}"/>
     <rect x="450" y="220" width="40" height="40" rx="8" fill="none" stroke="${p.line}" stroke-width="2"/>
     <rect x="710" y="220" width="40" height="40" rx="8" fill="none" stroke="${p.line}" stroke-width="2"/>
     <path d="M700 240 h40 M720 228 v24" stroke="${p.line}" stroke-width="2"/>` +
    shade(p)
  );
}

// ---- Film projector / cinema ----------------------------------------------------------
function projector(p) {
  return (
    ground(p, 710, 300) +
    `<rect x="330" y="390" width="420" height="250" rx="18" fill="${p.bg1}" fill-opacity="0.84" stroke="${p.line}" stroke-width="2.8"/>
     <circle cx="450" cy="280" r="96" fill="${p.bg1}" fill-opacity="0.84" stroke="${p.line}" stroke-width="2.8"/>
     <circle cx="450" cy="280" r="70" fill="none" stroke="${p.line}" stroke-width="1.8" stroke-opacity="0.8"/>
     <circle cx="450" cy="280" r="26" fill="${p.line}" fill-opacity="0.3"/>
     <circle cx="690" cy="300" r="70" fill="${p.bg1}" fill-opacity="0.84" stroke="${p.line}" stroke-width="2.8"/>
     <circle cx="690" cy="300" r="48" fill="none" stroke="${p.line}" stroke-width="1.6" stroke-opacity="0.8"/>
     <circle cx="690" cy="300" r="18" fill="${p.line}" fill-opacity="0.3"/>
     <rect x="750" y="470" width="130" height="70" rx="14" fill="${p.bg1}" stroke="${p.line}" stroke-width="2.8"/>
     <circle cx="800" cy="505" r="22" fill="none" stroke="${p.line}" stroke-width="2.4"/>
     <path d="M790 505 h20 M800 495 v20" stroke="${p.line}" stroke-width="2"/>
     <path d="M880 490 L980 420 L990 690 L880 620 Z" fill="${p.line}" fill-opacity="0.08" stroke="${p.line}" stroke-width="1.8" stroke-dasharray="6 8"/>
     <circle cx="470" cy="470" r="16" fill="none" stroke="${p.line}" stroke-width="2.4"/>
     <circle cx="530" cy="470" r="16" fill="none" stroke="${p.line}" stroke-width="2.4"/>
     <circle cx="590" cy="470" r="16" fill="none" stroke="${p.line}" stroke-width="2.4"/>
     <rect x="380" y="640" width="46" height="24" rx="6" fill="${p.bg1}" stroke="${p.line}" stroke-width="2.6"/>
     <rect x="660" y="640" width="46" height="24" rx="6" fill="${p.bg1}" stroke="${p.line}" stroke-width="2.6"/>` +
    shade(p)
  );
}

// ---- Painting on easel ------------------------------------------------------------
function easel(p, seed) {
  const r = rng(seed);
  let strokes = "";
  for (let i = 0; i < 12; i++) {
    const x1 = 420 + r() * 280;
    const y1 = 240 + r() * 300;
    strokes += `<path d="M${x1} ${y1} q ${20 - r() * 40} ${40 + r() * 40} ${50 - r() * 100} ${90 + r() * 60}" fill="none" stroke="${p.line}" stroke-width="${2 + r() * 4}" stroke-opacity="${0.25 + r() * 0.4}" stroke-linecap="round"/>`;
  }
  return (
    ground(p, 730, 300) +
    `<line x1="600" y1="190" x2="520" y2="720" stroke="${p.line}" stroke-width="7" stroke-linecap="round"/>
     <line x1="600" y1="190" x2="690" y2="720" stroke="${p.line}" stroke-width="7" stroke-linecap="round"/>
     <line x1="600" y1="300" x2="600" y2="740" stroke="${p.line}" stroke-width="5" stroke-linecap="round"/>
     <rect x="380" y="250" width="440" height="380" rx="6" fill="${p.bg1}" fill-opacity="0.9" stroke="${p.line}" stroke-width="3"/>
     <rect x="404" y="274" width="392" height="332" fill="${p.line}" fill-opacity="0.06" stroke="${p.line}" stroke-width="1.6" stroke-opacity="0.8"/>
     ${strokes}
     <circle cx="700" cy="340" r="34" fill="${p.line}" fill-opacity="0.2"/>
     <path d="M430 560 L520 470 L590 520 L670 420 L780 540" fill="none" stroke="${p.line}" stroke-width="2.2" stroke-opacity="0.85"/>
     <rect x="360" y="640" width="480" height="22" rx="5" fill="${p.bg1}" stroke="${p.line}" stroke-width="2.6"/>
     <circle cx="330" cy="660" r="12" fill="${p.line}" fill-opacity="0.4"/><circle cx="870" cy="660" r="12" fill="${p.line}" fill-opacity="0.4"/>` +
    shade(p)
  );
}

// ---- Diamond solitaire ring (for jewellery extra) ------------------------------------
function ring(p) {
  return (
    ground(p, 700, 240) +
    `<ellipse cx="600" cy="560" rx="150" ry="120" fill="none" stroke="${p.line}" stroke-width="18" stroke-opacity="0.9"/>
     <ellipse cx="600" cy="560" rx="150" ry="120" fill="none" stroke="${p.line}" stroke-width="4" stroke-opacity="0.5" transform="translate(0 -6)"/>
     <path d="M600 240 L700 330 L640 440 L560 440 L500 330 Z" fill="${p.line}" fill-opacity="0.12" stroke="${p.line}" stroke-width="3"/>
     <path d="M600 240 L560 330 L600 360 L640 330 Z M600 360 V440 M500 330 H700 M560 330 L560 440 M640 330 L640 440" fill="none" stroke="${p.line}" stroke-width="1.8" stroke-opacity="0.85"/>
     <path d="M560 440 L600 440 L600 500 L640 440 L640 500 Z" fill="none" stroke="${p.line}" stroke-width="2.4"/>
     <path d="M520 440 h160" stroke="${p.line}" stroke-width="2.4"/>` +
    shade(p)
  );
}

// ===========================================================================
// Manifest — one entry per generated lot plate
// ===========================================================================
const LOTS = [
  // Vehicles
  { id: "vehicle-heritage-sedan", fn: sedan, pal: "ink", label: "Plate IV · Touring Saloon, 1948" },
  { id: "vehicle-classic-coupe", fn: coupe, pal: "wine", label: "Plate XII · Grand Tourer Coupé, 1962" },
  { id: "vehicle-heritage-suv", fn: suv, pal: "slate", label: "Plate VII · Overland Utility, 1966" },
  { id: "vehicle-roadster", fn: coupe, pal: "ember", label: "Plate XIX · Roadster, 1959" },
  { id: "vehicle-motorcycle", fn: motorcycle, pal: "ink", label: "Plate IX · Café Racer, 1971" },
  { id: "vehicle-yacht", fn: yacht, pal: "teal", label: "Plate XXII · Motor Yacht, 1968" },
  { id: "vehicle-plane", fn: plane, pal: "slate", label: "Plate XXXI · Tourer Aircraft, 1944" },
  // Real estate
  { id: "estate-villa", fn: temple, pal: "moss", label: "Plate II · Gabled Villa, Goa" },
  { id: "estate-plot", fn: plot, pal: "ink", label: "Plate XVI · Surveyed Land Parcel" },
  { id: "estate-apartment", fn: pillar, pal: "slate", label: "Plate XXIV · Sky Residence, Mumbai" },
  { id: "estate-farmhouse", fn: pillar, pal: "moss", label: "Plate XXVII · Orchard Estate, Nashik" },
  // Industrial
  { id: "industrial-turbine", fn: instrument, pal: "slate", label: "Plate VIII · Steam Turbine Rotor" },
  { id: "industrial-lathe", fn: projector, pal: "slate", label: "Plate XVIII · Toolroom Lathe, 1974" },
  { id: "industrial-compressor", fn: audio, pal: "ink", label: "Plate XXVI · Heavy Air Compressor" },
  { id: "industrial-loom", fn: projector, pal: "moss", label: "Plate XXX · Power Loom Unit" },
  // Electronics
  { id: "electronics-camera", fn: camera, pal: "slate", label: "Plate V · Rangefinder Camera, 1957" },
  { id: "electronics-radio", fn: radio, pal: "ember", label: "Plate XI · Valve Radio Receiver" },
  { id: "electronics-gramophone", fn: gramophone, pal: "wine", label: "Plate III · Horn Gramophone, 1926" },
  { id: "electronics-audio", fn: audio, pal: "ink", label: "Plate XIV · Studio Monitor Loudspeaker" },
  { id: "electronics-projector", fn: projector, pal: "plum", label: "Plate XXVIII · 16mm Film Projector" },
  // Collectibles
  { id: "collectibles-typewriter", fn: typewriter, pal: "moss", label: "Plate VI · Portable Typewriter, 1938" },
  { id: "collectibles-stamp", fn: (p, s) => stamp(p, s, "INDIA POSTAGE"), pal: "wine", label: "Plate X · Rare Postage Issue" },
  { id: "collectibles-map", fn: map, pal: "ember", label: "Plate XV · Surveyed Territory Map" },
  { id: "collectibles-pocketwatch", fn: pocketwatch, pal: "ink", label: "Plate XXI · Lever Escapement Pocket Watch" },
  { id: "collectibles-telescope", fn: telescope, pal: "indigo", label: "Plate XXV · Brass Refracting Telescope" },
  { id: "collectibles-globe", fn: globe, pal: "ember", label: "Plate XXIX · Library Terrestrial Globe" },
  // Antiques
  { id: "antiques-bust", fn: bust, pal: "slate", label: "Plate XIII · Carved Marble Portrait Bust" },
  { id: "antiques-urn", fn: urn, pal: "ember", label: "Plate XVII · Engraved Brass Vessel" },
  { id: "antiques-teapot", fn: teapot, pal: "slate", label: "Plate XX · Sterling Tea Service" },
  { id: "antiques-sword", fn: sword, pal: "ink", label: "Plate XXIII · Ceremonial Talwar" },
  { id: "antiques-idol", fn: idol, pal: "wine", label: "Plate XXVIIB · Bronze Deity Figure" },
  { id: "antiques-lamp", fn: lamp, pal: "ember", label: "Plate XXXII · Temple Lotus Lamp" },
  // Furniture
  { id: "furniture-armchair", fn: armchair, pal: "wine", label: "Plate I · Upholstered Club Armchair" },
  { id: "furniture-desk", fn: desk, pal: "moss", label: "Plate XXIXB · Roll-Top Writing Bureau" },
  { id: "furniture-rug", fn: rug, pal: "wine", label: "Plate XXXIII · Hand-Knotted Carpet" },
  { id: "furniture-piano", fn: piano, pal: "ink", label: "Plate XXVI B · Concert Grand Piano" },
  // Art (plates used as secondary views)
  { id: "art-easel-still", fn: easel, pal: "ember", label: "Studio View" },
  { id: "art-portrait-study", fn: bust, pal: "plum", label: "Plate VII B · Portrait Study, Gouache" },
  { id: "art-landscape-monsoon", fn: easel, pal: "teal", label: "Plate IX B · Monsoon Landscape, Oil on Board" },
  // Jewellery extra
  { id: "jewellery-gem", fn: gem, pal: "teal", label: "Plate XXIII B · Faceted Solitaire" },
  { id: "jewellery-pendant", fn: pendant, pal: "plum", label: "Plate XXV B · Pavé Pendant" },
  { id: "jewellery-ring-solitaire", fn: ring, pal: "slate", label: "Plate XXVIII B · Solitaire Ring" },
  // Watches extra
  { id: "watch-pocket", fn: pocketwatch, pal: "wine", label: "Plate XV B · Cartouche Pocket Watch" },
  // Music / instruments
  { id: "music-guitar", fn: guitar, pal: "ember", label: "Plate XXXIV · Concert Acoustic Guitar" },
];

// ---------------------------------------------------------------------------
const only = new Set(process.argv.slice(2));
let count = 0;

for (const lot of LOTS) {
  if (only.size && !only.has(lot.id)) continue;
  const p = PALETTES[lot.pal];
  const seed = h2(lot.id);
  const inner = lot.fn(p, seed);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    ${defs(p, seed)}
    ${backdrop(p)}
    ${inner}
    <rect width="${W}" height="${H}" fill="url(#vig)"/>
    ${frame(p, lot.label)}
    <rect width="${W}" height="${H}" filter="url(#grain)" opacity="0.55"/>
  </svg>`;
  const resvg = new Resvg(svg, {
    fitTo: { mode: "width", value: 1200 },
    font: { loadSystemFonts: true, defaultFontFamily: "DejaVu Serif" },
  });
  const png = resvg.render();
  const out = path.join(OUT, `${lot.id}.png`);
  fs.writeFileSync(out, png.asPng());
  count++;
  console.log("✓", lot.id, `${(fs.statSync(out).size / 1024).toFixed(0)} KB`);
}
console.log(`Done: ${count} plates`);
