import { Svg, type P } from "@/components/icons";

// Свои иконки раздела «Курсы» (в общем наборе их нет).
export const LI = {
  ChevronUp: (p: P) => <Svg {...p}><path d="m6 15 6-6 6 6" /></Svg>,
  Video: (p: P) => <Svg {...p}><rect x="2.5" y="5" width="19" height="14" rx="2.5" /><path d="m10 9 5 3-5 3z" /></Svg>,
  Quiz: (p: P) => <Svg {...p}><rect x="4" y="3" width="16" height="18" rx="2" /><path d="m7.5 9 1.5 1.5L12 7.5M7.5 15.5l1.5 1.5 3-3M14 9h3M14 16h3" /></Svg>,
  Code: (p: P) => <Svg {...p}><path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14" /></Svg>,
  Open: (p: P) => <Svg {...p}><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z" /><path d="M13.5 6.5l4 4" /></Svg>,
  Print: (p: P) => <Svg {...p}><path d="M6 9V3h12v6" /><rect x="3" y="9" width="18" height="8" rx="2" /><path d="M6 14h12v7H6z" /></Svg>,
  Key: (p: P) => <Svg {...p}><circle cx="8" cy="15" r="4" /><path d="m11 12 9-9M17 6l3 3M15 8l2 2" /></Svg>,
  Steps: (p: P) => <Svg {...p}><path d="M4 6h4v4H4zM10 14h4v4h-4zM16 6h4v4h-4z" /><path d="M8 8h8M12 10v4" /></Svg>,
  Shuffle: (p: P) => <Svg {...p}><path d="M3 7h3.5c4 0 5 10 9.5 10H21M3 17h3.5c1.6 0 2.7-1.6 3.6-3.5M14 10.5c.8-1.9 1.9-3.5 3.5-3.5H21" /><path d="m18 4 3 3-3 3M18 14l3 3-3 3" /></Svg>,
  Flip: (p: P) => <Svg {...p}><path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5" /><path d="M20 4v4.5h-4.5M20 12a8 8 0 0 1-13.7 5.6L4 15.5" /><path d="M4 20v-4.5h4.5" /></Svg>,
  Medal: (p: P) => <Svg {...p}><circle cx="12" cy="14" r="6" /><path d="M8.5 9.2 6 3h4l2 4.5L14 3h4l-2.5 6.2" /><path d="m12 11.5.9 1.8 2 .3-1.4 1.4.3 2-1.8-.9-1.8.9.3-2-1.4-1.4 2-.3z" /></Svg>,
  Rocket: (p: P) => <Svg {...p}><path d="M5 15c-1.5 1.5-2 5-2 5s3.5-.5 5-2" /><path d="M9 15 7 13c1.5-5 6-10 14-10-0 8-5 12.5-10 14z" /><circle cx="15" cy="9" r="1.6" /></Svg>,
};
