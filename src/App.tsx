import React, {
  memo,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import confetti from "canvas-confetti";
import { lofiBgm } from "./audio";
import watercolorCakeImg from "./assets/images/watercolor_cake_foliage_1796494574403.jpg";

const TIA_PHOTO_URL = "/assets/aistudio/IMG_20261206_011653_570633aa.jpg";

const TARGET_UNLOCK_ISO = "2026-12-08T22:00:00+07:00";
const TARGET_UNLOCK_MS = new Date(TARGET_UNLOCK_ISO).getTime();

function getWibTimeParts(utcMs: number) {
  // WIB (Asia/Jakarta) is strictly UTC+7 year-round with no daylight saving offset
  const wib = new Date(utcMs + 7 * 60 * 60 * 1000);
  return {
    hours: wib.getUTCHours(),
    minutes: wib.getUTCMinutes(),
    seconds: wib.getUTCSeconds(),
  };
}

function getCountdownParts(nowMs: number) {
  const remainingMs = Math.max(0, TARGET_UNLOCK_MS - nowMs);
  const totalSeconds = Math.floor(remainingMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds, isComplete: remainingMs === 0 };
}

// =========================================================================
// KONFIGURASI UTAMA
// =========================================================================
const CONFIG = {
  letterTitle: "Untuk Tia, di Penghujung Hari",
  letterBody: `Ada satu hal ni yang sebenarnya udah lama kali pengen aku omongin, tapi bingung mau mulai dari mana hehee.
sebenrnya udah setahun lo aku mendem perasaan ini ke kamu hihi
tapi maap ya tia aga lancang,emm gimana lgi yaa ga bisa pendem terlalu lama juga rasa ini🤭

pas pertama kali aku liat kamu di depan APt belakang,waktu aku baru masuk, aku udah ke-trigger lo.Apalagi pas lihat mata plus senyum manis kamuu. hahah, rasanya mau jungkir balik aku dibuatnya. 😂

Setiap lihat senyum kamu, entah kenapa aku jadi lebih semangat buat jalanin hari-hariku. Sesimpel itu, tapi efeknya lumayan juga ternyata. hahaha.

Oh iya, cewek yang pernah aku ceritain ke kamu itu, yaaa... ternyata kamu orangnya, looo! Hmmm! 😤😂

Sebenarnya aku juga gengsi sih ngomongnya langsung, belum lagi takut kamu malah ilfil dengernya. Wkwkwk. Makanya aku pilih sampein lewat surat kecil ini aja.

Dah, itu aja la. Malu aku, nanti dikira buaya pula aku ini haha,tia semoga kamu paham maksud dan tujuan aku yaa,aku ga maksa kalo emng kmu keberatan,sengganya aku uda bisa ungkapin isi hati aku,walaupun dalam surat kecil ini hihi,dan aku sangat mengharapkan kmu jugaa ngerasain hal sama kaya aku

sekali lagi, selamat ulang tahun yaa,Tia. Semoga hari-harimu selalu dipenuhi hal-hal baik, selalu bahagia, dan semoga  yang tersemogakan tersemogakan amiin
stay healthy Tia🤍`,
};

type PageId =
  | "page-cover"
  | "page-greeting"
  | "page-gate"
  | "page-letter"
  | `page-letter-${number}`;
type UnlockMethod = "time" | "tapped" | null;

interface LetterPageChunk {
  showTitle: boolean;
  paragraphs: string[];
}

const RAW_CONFIG_PARAGRAPHS = CONFIG.letterBody
  .split("\n\n")
  .filter((p) => p.trim().length > 0);

const DEFAULT_LETTER_PAGES: LetterPageChunk[] = [
  {
    showTitle: true,
    paragraphs: [RAW_CONFIG_PARAGRAPHS[0], RAW_CONFIG_PARAGRAPHS[1]],
  },
  {
    showTitle: false,
    paragraphs: [RAW_CONFIG_PARAGRAPHS[2], RAW_CONFIG_PARAGRAPHS[3]],
  },
  {
    showTitle: false,
    paragraphs: [
      RAW_CONFIG_PARAGRAPHS[4],
      RAW_CONFIG_PARAGRAPHS[5],
      RAW_CONFIG_PARAGRAPHS[6],
    ],
  },
];

function paginateLetterContent(
  stageWidth: number,
  stageHeight: number,
): LetterPageChunk[] {
  const rawParagraphs = RAW_CONFIG_PARAGRAPHS;
  if (typeof document === "undefined" || stageWidth <= 0 || stageHeight <= 0) {
    return DEFAULT_LETTER_PAGES;
  }

  const isSm = typeof window !== "undefined" && window.innerWidth >= 640;
  const horizontalPad = isSm ? 96 : 64;
  // Account for equal top/bottom sheet padding (py-5/sm:py-6) + header ornaments + footer signature + clearance
  const verticalPad = isSm ? 144 : 124;
  const contentWidth = Math.min(Math.max(180, stageWidth - horizontalPad), 576);
  const maxHeight = Math.max(140, stageHeight - verticalPad);

  const measureBox = document.createElement("div");
  measureBox.style.position = "fixed";
  measureBox.style.left = "-99999px";
  measureBox.style.top = "0";
  measureBox.style.visibility = "hidden";
  measureBox.style.pointerEvents = "none";
  measureBox.style.width = `${contentWidth}px`;
  measureBox.style.boxSizing = "border-box";
  document.body.appendChild(measureBox);

  const fitsChunk = (chunk: LetterPageChunk): boolean => {
    measureBox.innerHTML = "";

    const outerWrap = document.createElement("div");
    outerWrap.className = "w-full max-w-xl mx-auto";

    if (chunk.showTitle) {
      const titleWrap = document.createElement("div");
      titleWrap.className = "text-center mb-3";
      const titleEl = document.createElement("h2");
      titleEl.className =
        "font-handwriting text-[30px] sm:text-[38px] font-bold text-[#3A271E] leading-[1.08]";
      titleEl.textContent = CONFIG.letterTitle;
      titleWrap.appendChild(titleEl);
      outerWrap.appendChild(titleWrap);
    }

    if (chunk.paragraphs.length > 0) {
      const bodyWrap = document.createElement("div");
      bodyWrap.className = "font-handwriting text-left";
      for (let i = 0; i < chunk.paragraphs.length; i++) {
        const p = document.createElement("p");
        p.className = `text-[18px] sm:text-[21px] text-[#3A271E] leading-[28px] sm:leading-[30px] ${
          i < chunk.paragraphs.length - 1 ? "mb-3" : "mb-0"
        }`;
        p.textContent = chunk.paragraphs[i];
        bodyWrap.appendChild(p);
      }
      outerWrap.appendChild(bodyWrap);
    }

    measureBox.appendChild(outerWrap);
    return measureBox.scrollHeight <= maxHeight;
  };

  try {
    const result: LetterPageChunk[] = [];
    let currentChunk: LetterPageChunk = { showTitle: true, paragraphs: [] };

    for (const para of rawParagraphs) {
      // 1. Try to add entire whole paragraph to current page
      if (
        fitsChunk({
          ...currentChunk,
          paragraphs: [...currentChunk.paragraphs, para],
        })
      ) {
        currentChunk.paragraphs.push(para);
        continue;
      }

      // If current page already has content, push it and start a new page
      if (currentChunk.paragraphs.length > 0) {
        result.push(currentChunk);
        currentChunk = { showTitle: false, paragraphs: [] };

        // Try adding the whole paragraph to the new empty page
        if (fitsChunk({ ...currentChunk, paragraphs: [para] })) {
          currentChunk.paragraphs.push(para);
          continue;
        }
      }

      // 2. Fallback only if a single paragraph alone exceeds an entire empty page:
      // Split paragraph cleanly at sentence boundaries (never mid-word)
      const sentences = para.match(/[^.!?]+[.!?]+(?:\s+|$)|[^.!?]+$/g) || [
        para,
      ];
      let sentenceIdx = 0;

      while (sentenceIdx < sentences.length) {
        let fitSentences: string[] = [];
        while (sentenceIdx < sentences.length) {
          const testSentences = [
            ...fitSentences,
            sentences[sentenceIdx].trim(),
          ].join(" ");
          if (
            fitsChunk({
              ...currentChunk,
              paragraphs: [...currentChunk.paragraphs, testSentences],
            })
          ) {
            fitSentences.push(sentences[sentenceIdx].trim());
            sentenceIdx++;
          } else {
            break;
          }
        }

        if (fitSentences.length > 0) {
          currentChunk.paragraphs.push(fitSentences.join(" "));
          if (sentenceIdx < sentences.length) {
            result.push(currentChunk);
            currentChunk = { showTitle: false, paragraphs: [] };
          }
        } else {
          if (currentChunk.paragraphs.length > 0) {
            result.push(currentChunk);
            currentChunk = { showTitle: false, paragraphs: [] };
          } else {
            currentChunk.paragraphs.push(sentences[sentenceIdx].trim());
            sentenceIdx++;
          }
        }
      }
    }

    if (currentChunk.paragraphs.length > 0 || currentChunk.showTitle) {
      result.push(currentChunk);
    }

    return result.length > 0 ? result : DEFAULT_LETTER_PAGES;
  } finally {
    measureBox.remove();
  }
}

const ROMANCE_CONFETTI_COLORS = [
  "#A84A44",
  "#C49B66",
  "#54704F",
  "#DF9A8E",
  "#6A4D3E",
];

const CandleFallbackIcon = memo(function CandleFallbackIcon({
  size = 36,
}: {
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        d="M12 2.2C12 2.2 9 5.6 9 7.8C9 9.4 10.35 10.7 12 10.7C13.65 10.7 15 9.4 15 7.8C15 5.6 12 2.2 12 2.2Z"
        fill="#F2B857"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <line
        x1="12"
        y1="10.7"
        x2="12"
        y2="12.7"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <rect
        x="8.4"
        y="12.7"
        width="7.2"
        height="9"
        rx="1.6"
        fill="#F4E5CE"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M8.5 16C10.5 17 13.5 15 15.5 16"
        stroke="#A84A44"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
});

const HOLE_INDICES = Array.from({ length: 13 }, (_, idx) => idx);

/* Punched circular holes printed on each individual page sheet */
const BookSheetHoles = memo(function BookSheetHoles() {
  return (
    <div
      className="pointer-events-none absolute left-3 sm:left-4 top-5 bottom-5 w-5 flex flex-col justify-between items-center z-20"
      aria-hidden="true"
    >
      {HOLE_INDICES.map((idx) => (
        <div
          key={idx}
          className="relative w-3.5 h-3.5 sm:w-4 sm:h-4 flex items-center justify-center"
        >
          <span className="book-punch-hole w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full block" />
        </div>
      ))}
    </div>
  );
});

/* Stationary 3D antique-brass binder rings anchored on the left spine */
const BookSpineRings = memo(function BookSpineRings() {
  return (
    <div
      className="pointer-events-none absolute left-3 sm:left-4 top-5 bottom-5 w-5 flex flex-col justify-between items-center z-40"
      aria-hidden="true"
    >
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <defs>
          <linearGradient
            id="book-ring-metal"
            x1="0%"
            y1="0%"
            x2="0%"
            y2="100%"
          >
            <stop offset="0%" stopColor="#6B4D2B" />
            <stop offset="28%" stopColor="#F5DFB8" />
            <stop offset="52%" stopColor="#C89E64" />
            <stop offset="82%" stopColor="#866238" />
            <stop offset="100%" stopColor="#4F371D" />
          </linearGradient>
        </defs>
      </svg>

      {HOLE_INDICES.map((idx) => (
        <div
          key={idx}
          className="relative w-3.5 h-3.5 sm:w-4 sm:h-4 flex items-center justify-center"
        >
          <svg
            viewBox="0 0 40 20"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="pointer-events-none absolute right-[5px] sm:right-[6px] top-1/2 -translate-y-1/2 w-[31px] h-[16px] sm:w-[37px] sm:h-[19px] overflow-visible"
          >
            <path
              d="M 4.2 11 C 4.5 15.6, 8.8 16.6, 12.2 15.2"
              stroke="#573D22"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            <path
              d="M 4 11 C 4.8 3.2, 27.5 3.2, 34 10.6"
              stroke="url(#book-ring-metal)"
              strokeWidth="3.6"
              strokeLinecap="round"
            />
            <path
              d="M 6.2 8.2 C 9.5 4.6, 25 4.4, 31.8 8.8"
              stroke="#FFF6E5"
              strokeWidth="1"
              strokeLinecap="round"
              opacity="0.82"
            />
          </svg>
        </div>
      ))}
    </div>
  );
});

/* Classic vertical notebook margin line separating punched edge and writing area */
const BookMarginLine = memo(function BookMarginLine() {
  return (
    <div
      className="pointer-events-none absolute left-9 sm:left-12 top-0 bottom-0 w-[1px] bg-[#C8766A]/35 z-10"
      aria-hidden="true"
    />
  );
});

/* Consistent hand-drawn header shared across all inner pages */
const BookPageHeader = memo(function BookPageHeader() {
  return (
    <div className="w-full max-w-4xl mx-auto flex items-center justify-between relative z-10 shrink-0">
      <svg
        width="32"
        height="28"
        viewBox="0 0 46 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M17 10C16 7 19 5 18 2M23 11C22 8 25 6 24 3"
          stroke="#A84A44"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <path
          d="M10 16H30V25C30 30.5 25.5 34 20 34C14.5 34 10 30.5 10 25V16Z"
          fill="#EFE2D0"
          stroke="#4D3428"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M30 18.5H33C35.2 18.5 36.5 20 36.5 22C36.5 24 35.2 25.5 33 25.5H30"
          stroke="#4D3428"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M7 35.5C13 36.5 27 36.5 33 35.5"
          stroke="#4D3428"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>

      <svg
        width="32"
        height="30"
        viewBox="0 0 44 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M8 22L33 13L36 27L10 32L8 22Z"
          fill="#F3E2D0"
          stroke="#4D3428"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M8 22C14 15 24 11 33 13"
          stroke="#4D3428"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M10 27L34.5 20.5"
          stroke="#A84A44"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <circle
          cx="22"
          cy="12"
          r="2.3"
          fill="#DF8A7B"
          stroke="#4D3428"
          strokeWidth="1.2"
        />
      </svg>
    </div>
  );
});

/* Consistent signature footer shared across all inner pages */
const BookPageFooter = memo(function BookPageFooter() {
  return (
    <div className="w-full max-w-4xl mx-auto flex justify-end shrink-0 relative z-10">
      <span className="font-handwriting text-base sm:text-lg text-[#7A5745]/90 tracking-wide">
        by bely fernando
      </span>
    </div>
  );
});

interface PenSegment {
  text: string;
  className?: string;
}

const GREETING_TITLE_SEGMENTS: PenSegment[] = [
  { text: "Happy Birthday! " },

  {
    text: " Mautia",
    className:
      "text-[#A84A44] underline decoration-[#C49B66]/65 decoration-wavy underline-offset-4",
  },
  { text: "🥳", className: "ml-1 text-2xl" },
];

const GREETING_BODY_SEGMENTS: PenSegment[] = [
  {
    text: "“Semoga di usia ke 27 ini, setiap langkah baikmu selalu dipermudah, hatimu senantiasa diliputi ketenangan, dan segala doa yang kamu simpan perlahan-lahan diijabah Allah SWT.”",
    className: "text-justify",
  },
  {
    text: "Amin.",
    className: "text-[#A84A44] font-bold",
  },
];

const countSegmentsChars = (segments: PenSegment[]) =>
  segments.reduce((acc, seg) => acc + seg.text.length, 0);

const GREETING_TITLE_TEXT = GREETING_TITLE_SEGMENTS.map((s) => s.text).join("");
const GREETING_BODY_TEXT = GREETING_BODY_SEGMENTS.map((s) => s.text).join("");
const GREETING_FULL_TEXT = GREETING_TITLE_TEXT + GREETING_BODY_TEXT;
const GREETING_TITLE_LEN = countSegmentsChars(GREETING_TITLE_SEGMENTS);
const TOTAL_PEN_CHARS = GREETING_FULL_TEXT.length;

function PenNibIcon() {
  // Sync phase to wall clock so remounting the nib on the next character keeps a continuous bobbing cycle
  const phaseOffset = useMemo(() => Math.round(performance.now() % 360), []);

  return (
    <span
      className="relative inline-block w-0 h-0 align-baseline overflow-visible pointer-events-none select-none z-30"
      aria-hidden="true"
    >
      <svg
        width="40"
        height="44"
        viewBox="0 0 40 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{ animationDelay: `-${phaseOffset}ms` }}
        className="quill-pen-writing absolute -left-0.5 -bottom-0.5"
      >
        <path
          d="M11 32C11.5 22.5 17 12.5 27.5 5.5C31.5 2.8 36 2 37.5 2.8C36.8 6.5 34.5 11.5 30.5 16L27 17L29.2 19.2C25.6 24.4 20.5 28.8 14 32.2L11 32Z"
          fill="#FFFDF6"
          stroke="#5A3E30"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        <path
          d="M12.5 31.8C17.5 26 23.5 19.5 33.5 9.5C30.8 14 27 19.5 22.5 24.5C19 28.2 15.6 30.8 12.5 31.8Z"
          fill="#EADAC0"
          fillOpacity="0.72"
        />
        <path
          d="M17.5 20.5L21 21.8M22 14.5L26 16M27.5 9L31.5 10.2"
          stroke="#C2AA88"
          strokeWidth="0.9"
          strokeLinecap="round"
        />
        <path
          d="M9 35.5C15 27.5 23.5 17.5 36.2 3.8"
          stroke="#6A4D3E"
          strokeWidth="1.45"
          strokeLinecap="round"
        />
        <path
          d="M2.2 42.4L7.2 34.2L10.4 37.2L2.2 42.4Z"
          fill="#DFBA78"
          stroke="#3A271E"
          strokeWidth="1.15"
          strokeLinejoin="round"
        />
        <path
          d="M2.2 42.4L6.8 37.8"
          stroke="#2D1B13"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

interface ParsedToken {
  token: string;
  isSpace: boolean;
  start: number;
  end: number;
  chars: string[];
}

interface ParsedSegment {
  className?: string;
  tokens: ParsedToken[];
}

function parseSegments(
  segments: PenSegment[],
  startOffset: number,
): ParsedSegment[] {
  let cursor = startOffset;
  return segments.map((seg) => {
    const rawTokens = seg.text.split(/(\s+)/);
    const tokens: ParsedToken[] = [];
    for (const token of rawTokens) {
      if (!token) continue;
      const chars = Array.from(token);
      const start = cursor;
      const end = cursor + chars.length;
      cursor = end;
      tokens.push({
        token,
        isSpace: /^\s+$/.test(token),
        start,
        end,
        chars,
      });
    }
    return { className: seg.className, tokens };
  });
}

/* Optimized PenWrittenText: renders finished & unwritten words as single nodes (90% fewer DOM elements) */
const PenWrittenText = memo(function PenWrittenText({
  segments,
  startOffset,
  visibleCount,
  isWriting,
}: {
  segments: PenSegment[];
  startOffset: number;
  visibleCount: number;
  isWriting: boolean;
}) {
  const parsed = useMemo(
    () => parseSegments(segments, startOffset),
    [segments, startOffset],
  );

  return (
    <>
      {parsed.map((seg, segIdx) => (
        <span key={segIdx} className={seg.className}>
          {seg.tokens.map((tok, tokIdx) => {
            const nibIdx = isWriting ? visibleCount - 1 : -1;
            const hasNibInside = nibIdx >= tok.start && nibIdx < tok.end;

            // Entire token already written and nib moved past it -> single flat text node!
            if (visibleCount >= tok.end && !hasNibInside) {
              return tok.isSpace ? (
                <React.Fragment key={tokIdx}>{tok.token}</React.Fragment>
              ) : (
                <span key={tokIdx} className="inline-block whitespace-nowrap">
                  {tok.token}
                </span>
              );
            }

            // Entire token not yet reached -> single hidden span preserving exact wrapping
            if (visibleCount <= tok.start) {
              return tok.isSpace ? (
                <span key={tokIdx} className="opacity-0">
                  {tok.token}
                </span>
              ) : (
                <span
                  key={tokIdx}
                  className="inline-block whitespace-nowrap opacity-0"
                >
                  {tok.token}
                </span>
              );
            }

            // Active token currently being written -> per-char split only for this single word
            if (tok.isSpace) {
              return (
                <React.Fragment key={tokIdx}>
                  {tok.chars.map((ch, cIdx) => {
                    const charIdx = tok.start + cIdx;
                    const visible = charIdx < visibleCount;
                    const isCurrent = isWriting && charIdx === visibleCount - 1;
                    return (
                      <React.Fragment key={cIdx}>
                        <span className={visible ? "opacity-100" : "opacity-0"}>
                          {ch}
                        </span>
                        {isCurrent && <PenNibIcon />}
                      </React.Fragment>
                    );
                  })}
                </React.Fragment>
              );
            }

            return (
              <span key={tokIdx} className="inline-block whitespace-nowrap">
                {tok.chars.map((ch, cIdx) => {
                  const charIdx = tok.start + cIdx;
                  const visible = charIdx < visibleCount;
                  const isCurrent = isWriting && charIdx === visibleCount - 1;
                  return (
                    <React.Fragment key={cIdx}>
                      <span
                        className={visible ? "pen-char-inked" : "opacity-0"}
                      >
                        {ch}
                      </span>
                      {isCurrent && <PenNibIcon />}
                    </React.Fragment>
                  );
                })}
              </span>
            );
          })}
        </span>
      ))}
    </>
  );
});

/* Isolated Greeting Pen Writer so typing ticks never re-render App or 3D book layers */
const GreetingPenSection = memo(function GreetingPenSection({
  isActive,
  progressRef,
  alreadyComplete,
  onComplete,
}: {
  isActive: boolean;
  progressRef: React.MutableRefObject<number>;
  alreadyComplete: boolean;
  onComplete: () => void;
}) {
  const [charIdx, setCharIdx] = useState<number>(() =>
    alreadyComplete ? TOTAL_PEN_CHARS : Math.max(0, progressRef.current),
  );

  useEffect(() => {
    if (alreadyComplete) {
      progressRef.current = TOTAL_PEN_CHARS;
      setCharIdx(TOTAL_PEN_CHARS);
      return;
    }

    if (!isActive) return;

    if (charIdx === 0) {
      // Gentle dwell time allowing Tia's photo to develop and settle before writing starts
      const startTimer = window.setTimeout(() => {
        progressRef.current = 1;
        setCharIdx(1);
      }, 650);
      return () => window.clearTimeout(startTimer);
    }

    if (charIdx >= TOTAL_PEN_CHARS) {
      progressRef.current = TOTAL_PEN_CHARS;
      onComplete();
      return;
    }

    const justWrittenChar = GREETING_FULL_TEXT[charIdx - 1];
    let delay = 42;
    if (charIdx === GREETING_TITLE_LEN) {
      delay = 480; // natural thoughtful pause after title
    } else if (justWrittenChar === "." || justWrittenChar === "!") {
      delay = 320; // pause right after period/exclamation
    } else if (justWrittenChar === ",") {
      delay = 180; // pause right after comma
    }

    const timer = window.setTimeout(() => {
      const next = Math.min(TOTAL_PEN_CHARS, charIdx + 1);
      progressRef.current = next;
      setCharIdx(next);
    }, delay);

    return () => window.clearTimeout(timer);
  }, [alreadyComplete, charIdx, isActive, onComplete, progressRef]);

  const isWriting = isActive && charIdx > 0 && charIdx < TOTAL_PEN_CHARS;

  return (
    <>
      <h1 className="font-handwriting text-[34px] sm:text-[42px] lg:text-[46px] font-bold text-[#3A271E] leading-[1.06] mb-2">
        <PenWrittenText
          segments={GREETING_TITLE_SEGMENTS}
          startOffset={0}
          visibleCount={charIdx}
          isWriting={isWriting}
        />
      </h1>

      <p className="font-handwriting text-[19px] sm:text-[22px] lg:text-[24px] text-[#3A271E] leading-[30px] text-left w-full px-1">
        <PenWrittenText
          segments={GREETING_BODY_SEGMENTS}
          startOffset={GREETING_TITLE_LEN}
          visibleCount={charIdx}
          isWriting={isWriting}
        />
      </p>
    </>
  );
});

/* Isolated Letter Pen Writer so typing ticks never re-render App or 3D book layers */
const LetterPenContent = memo(function LetterPenContent({
  pageId,
  letterChunk,
  letterIdx,
  isActive,
  progressRef,
  alreadyComplete,
  onComplete,
}: {
  pageId: PageId;
  letterChunk: LetterPageChunk;
  letterIdx: number;
  isActive: boolean;
  progressRef: React.MutableRefObject<Record<string, number>>;
  alreadyComplete: boolean;
  onComplete: (id: PageId) => void;
}) {
  const titleText = letterChunk.showTitle ? CONFIG.letterTitle : "";
  const titleLen = letterChunk.showTitle ? titleText.length : 0;
  const titleSegments = useMemo<PenSegment[]>(
    () => (letterChunk.showTitle ? [{ text: titleText }] : []),
    [letterChunk.showTitle, titleText],
  );

  const paragraphs = letterChunk.paragraphs;
  const paraMeta = useMemo(() => {
    let acc = 0;
    return paragraphs.map((p) => {
      const start = acc;
      acc += p.length;
      return {
        text: p,
        segments: [{ text: p }] as PenSegment[],
        start,
        end: acc,
        length: p.length,
      };
    });
  }, [paragraphs]);

  const totalBodyLen =
    paraMeta.length > 0 ? paraMeta[paraMeta.length - 1].end : 0;
  const titleOffset = letterChunk.showTitle ? titleLen + 1 : 0;
  const totalLen = titleOffset + totalBodyLen;

  const [visibleCount, setVisibleCount] = useState<number>(() =>
    alreadyComplete ? totalLen : (progressRef.current[pageId] ?? 0),
  );

  useEffect(() => {
    if (alreadyComplete) {
      progressRef.current[pageId] = totalLen;
      setVisibleCount(totalLen);
      return;
    }

    if (!isActive) return;

    if (visibleCount >= totalLen) {
      progressRef.current[pageId] = totalLen;
      onComplete(pageId);
      return;
    }

    if (visibleCount === 0) {
      // 350ms settle pause allowing page flip to complete gracefully before ink touches paper
      const startTimer = window.setTimeout(() => {
        progressRef.current[pageId] = 1;
        setVisibleCount(1);
      }, 350);
      return () => window.clearTimeout(startTimer);
    }

    let delay = 40;

    if (letterChunk.showTitle && visibleCount < titleLen) {
      const justWritten = titleText[visibleCount - 1];
      if (justWritten === "." || justWritten === "!") delay = 320;
      else if (justWritten === ",") delay = 180;
    } else if (letterChunk.showTitle && visibleCount === titleLen) {
      delay = 480; // natural pause between title and letter body
    } else {
      const bodyCursor = visibleCount - titleOffset;
      const writtenCursor = bodyCursor - 1;
      const active = paraMeta.find(
        (m) => writtenCursor >= m.start && writtenCursor < m.end,
      );
      if (active) {
        const charIdx = writtenCursor - active.start;
        const justWritten = active.text[charIdx];
        if (charIdx === active.length - 1) {
          delay = 450; // pause right after paragraph finishes
        } else if (justWritten === "." || justWritten === "!") {
          delay = 320; // pause right after period
        } else if (justWritten === ",") {
          delay = 180; // pause right after comma
        }
      }
    }

    const timer = window.setTimeout(() => {
      const next = Math.min(totalLen, visibleCount + 1);
      progressRef.current[pageId] = next;
      setVisibleCount(next);
    }, delay);

    return () => window.clearTimeout(timer);
  }, [
    alreadyComplete,
    isActive,
    letterChunk.showTitle,
    onComplete,
    pageId,
    paraMeta,
    progressRef,
    titleLen,
    titleOffset,
    titleText,
    totalLen,
    visibleCount,
  ]);

  const isChunkWriting =
    isActive && visibleCount > 0 && visibleCount < totalLen;
  const isTitleWriting = isChunkWriting && visibleCount <= titleLen;
  const bodyCursor = Math.max(0, visibleCount - titleOffset);

  return (
    <div className="w-full max-w-xl mx-auto my-auto relative z-10">
      {letterChunk.showTitle && (
        <div className="text-center mb-3">
          <h2
            id="letter-title"
            className="font-handwriting text-[30px] sm:text-[38px] font-bold text-[#3A271E] leading-[1.08]"
          >
            <PenWrittenText
              segments={titleSegments}
              startOffset={0}
              visibleCount={Math.min(titleLen, visibleCount)}
              isWriting={isTitleWriting}
            />
          </h2>
        </div>
      )}

      <div
        id={
          letterIdx === 0 ? "letter-content" : `letter-content-${letterIdx + 1}`
        }
        className="font-handwriting text-left"
      >
        {paraMeta.map((meta, pIdx) => {
          const pVisible = Math.max(
            0,
            Math.min(meta.length, bodyCursor - meta.start),
          );
          const isParaWriting =
            isChunkWriting && bodyCursor > meta.start && bodyCursor <= meta.end;

          return (
            <p
              key={pIdx}
              className={`text-[18px] sm:text-[21px] text-[#3A271E] leading-[28px] sm:leading-[30px] ${
                pIdx < paraMeta.length - 1 ? "mb-3" : "mb-0"
              }`}
            >
              <PenWrittenText
                segments={meta.segments}
                startOffset={0}
                visibleCount={pVisible}
                isWriting={isParaWriting}
              />
            </p>
          );
        })}
      </div>
    </div>
  );
});

function buildChainLinks(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  steps: number,
) {
  return Array.from({ length: steps }, (_, i) => {
    const t = (i + 0.5) / steps;
    const mt = 1 - t;
    const x = mt * mt * x0 + 2 * mt * t * x1 + t * t * x2;
    const y = mt * mt * y0 + 2 * mt * t * y1 + t * t * y2;
    const dx = 2 * mt * (x1 - x0) + 2 * t * (x2 - x1);
    const dy = 2 * mt * (y1 - y0) + 2 * t * (y2 - y1);
    const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
    return { x, y, angle, isFace: i % 2 === 0 };
  });
}

const LEFT_WATCH_CHAIN = buildChainLinks(46, 5, 72, 34, 120, 39, 9);
const RIGHT_WATCH_CHAIN = buildChainLinks(194, 5, 168, 34, 120, 39, 9);
const CLOCK_TICKS = Array.from({ length: 60 }, (_, idx) => {
  const isHour = idx % 5 === 0;
  const isTarget10 = idx === 50;
  const rad = ((idx * 6 - 90) * Math.PI) / 180;
  const rOuter = 76;
  const rInner = isHour ? 69 : 73.2;
  return {
    idx,
    isHour,
    isTarget10,
    x1: 120 + rInner * Math.cos(rad),
    y1: 158 + rInner * Math.sin(rad),
    x2: 120 + rOuter * Math.cos(rad),
    y2: 158 + rOuter * Math.sin(rad),
  };
});
const CLOCK_NUMERALS = Array.from({ length: 12 }, (_, idx) => {
  const hourNum = idx + 1;
  const rad = ((hourNum * 30 - 90) * Math.PI) / 180;
  return {
    hourNum,
    x: 120 + 57 * Math.cos(rad),
    y: 158 + 57 * Math.sin(rad),
    isTen: hourNum === 10,
  };
});

const StaticWatchChain = memo(function StaticWatchChain({
  bezelGradId,
}: {
  bezelGradId: string;
}) {
  const cx = 120;
  return (
    <g>
      <path
        d="M 46 8 Q 72 37 120 42 Q 168 37 194 8"
        stroke="rgba(58, 39, 30, 0.14)"
        strokeWidth="4.5"
        strokeLinecap="round"
      />

      {[...LEFT_WATCH_CHAIN, ...RIGHT_WATCH_CHAIN].map((link, idx) => (
        <g
          key={idx}
          transform={`translate(${link.x} ${link.y}) rotate(${link.angle})`}
        >
          {link.isFace ? (
            <>
              <ellipse
                cx="0"
                cy="0"
                rx="4.6"
                ry="2.5"
                stroke="#5A3E30"
                strokeWidth="2.1"
              />
              <ellipse
                cx="0"
                cy="0"
                rx="4.6"
                ry="2.5"
                stroke={`url(#${bezelGradId})`}
                strokeWidth="1.35"
              />
            </>
          ) : (
            <>
              <line
                x1="-3.8"
                y1="0"
                x2="3.8"
                y2="0"
                stroke="#5A3E30"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <line
                x1="-3.5"
                y1="0"
                x2="3.5"
                y2="0"
                stroke="#F5DFB8"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
            </>
          )}
        </g>
      ))}

      {[46, 194].map((pinX) => (
        <g key={pinX}>
          <circle
            cx={pinX}
            cy="5"
            r="5"
            fill={`url(#${bezelGradId})`}
            stroke="#5A3E30"
            strokeWidth="1.1"
          />
          <circle cx={pinX} cy="5" r="2" fill="#A84A44" />
        </g>
      ))}

      <circle
        cx={cx}
        cy="39"
        r="4.8"
        fill={`url(#${bezelGradId})`}
        stroke="#5A3E30"
        strokeWidth="1.1"
      />
      <circle cx={cx} cy="39" r="1.8" fill="#FFFDF8" />
    </g>
  );
});

const StaticWatchDial = memo(function StaticWatchDial({
  ivoryGradId,
  bezelGradId,
}: {
  ivoryGradId: string;
  bezelGradId: string;
}) {
  const cx = 120;
  const cy = 158;
  return (
    <>
      <g transform={`translate(${cx} 47.5)`}>
        <ellipse
          cx="0"
          cy="0"
          rx="2.4"
          ry="4.4"
          stroke="#5A3E30"
          strokeWidth="2.1"
        />
        <ellipse
          cx="0"
          cy="0"
          rx="2.4"
          ry="4.4"
          stroke={`url(#${bezelGradId})`}
          strokeWidth="1.3"
        />
      </g>
      <line
        x1={cx}
        y1="50"
        x2={cx}
        y2="57"
        stroke="#5A3E30"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <line
        x1={cx}
        y1="50.5"
        x2={cx}
        y2="56.5"
        stroke="#F5DFB8"
        strokeWidth="1.1"
        strokeLinecap="round"
      />

      <circle cx={cx} cy="62" r="7.8" stroke="#5A3E30" strokeWidth="3.2" />
      <circle
        cx={cx}
        cy="62"
        r="7.8"
        stroke={`url(#${bezelGradId})`}
        strokeWidth="2"
      />
      <rect
        x={cx - 6}
        y="66.5"
        width="12"
        height="6.5"
        rx="2"
        fill={`url(#${bezelGradId})`}
        stroke="#5A3E30"
        strokeWidth="1"
      />

      <circle
        cx={cx}
        cy={cy}
        r="88"
        fill={`url(#${bezelGradId})`}
        stroke="#5A3E30"
        strokeWidth="1.2"
      />
      <circle
        cx={cx}
        cy={cy}
        r="82"
        fill={`url(#${ivoryGradId})`}
        stroke="#8F6A3C"
        strokeWidth="1.2"
      />
      <circle
        cx={cx}
        cy={cy}
        r="78"
        stroke="#DFC08D"
        strokeOpacity="0.65"
        strokeWidth="0.8"
      />
      <circle
        cx={cx}
        cy={cy}
        r="41"
        stroke="#C49B66"
        strokeOpacity="0.45"
        strokeWidth="0.9"
        strokeDasharray="2 3"
      />

      {CLOCK_TICKS.map((t) => (
        <line
          key={t.idx}
          x1={t.x1}
          y1={t.y1}
          x2={t.x2}
          y2={t.y2}
          stroke={t.isTarget10 ? "#A84A44" : t.isHour ? "#4D3428" : "#8C705E"}
          strokeOpacity={t.isHour ? 0.9 : 0.5}
          strokeWidth={t.isTarget10 ? 2.2 : t.isHour ? 1.5 : 0.9}
          strokeLinecap="round"
        />
      ))}

      {CLOCK_NUMERALS.map((n) => (
        <text
          key={n.hourNum}
          x={n.x}
          y={n.y}
          textAnchor="middle"
          dominantBaseline="central"
          fill={n.isTen ? "#A84A44" : "#3A271E"}
          className="font-handwriting select-none"
          style={{
            fontSize: n.isTen ? "17.5px" : "15px",
            fontWeight: 700,
          }}
        >
          {n.hourNum}
        </text>
      ))}

      <path
        d={`M ${cx} ${cy - 36} L ${cx + 3.2} ${cy - 31.5} L ${cx} ${cy - 27} L ${cx - 3.2} ${cy - 31.5} Z`}
        fill="#C49B66"
        fillOpacity="0.85"
        stroke="#5A3E30"
        strokeWidth="0.6"
      />
      <circle cx={cx} cy={cy - 31.5} r="0.9" fill="#FFFDF8" />
    </>
  );
});

/* Self-ticking WIB pocket watch & synchronized countdown so App does NOT re-render every second */
const GateLockedCard = memo(function GateLockedCard({
  onClockTap,
  tapCount,
  falling,
  bounce,
  onTimeUnlocked,
  gateBlockedHint,
}: {
  onClockTap: () => void;
  tapCount: number;
  falling: boolean;
  bounce: boolean;
  onTimeUnlocked: () => void;
  gateBlockedHint: string | null;
}) {
  const uid = useId().replace(/:/g, "");
  const ivoryGradId = `clock-ivory-${uid}`;
  const bezelGradId = `clock-brass-${uid}`;
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const tick = () => {
      const currentMs = Date.now();
      setNowMs(currentMs);
      if (currentMs >= TARGET_UNLOCK_MS) {
        onTimeUnlocked();
      }
    };
    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, [onTimeUnlocked]);

  const wib = getWibTimeParts(nowMs);
  const countdown = getCountdownParts(nowMs);
  const pad2 = (n: number) => String(n).padStart(2, "0");

  const secondAngle = wib.seconds * 6;
  const minuteAngle = wib.minutes * 6 + wib.seconds * 0.1;
  const hourAngle = (wib.hours % 12) * 30 + wib.minutes * 0.5;

  const cx = 120;
  const cy = 158;

  return (
    <div
      id="gate-locked-view"
      className="relative px-4 pt-0 pb-4 sm:px-8 sm:pb-5 text-center rounded-2xl border border-[#C49B66]/50 bg-[#FFFDF8]/70 shadow-[inset_0_0_28px_rgba(168,74,68,0.05),0_10px_28px_-14px_rgba(58,39,30,0.2)]"
    >
      <div
        className="pointer-events-none absolute inset-2 rounded-xl border border-[#DFC08D]/45"
        aria-hidden="true"
      />

      <div className="relative z-10 -mt-[4px]">
        <button
          id="countdown-display"
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onClockTap();
          }}
          aria-label="Ketuk jam analog 3 kali untuk memutuskan rantai dan membuka surat"
          style={{ touchAction: "manipulation" }}
          className={`w-full flex justify-center cursor-pointer transition-transform duration-150 outline-none relative min-h-[44px] bg-transparent border-0 p-0 ${
            bounce ? "scale-95" : "hover:scale-[1.02]"
          }`}
        >
          <svg
            viewBox="0 0 240 258"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-44 sm:w-52 h-auto overflow-visible"
          >
            <defs>
              <radialGradient id={ivoryGradId} cx="50%" cy="42%" r="60%">
                <stop offset="0%" stopColor="#FFFDF9" />
                <stop offset="72%" stopColor="#FAF2E4" />
                <stop offset="100%" stopColor="#EFE0C6" />
              </radialGradient>
              <linearGradient
                id={bezelGradId}
                x1="0%"
                y1="0%"
                x2="100%"
                y2="100%"
              >
                <stop offset="0%" stopColor="#DFBA78" />
                <stop offset="35%" stopColor="#F5DFB8" />
                <stop offset="70%" stopColor="#B88B4A" />
                <stop offset="100%" stopColor="#7C582B" />
              </linearGradient>
            </defs>

            {/* Draped Pocket-Watch Chain Pinned to Top Frame of Card */}
            <StaticWatchChain bezelGradId={bezelGradId} />

            {/* Suspended Pocket Watch + Short Vertical Drop Chain */}
            <g
              className={falling ? "animate-clock-drop" : "animate-watch-sway"}
              style={{ transformOrigin: "120px 39px" }}
            >
              <StaticWatchDial
                ivoryGradId={ivoryGradId}
                bezelGradId={bezelGradId}
              />

              <g transform={`rotate(${hourAngle} ${cx} ${cy})`}>
                <path
                  d={`M ${cx} ${cy + 8.5} L ${cx - 3} ${cy - 5.5} L ${cx - 2.2} ${cy - 30} L ${cx} ${cy - 42} L ${cx + 2.2} ${cy - 30} L ${cx + 3} ${cy - 5.5} Z`}
                  fill="#3A271E"
                />
              </g>

              <g transform={`rotate(${minuteAngle} ${cx} ${cy})`}>
                <path
                  d={`M ${cx} ${cy + 12} L ${cx - 2.2} ${cy - 7.5} L ${cx - 1.3} ${cy - 50} L ${cx} ${cy - 63} L ${cx + 1.3} ${cy - 50} L ${cx + 2.2} ${cy - 7.5} Z`}
                  fill="#4D3428"
                />
              </g>

              <g transform={`rotate(${secondAngle} ${cx} ${cy})`}>
                <line
                  x1={cx}
                  y1={cy + 15}
                  x2={cx}
                  y2={cy - 69}
                  stroke="#A84A44"
                  strokeWidth="1.35"
                  strokeLinecap="round"
                />
                <circle cx={cx} cy={cy + 12} r="2.1" fill="#A84A44" />
              </g>

              <circle
                cx={cx}
                cy={cy}
                r="4.4"
                fill="#DFBA78"
                stroke="#3A271E"
                strokeWidth="1.25"
              />
              <circle cx={cx} cy={cy} r="1.5" fill="#A84A44" />
            </g>
          </svg>
          {tapCount > 0 && tapCount < 3 && !falling && (
            <span className="absolute -bottom-1 text-xs font-handwriting text-[#A84A44] font-bold pointer-events-none">
              Ketuk {3 - tapCount} kali lagi untuk putuskan rantai...
            </span>
          )}
        </button>
      </div>

      <p className="font-handwriting text-2xl sm:text-[32px] font-semibold text-[#A84A44] leading-tight mt-0.5 relative z-10">
        Tunggu yaa
      </p>

      {/* Locked WIB Countdown Timer (2026-12-08T22:00:00+07:00) */}
      <div
        className="mt-2 relative z-10 flex flex-col items-center"
        aria-live="off"
        aria-label="Hitung mundur menuju 8 Desember 2026 pukul 22.00 WIB"
      >
        <div className="flex items-baseline justify-center gap-2 sm:gap-3 font-romantic text-[#3A271E] tabular-nums">
          <div className="flex flex-col items-center min-w-[34px]">
            <span className="text-xl sm:text-2xl font-semibold leading-none">
              {pad2(countdown.days)}
            </span>
            <span className="text-[10px] sm:text-[11px] text-[#7A5745] mt-0.5 tracking-wide">
              Hari
            </span>
          </div>
          <span
            className="text-lg text-[#C49B66] font-light"
            aria-hidden="true"
          >
            :
          </span>
          <div className="flex flex-col items-center min-w-[34px]">
            <span className="text-xl sm:text-2xl font-semibold leading-none">
              {pad2(countdown.hours)}
            </span>
            <span className="text-[10px] sm:text-[11px] text-[#7A5745] mt-0.5 tracking-wide">
              Jam
            </span>
          </div>
          <span
            className="text-lg text-[#C49B66] font-light"
            aria-hidden="true"
          >
            :
          </span>
          <div className="flex flex-col items-center min-w-[34px]">
            <span className="text-xl sm:text-2xl font-semibold leading-none">
              {pad2(countdown.minutes)}
            </span>
            <span className="text-[10px] sm:text-[11px] text-[#7A5745] mt-0.5 tracking-wide">
              Menit
            </span>
          </div>
          <span
            className="text-lg text-[#C49B66] font-light"
            aria-hidden="true"
          >
            :
          </span>
          <div className="flex flex-col items-center min-w-[34px]">
            <span className="text-xl sm:text-2xl font-semibold leading-none text-[#A84A44]">
              {pad2(countdown.seconds)}
            </span>
            <span className="text-[10px] sm:text-[11px] text-[#7A5745] mt-0.5 tracking-wide">
              Detik
            </span>
          </div>
        </div>
      </div>

      {gateBlockedHint && (
        <p className="font-handwriting text-base sm:text-lg text-[#A84A44] mt-2 relative z-10 fade-in">
          {gateBlockedHint}
        </p>
      )}
    </div>
  );
});

const CuteCoverCatArtwork = memo(function CuteCoverCatArtwork() {
  const uid = useId().replace(/:/g, "");
  const haloGradId = `cat-halo-${uid}`;
  return (
    <svg
      width="240"
      height="240"
      viewBox="0 0 240 240"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-52 h-52 sm:w-64 sm:h-64"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={haloGradId} cx="50%" cy="48%" r="52%">
          <stop offset="0%" stopColor="#FFFDFB" stopOpacity="0.95" />
          <stop offset="70%" stopColor="#FCEEF1" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#F8E3E7" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Soft pastel ivory aura & thin rose-gold aesthetic circular frame */}
      <circle cx="120" cy="120" r="96" fill={`url(#${haloGradId})`} />
      <circle
        cx="120"
        cy="120"
        r="88"
        stroke="#D79E97"
        strokeOpacity="0.45"
        strokeWidth="1"
      />
      <circle
        cx="120"
        cy="120"
        r="83"
        stroke="#E2B4AD"
        strokeOpacity="0.4"
        strokeWidth="0.85"
        strokeDasharray="3 5"
      />

      {/* Minimalist botanical floral accents along the lower frame */}
      <g opacity="0.9">
        <path
          d="M74 176C96 184 144 184 166 176"
          stroke="#C98D85"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        {/* Tiny left blossom & sage leaves */}
        <path
          d="M84 178C78 173 74 174 72 178C76 181 80 181 84 178Z"
          fill="#B5C7AD"
          stroke="#6E7E69"
          strokeWidth="0.8"
        />
        <circle cx="88" cy="178" r="2" fill="#E4A88E" />
        <circle
          cx="88"
          cy="173.5"
          r="2.1"
          fill="#FBE7EB"
          stroke="#CF918A"
          strokeWidth="0.7"
        />
        <circle
          cx="92.3"
          cy="176.8"
          r="2.1"
          fill="#FBE7EB"
          stroke="#CF918A"
          strokeWidth="0.7"
        />
        <circle
          cx="90.7"
          cy="181.5"
          r="2.1"
          fill="#FBE7EB"
          stroke="#CF918A"
          strokeWidth="0.7"
        />
        <circle
          cx="85.3"
          cy="181.5"
          r="2.1"
          fill="#FBE7EB"
          stroke="#CF918A"
          strokeWidth="0.7"
        />
        <circle
          cx="83.7"
          cy="176.8"
          r="2.1"
          fill="#FBE7EB"
          stroke="#CF918A"
          strokeWidth="0.7"
        />
        {/* Tiny right blossom & sage leaves */}
        <path
          d="M156 178C162 173 166 174 168 178C164 181 160 181 156 178Z"
          fill="#B5C7AD"
          stroke="#6E7E69"
          strokeWidth="0.8"
        />
        <circle cx="152" cy="178" r="1.8" fill="#E4A88E" />
        <circle
          cx="152"
          cy="174.2"
          r="1.8"
          fill="#FBE7EB"
          stroke="#CF918A"
          strokeWidth="0.7"
        />
        <circle
          cx="155.6"
          cy="176.9"
          r="1.8"
          fill="#FBE7EB"
          stroke="#CF918A"
          strokeWidth="0.7"
        />
        <circle
          cx="154.2"
          cy="181.1"
          r="1.8"
          fill="#FBE7EB"
          stroke="#CF918A"
          strokeWidth="0.7"
        />
        <circle
          cx="149.8"
          cy="181.1"
          r="1.8"
          fill="#FBE7EB"
          stroke="#CF918A"
          strokeWidth="0.7"
        />
        <circle
          cx="148.4"
          cy="176.9"
          r="1.8"
          fill="#FBE7EB"
          stroke="#CF918A"
          strokeWidth="0.7"
        />
      </g>

      {/* Soft ground shadow under sitting cat */}
      <ellipse
        cx="120"
        cy="173"
        rx="34"
        ry="4.5"
        fill="#DFB8BF"
        fillOpacity="0.35"
      />

      {/* Gently swaying curved kitty tail */}
      <g className="cat-tail-sway">
        <path
          d="M144 162C159 162 169 151 168 138C167.2 128 159 124 155 129C152 133 156 138 158 142C160 147 154 153 144 154"
          fill="#FFFDF9"
          stroke="#6E464E"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M159.5 128.8C163.5 128 166.5 131.2 167.4 136"
          stroke="#F4C3CC"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </g>

      {/* Minimalist sitting cat body */}
      <path
        d="M90 165C88 143 95 125 106 120L134 120C145 125 152 143 150 165C149.2 171 144 173 138 173H102C96 173 90.8 171 90 165Z"
        fill="#FFFDF9"
        stroke="#6E464E"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      {/* Warm cream belly patch */}
      <ellipse cx="120" cy="151" rx="15" ry="16" fill="#FBF0EC" />

      {/* Cute tucked front paws */}
      <path
        d="M107 173V158C107 154.5 113.5 154.5 113.5 158V173"
        fill="#FFFDF9"
        stroke="#6E464E"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M126.5 173V158C126.5 154.5 133 154.5 133 158V173"
        fill="#FFFDF9"
        stroke="#6E464E"
        strokeWidth="1.6"
        strokeLinecap="round"
      />

      {/* Dainty pastel ribbon collar with tiny rose-gold bell */}
      <g className="cat-breathe">
        <path
          d="M104 121C112 125 128 125 136 121"
          stroke="#DF8E9B"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <circle
          cx="120"
          cy="126.5"
          r="3.4"
          fill="#F2CB90"
          stroke="#6E464E"
          strokeWidth="1.2"
        />
        <line
          x1="118.4"
          y1="127"
          x2="121.6"
          y2="127"
          stroke="#6E464E"
          strokeWidth="0.9"
          strokeLinecap="round"
        />

        {/* Left ear */}
        <path
          d="M90 88L84 62C83.5 59.6 86.2 58 88.2 59.4L106 72"
          fill="#FFFDF9"
          stroke="#6E464E"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        <path d="M91.5 83L88.2 66.5L101 75" fill="#F6C1CB" />

        {/* Right ear with subtle adorable twitch */}
        <g className="cat-ear-twitch">
          <path
            d="M150 88L156 62C156.5 59.6 153.8 58 151.8 59.4L134 72"
            fill="#FFFDF9"
            stroke="#6E464E"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path d="M148.5 83L151.8 66.5L139 75" fill="#F6C1CB" />
        </g>

        {/* Rounded pastel kitty head */}
        <ellipse
          cx="120"
          cy="97"
          rx="34"
          ry="27.5"
          fill="#FFFDF9"
          stroke="#6E464E"
          strokeWidth="1.75"
        />

        {/* Delicate forehead stripes */}
        <path
          d="M120 71V76.5M114.5 72.5L116 77M125.5 72.5L124 77"
          stroke="#E5B6BE"
          strokeWidth="1.5"
          strokeLinecap="round"
        />

        {/* Rosy pastel cheeks */}
        <ellipse
          cx="97"
          cy="103"
          rx="5.2"
          ry="3.1"
          fill="#F5BAC6"
          fillOpacity="0.72"
        />
        <ellipse
          cx="143"
          cy="103"
          rx="5.2"
          ry="3.1"
          fill="#F5BAC6"
          fillOpacity="0.72"
        />

        {/* Expressive blinking eyes */}
        <g className="cat-eye-blink">
          <ellipse cx="105.5" cy="95.5" rx="3.4" ry="4.2" fill="#4E3138" />
          <circle cx="104.3" cy="93.9" r="1.2" fill="#FFFFFF" />
          <ellipse cx="134.5" cy="95.5" rx="3.4" ry="4.2" fill="#4E3138" />
          <circle cx="133.3" cy="93.9" r="1.2" fill="#FFFFFF" />
        </g>

        {/* Tiny pink nose & gentle 'w' kitty smile */}
        <path
          d="M118.2 100.5H121.8L120 102.8Z"
          fill="#DF8594"
          stroke="#6E464E"
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
        <path
          d="M114.5 104.2C115.6 106.4 118.8 106.4 120 103.8C121.2 106.4 124.4 106.4 125.5 104.2"
          stroke="#6E464E"
          strokeWidth="1.45"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Minimalist whiskers */}
        <path
          d="M89 96L77 94M89 101L76 101.5"
          stroke="#B68B92"
          strokeWidth="1.15"
          strokeLinecap="round"
        />
        <path
          d="M151 96L163 94M151 101L164 101.5"
          stroke="#B68B92"
          strokeWidth="1.15"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
});

const CoverPatternMotif = memo(function CoverPatternMotif() {
  const uid = useId().replace(/:/g, "");
  const patternId = `cover-motif-${uid}`;
  return (
    <div
      className="pointer-events-none absolute inset-y-5 right-5 left-12 sm:inset-y-7 sm:right-8 sm:left-16 rounded-r-lg rounded-l-sm overflow-hidden z-0"
      aria-hidden="true"
    >
      <svg className="w-full h-full block">
        <defs>
          <pattern
            id={patternId}
            width="68"
            height="68"
            patternUnits="userSpaceOnUse"
          >
            {/* Tiny minimalist cat paw print */}
            <g
              transform="translate(18 20) rotate(-14)"
              fill="#CB8E96"
              fillOpacity="0.22"
            >
              <ellipse cx="0" cy="2.6" rx="3.1" ry="2.3" />
              <circle cx="-3.3" cy="-1.2" r="1.1" />
              <circle cx="-1.1" cy="-2.7" r="1.1" />
              <circle cx="1.3" cy="-2.7" r="1.1" />
              <circle cx="3.4" cy="-1.2" r="1.1" />
            </g>
            {/* Delicate 4-petal mini flower */}
            <g
              transform="translate(51 51)"
              fill="#FFFDFB"
              fillOpacity="0.5"
              stroke="#D19991"
              strokeOpacity="0.28"
              strokeWidth="0.65"
            >
              <circle cx="0" cy="-2.4" r="1.3" />
              <circle cx="2.4" cy="0" r="1.3" />
              <circle cx="0" cy="2.4" r="1.3" />
              <circle cx="-2.4" cy="0" r="1.3" />
              <circle
                cx="0"
                cy="0"
                r="0.9"
                fill="#E3A997"
                fillOpacity="0.45"
                stroke="none"
              />
            </g>
            {/* Soft cream stationery dots */}
            <circle cx="50" cy="16" r="1.4" fill="#FFFDFB" fillOpacity="0.48" />
            <circle cx="16" cy="53" r="1.2" fill="#D59E96" fillOpacity="0.24" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${patternId})`} />
      </svg>
    </div>
  );
});

interface PageSheetProps {
  pageId: PageId;
  isActivePage: boolean;
  hasPrev: boolean;
  hasNext: boolean;
  onOpenBook?: () => void;
  onFlipPrev?: () => void;
  onFlipNext?: () => void;
  cakeTapCount: number;
  cakeTapBounce: boolean;
  cakeImgError: boolean;
  animatePhotoReveal: boolean;
  onCakeImgError: () => void;
  onCakeTap: () => void;
  greetingBlockedHint: string | null;
  greetingPenRef: React.MutableRefObject<number>;
  greetingWritten: boolean;
  onGreetingComplete: () => void;
  isGateUnlocked: boolean;
  animateGateUnlock: boolean;
  unlockMethod: UnlockMethod;
  clockTapCount: number;
  clockFalling: boolean;
  clockTapBounce: boolean;
  onClockTap: () => void;
  onTimeUnlocked: () => void;
  gateBlockedHint: string | null;
  letterPages: LetterPageChunk[];
  letterPageIds: PageId[];
  letterProgressRef: React.MutableRefObject<Record<string, number>>;
  completedLetterPages: Record<string, boolean>;
  onLetterComplete: (id: PageId) => void;
}

const PageSheet = memo(function PageSheet({
  pageId,
  isActivePage,
  hasPrev,
  hasNext,
  onOpenBook,
  onFlipPrev,
  onFlipNext,
  cakeTapCount,
  cakeTapBounce,
  cakeImgError,
  animatePhotoReveal,
  onCakeImgError,
  onCakeTap,
  greetingBlockedHint,
  greetingPenRef,
  greetingWritten,
  onGreetingComplete,
  isGateUnlocked,
  animateGateUnlock,
  unlockMethod,
  clockTapCount,
  clockFalling,
  clockTapBounce,
  onClockTap,
  onTimeUnlocked,
  gateBlockedHint,
  letterPages,
  letterPageIds,
  letterProgressRef,
  completedLetterPages,
  onLetterComplete,
}: PageSheetProps) {
  if (pageId === "page-cover") {
    return (
      <section
        id="page-cover"
        onClick={isActivePage ? onOpenBook : undefined}
        style={isActivePage ? { touchAction: "manipulation" } : undefined}
        className={`w-full h-full book-cover-top py-5 pr-5 pl-12 sm:py-6 sm:pr-8 sm:pl-16 relative flex flex-col items-center justify-between ${
          isActivePage ? "cursor-pointer" : ""
        }`}
      >
        <BookSheetHoles />

        {/* Subtle Simple Cat-Paw, Mini-Flower & Polka-Dot Stationery Pattern */}
        <CoverPatternMotif />

        {/* Thin Aesthetic Double Book Frame */}
        <div
          className="pointer-events-none absolute inset-y-4 right-4 left-11 sm:inset-y-6 sm:right-7 sm:left-15 border border-[#D49A93]/55 rounded-r-xl rounded-l-sm"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-y-5 right-5 left-12 sm:inset-y-7 sm:right-8 sm:left-16 border border-[#E4B8B1]/35 rounded-r-lg rounded-l-sm"
          aria-hidden="true"
        />

        {/* Minimalist 4-Corner Botanical Flourishes (No Hearts) */}
        {[
          "top-5 left-12 sm:top-7 sm:left-16",
          "top-5 right-5 sm:top-7 sm:right-8 -scale-x-100",
          "bottom-5 left-12 sm:bottom-7 sm:left-16 -scale-y-100",
          "bottom-5 right-5 sm:bottom-7 sm:right-8 -scale-x-100 -scale-y-100",
        ].map((posClass, idx) => (
          <svg
            key={idx}
            width="44"
            height="44"
            viewBox="0 0 44 44"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className={`pointer-events-none absolute ${posClass} w-9 h-9 sm:w-11 sm:h-11 z-10 opacity-85`}
          >
            <path
              d="M2 26V6C2 3.8 3.8 2 6 2H26"
              stroke="#CB8E86"
              strokeWidth="1.15"
              strokeLinecap="round"
            />
            <path
              d="M5.5 18C5.5 10.5 10.5 5.5 18 5.5"
              stroke="#DDA7A0"
              strokeWidth="0.95"
            />
            <circle
              cx="8.8"
              cy="8.8"
              r="1.5"
              fill="#E8B8BF"
              stroke="#CB8E86"
              strokeWidth="0.75"
            />
          </svg>
        ))}

        {/* Top Minimalist Botanical Vine Motif */}
        <div
          className="relative z-10 pt-3 sm:pt-4 pointer-events-none"
          aria-hidden="true"
        >
          <svg
            width="132"
            height="18"
            viewBox="0 0 132 18"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M12 9H46"
              stroke="#CFA098"
              strokeOpacity="0.6"
              strokeWidth="0.9"
              strokeLinecap="round"
            />
            <path
              d="M86 9H120"
              stroke="#CFA098"
              strokeOpacity="0.6"
              strokeWidth="0.9"
              strokeLinecap="round"
            />
            <circle
              cx="66"
              cy="9"
              r="2.2"
              fill="#FBE7EB"
              stroke="#CA8E86"
              strokeWidth="0.85"
            />
            <circle cx="56" cy="9" r="1.2" fill="#D8A19A" />
            <circle cx="76" cy="9" r="1.2" fill="#D8A19A" />
          </svg>
        </div>

        {/* Centered Cute Minimalist Cat Illustration */}
        <div className="relative z-10 my-auto flex items-center justify-center pointer-events-none">
          <CuteCoverCatArtwork />
        </div>

        {/* Bottom Minimalist Crescent & Sparkle Motif */}
        <div
          className="relative z-10 pb-3 sm:pb-4 pointer-events-none"
          aria-hidden="true"
        >
          <svg
            width="116"
            height="18"
            viewBox="0 0 116 18"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M14 9H42"
              stroke="#CFA098"
              strokeOpacity="0.55"
              strokeWidth="0.9"
              strokeLinecap="round"
            />
            <path
              d="M74 9H102"
              stroke="#CFA098"
              strokeOpacity="0.55"
              strokeWidth="0.9"
              strokeLinecap="round"
            />
            <path
              d="M58 4L59.4 7.6L63 9L59.4 10.4L58 14L56.6 10.4L53 9L56.6 7.6L58 4Z"
              fill="#DFABA3"
            />
            <circle cx="48" cy="9" r="1.1" fill="#CFA098" />
            <circle cx="68" cy="9" r="1.1" fill="#CFA098" />
          </svg>
        </div>

        {/* Trailing Dusty Rose Satin Bookmark Ribbon Peeking From Bottom Edge */}
        <div
          className="pointer-events-none absolute -bottom-3.5 right-10 sm:right-14 w-4 sm:w-5 h-7 sm:h-8 silk-ribbon-bookmark z-30"
          aria-hidden="true"
        />
      </section>
    );
  }

  if (pageId === "page-greeting") {
    return (
      <section
        id="page-greeting"
        className="w-full h-full book-sheet-top py-5 pr-4 pl-12 sm:py-6 sm:pr-8 sm:pl-16 relative flex flex-col justify-between"
      >
        <BookSheetHoles />
        <BookMarginLine />
        <BookPageHeader />

        <div className="w-full max-w-4xl mx-auto my-auto grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-8 items-center relative z-10">
          {/* Pasted Scrapbook Cake Card Held By Vintage Plaster Strips */}
          <div className="lg:col-span-5 flex flex-col items-center">
            <button
              id="cake-btn"
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onCakeTap();
              }}
              aria-label="Ketuk gambar kue ulang tahun 3 kali untuk meniup lilin dan menulis ucapan"
              style={{ touchAction: "manipulation" }}
              className={`relative mx-auto block bg-transparent border-0 p-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#A84A44] transition-transform duration-150 cursor-pointer ${
                cakeTapBounce ? "scale-[0.95]" : "hover:scale-[1.02]"
              }`}
            >
              <div
                className="pointer-events-none absolute -top-3.5 -left-4 w-14 sm:w-16 h-5 sm:h-5.5 scrapbook-plaster -rotate-[28deg] z-20"
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute -bottom-3.5 -right-4 w-14 sm:w-16 h-5 sm:h-5.5 scrapbook-plaster -rotate-[24deg] z-20"
                aria-hidden="true"
              />

              {cakeTapCount < 3 && (
                <div
                  className="pointer-events-none absolute -top-7 -right-5 sm:-top-8 sm:-right-6 z-30 flex flex-col items-center"
                  aria-hidden="true"
                >
                  <svg
                    width="46"
                    height="46"
                    viewBox="0 0 46 46"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="animate-hammer-tap"
                  >
                    <path
                      d="M7 28L3 26M9 32L5 33M13 33L11 37"
                      stroke="#A84A44"
                      strokeWidth="1.4"
                      strokeLinecap="round"
                    />
                    <path
                      d="M21 20L39 38"
                      stroke="#4D3428"
                      strokeWidth="5.2"
                      strokeLinecap="round"
                    />
                    <path
                      d="M21 20L39 38"
                      stroke="#D8B37C"
                      strokeWidth="2.8"
                      strokeLinecap="round"
                    />
                    <rect
                      x="9"
                      y="10"
                      width="17"
                      height="11"
                      rx="3"
                      transform="rotate(-42 9 10)"
                      fill="#A84A44"
                      stroke="#3A271E"
                      strokeWidth="1.6"
                    />
                    <path
                      d="M11 11.5L21 20.5"
                      stroke="#F4D9D4"
                      strokeOpacity="0.55"
                      strokeWidth="1.4"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
              )}

              <div
                className={`scrapbook-cake-card p-2.5 sm:p-3.5 relative transition-transform duration-700 ease-out ${
                  cakeTapCount >= 3 ? "rotate-0" : "-rotate-[1.6deg]"
                }`}
              >
                {cakeTapCount >= 3 ? (
                  <div className="relative mx-auto flex flex-col items-center">
                    <img
                      src={TIA_PHOTO_URL}
                      alt="Foto Tia"
                      draggable={false}
                      className={`w-[144px] sm:w-[176px] lg:w-[218px] h-auto block select-none pointer-events-none ${
                        animatePhotoReveal ? "photo-gentle-reveal" : ""
                      }`}
                    />
                    <p
                      className={`font-handwriting text-xs sm:text-sm text-[#8C6450] mt-2 text-center max-w-[180px] leading-tight select-none italic ${
                        animatePhotoReveal ? "caption-gentle-reveal" : ""
                      }`}
                    >
                      Maaf ya fotonya aku pake tanpa izin mu 🙈
                    </p>
                  </div>
                ) : !cakeImgError ? (
                  <div className="relative mx-auto max-w-[195px] sm:max-w-[235px] lg:max-w-[275px] overflow-hidden">
                    <img
                      src={watercolorCakeImg}
                      alt="Ilustrasi cat air kue ulang tahun dengan lilin menyala ditempel di atas kertas"
                      referrerPolicy="no-referrer"
                      draggable={false}
                      onError={onCakeImgError}
                      className="w-full max-h-[135px] sm:max-h-[175px] lg:max-h-[225px] object-contain mix-blend-multiply select-none pointer-events-none"
                    />
                  </div>
                ) : (
                  <div className="py-6 px-10 flex justify-center">
                    <CandleFallbackIcon size={36} />
                  </div>
                )}
              </div>
            </button>

            {cakeTapCount < 3 && (
              <>
                <div
                  className="mt-4 flex items-center gap-2"
                  aria-hidden="true"
                >
                  {[1, 2, 3].map((step) => (
                    <span
                      key={step}
                      className={`w-2 h-2 rounded-full transition-transform transition-colors duration-200 ${
                        cakeTapCount >= step
                          ? "bg-[#A84A44] scale-115 shadow-[0_0_6px_rgba(168,74,68,0.45)]"
                          : "bg-[#C49B66]/45"
                      }`}
                    />
                  ))}
                </div>
                {greetingBlockedHint && (
                  <p className="font-handwriting text-lg sm:text-xl text-[#A84A44] mt-2 text-center fade-in">
                    {greetingBlockedHint}
                  </p>
                )}
              </>
            )}
          </div>

          <div className="lg:col-span-7 flex flex-col items-center lg:items-start text-center lg:text-left">
            {cakeTapCount >= 3 && (
              <GreetingPenSection
                isActive={isActivePage}
                progressRef={greetingPenRef}
                alreadyComplete={greetingWritten}
                onComplete={onGreetingComplete}
              />
            )}
          </div>
        </div>

        <BookPageFooter />

        {/* Subtle tactile left binder-edge tap zone & right bottom-corner cue */}
        {isActivePage && hasPrev && onFlipPrev && (
          <button
            type="button"
            aria-label="Halaman sebelumnya"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onFlipPrev();
            }}
            style={{ touchAction: "manipulation" }}
            className="absolute left-0 top-10 bottom-10 w-10 z-30 cursor-pointer outline-none bg-transparent border-0 p-0"
          />
        )}
        {isActivePage && hasNext && onFlipNext && (
          <button
            type="button"
            aria-label="Halaman berikutnya"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onFlipNext();
            }}
            style={{ touchAction: "manipulation" }}
            className="group absolute right-0 bottom-0 w-12 h-12 z-30 cursor-pointer outline-none flex items-end justify-end p-2.5 bg-transparent border-0"
          >
            <span
              className="pointer-events-none w-3.5 h-3.5 border-r border-b border-[#B88B4A]/45 rounded-br-sm opacity-55 group-hover:opacity-95 transition-opacity"
              aria-hidden="true"
            />
          </button>
        )}
      </section>
    );
  }

  if (pageId === "page-gate") {
    return (
      <section
        id="page-gate"
        className="w-full h-full book-sheet-top py-5 pr-4 pl-12 sm:py-6 sm:pr-8 sm:pl-16 relative flex flex-col justify-between"
      >
        <BookSheetHoles />
        <BookMarginLine />
        <BookPageHeader />

        <div className="w-full max-w-md mx-auto my-auto relative z-10">
          {!isGateUnlocked ? (
            <GateLockedCard
              onClockTap={onClockTap}
              tapCount={clockTapCount}
              falling={clockFalling}
              bounce={clockTapBounce}
              onTimeUnlocked={onTimeUnlocked}
              gateBlockedHint={gateBlockedHint}
            />
          ) : (
            <div
              id="gate-unlocked-view"
              className={`text-center ${animateGateUnlock ? "fade-in" : ""}`}
            >
              <div className="flex justify-center mb-2.5" aria-hidden="true">
                <svg
                  width="130"
                  height="22"
                  viewBox="0 0 130 22"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M10 11H50"
                    stroke="#C49B66"
                    strokeOpacity="0.65"
                    strokeWidth="1"
                    strokeLinecap="round"
                  />
                  <path
                    d="M80 11H120"
                    stroke="#C49B66"
                    strokeOpacity="0.65"
                    strokeWidth="1"
                    strokeLinecap="round"
                  />
                  <path
                    d="M65 6.5L69.5 11L65 15.5L60.5 11L65 6.5Z"
                    fill="#C49B66"
                    fillOpacity="0.9"
                  />
                  <circle
                    cx="56"
                    cy="11"
                    r="1.2"
                    fill="#54704F"
                    fillOpacity="0.8"
                  />
                  <circle
                    cx="74"
                    cy="11"
                    r="1.2"
                    fill="#54704F"
                    fillOpacity="0.8"
                  />
                </svg>
              </div>

              {unlockMethod === "tapped" ? (
                <>
                  <p className="font-handwriting text-xl text-[#A84A44] mb-1">
                    Rantai jam nya kamu putusin lhoo
                  </p>
                  <h2 className="font-handwriting text-[36px] sm:text-[44px] font-bold text-[#3A271E] leading-[1.12]">
                    kepoo yaaa
                  </h2>
                  <p className="text-2xl">😂🤣</p>
                </>
              ) : (
                <>
                  <p className="font-handwriting text-xl text-[#54704F] mb-1">
                    Sudah Pukul 22.00
                  </p>
                  <h2 className="font-handwriting text-[28px] sm:text-[34px] font-bold text-[#3A271E] leading-[1.2] px-2">
                    sabar kali dahh , kan tinggal ketuk aja jam ituu 3 kali 😂🤣
                  </h2>
                </>
              )}

              <p className="font-handwriting text-xl text-[#4B6846] mt-5">
                Swipe ajaa
              </p>
            </div>
          )}
        </div>

        <BookPageFooter />

        {isActivePage && hasPrev && onFlipPrev && (
          <button
            type="button"
            aria-label="Halaman sebelumnya"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onFlipPrev();
            }}
            style={{ touchAction: "manipulation" }}
            className="absolute left-0 top-10 bottom-10 w-10 z-30 cursor-pointer outline-none bg-transparent border-0 p-0"
          />
        )}
        {isActivePage && hasNext && onFlipNext && (
          <button
            type="button"
            aria-label="Halaman berikutnya"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onFlipNext();
            }}
            style={{ touchAction: "manipulation" }}
            className="group absolute right-0 bottom-0 w-12 h-12 z-30 cursor-pointer outline-none flex items-end justify-end p-2.5 bg-transparent border-0"
          >
            <span
              className="pointer-events-none w-3.5 h-3.5 border-r border-b border-[#B88B4A]/45 rounded-br-sm opacity-55 group-hover:opacity-95 transition-opacity"
              aria-hidden="true"
            />
          </button>
        )}
      </section>
    );
  }

  // page-letter (and automatic continuation pages: page-letter-2, page-letter-3, ...)
  const letterIdx = Math.max(0, letterPageIds.indexOf(pageId));
  const letterChunk = letterPages[letterIdx] ?? letterPages[0];

  return (
    <section
      id={pageId}
      className="w-full h-full book-sheet-top py-5 pr-4 pl-12 sm:py-6 sm:pr-8 sm:pl-16 relative flex flex-col justify-between overflow-visible"
    >
      <BookSheetHoles />
      <BookMarginLine />
      <BookPageHeader />

      <LetterPenContent
        pageId={pageId}
        letterChunk={letterChunk}
        letterIdx={letterIdx}
        isActive={isActivePage}
        progressRef={letterProgressRef}
        alreadyComplete={Boolean(completedLetterPages[pageId])}
        onComplete={onLetterComplete}
      />

      <BookPageFooter />

      {isActivePage && hasPrev && onFlipPrev && (
        <button
          type="button"
          aria-label="Halaman sebelumnya"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onFlipPrev();
          }}
          style={{ touchAction: "manipulation" }}
          className="absolute left-0 top-10 bottom-10 w-10 z-30 cursor-pointer outline-none bg-transparent border-0 p-0"
        />
      )}
      {isActivePage && hasNext && onFlipNext && (
        <button
          type="button"
          aria-label="Halaman berikutnya"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onFlipNext();
          }}
          style={{ touchAction: "manipulation" }}
          className="group absolute right-0 bottom-0 w-12 h-12 z-30 cursor-pointer outline-none flex items-end justify-end p-2.5 bg-transparent border-0"
        >
          <span
            className="pointer-events-none w-3.5 h-3.5 border-r border-b border-[#B88B4A]/45 rounded-br-sm opacity-55 group-hover:opacity-95 transition-opacity"
            aria-hidden="true"
          />
        </button>
      )}
    </section>
  );
});

type FlipDirection = "forward" | "backward";

interface FlipSession {
  mode: FlipDirection;
  fromPage: PageId;
  toPage: PageId;
  phase: "dragging" | "settling";
  startProgress: number;
  targetProgress: number;
}

const LEAF_MAX_ANGLE = 102;

function getLeafVisuals(mode: FlipDirection, progress: number) {
  const clamped = Math.min(1, Math.max(0, progress));
  const angle =
    mode === "forward"
      ? -clamped * LEAF_MAX_ANGLE
      : -LEAF_MAX_ANGLE + clamped * LEAF_MAX_ANGLE;
  const opacity =
    mode === "forward"
      ? clamped <= 0.58
        ? 1
        : Math.max(0, 1 - (clamped - 0.58) / 0.42)
      : Math.min(1, 0.22 + clamped * 1.12);
  const underShadowOpacity =
    mode === "forward" ? 0.26 * (1 - clamped) : 0.24 * clamped;
  return { angle, opacity, underShadowOpacity };
}

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageId>("page-cover");
  const [flipSession, setFlipSession] = useState<FlipSession | null>(null);
  const [lockedNudge, setLockedNudge] = useState(false);

  // Greeting & 3-Tap Cake State
  const [cakeTapCount, setCakeTapCount] = useState(0);
  const [cakeTapBounce, setCakeTapBounce] = useState(false);
  const [cakeImgError, setCakeImgError] = useState(false);
  const [photoAnimating, setPhotoAnimating] = useState(false);
  const [greetingBlockedHint, setGreetingBlockedHint] = useState<string | null>(
    null,
  );
  const [greetingWritten, setGreetingWritten] = useState(false);
  const greetingPenRef = useRef(0);

  // Time Gate & Clock Tap State
  const [clockTapCount, setClockTapCount] = useState(0);
  const [clockFalling, setClockFalling] = useState(false);
  const [clockDropped, setClockDropped] = useState(false);
  const [clockTapBounce, setClockTapBounce] = useState(false);
  const [isTimeReached, setIsTimeReached] = useState<boolean>(
    () => Date.now() >= TARGET_UNLOCK_MS,
  );
  const [gateJustUnlocked, setGateJustUnlocked] = useState(false);
  const [gateBlockedHint, setGateBlockedHint] = useState<string | null>(null);

  // Letter Pagination & Pen Completion State
  const [letterPages, setLetterPages] =
    useState<LetterPageChunk[]>(DEFAULT_LETTER_PAGES);
  const [completedLetterPages, setCompletedLetterPages] = useState<
    Record<string, boolean>
  >({});
  const letterProgressRef = useRef<Record<string, number>>({});

  // Lightweight GPU DOM Refs
  const bookStageRef = useRef<HTMLDivElement | null>(null);
  const leafRef = useRef<HTMLDivElement | null>(null);
  const underShadowRef = useRef<HTMLDivElement | null>(null);

  const settleTimerRef = useRef<number | null>(null);
  const clockDropTimerRef = useRef<number | null>(null);
  const cakeBounceTimerRef = useRef<number | null>(null);
  const clockBounceTimerRef = useRef<number | null>(null);
  const nudgeTimerRef = useRef<number | null>(null);
  const dragResetTimerRef = useRef<number | null>(null);
  const wasDraggedRef = useRef<boolean>(false);
  const dragProgressRef = useRef<number>(0);

  const dragRef = useRef<{
    active: boolean;
    pointerId: number | null;
    lockedAxis: "none" | "x" | "y";
    startX: number;
    startY: number;
    lastX: number;
    lastTime: number;
    velocityX: number;
    mode: FlipDirection | null;
    toPage: PageId | null;
  }>({
    active: false,
    pointerId: null,
    lockedAxis: "none",
    startX: 0,
    startY: 0,
    lastX: 0,
    lastTime: 0,
    velocityX: 0,
    mode: null,
    toPage: null,
  });

  const letterPageIds = useMemo<PageId[]>(
    () =>
      letterPages.map(
        (_, i): PageId => (i === 0 ? "page-letter" : `page-letter-${i + 1}`),
      ),
    [letterPages],
  );

  const pages = useMemo<PageId[]>(
    () => ["page-cover", "page-greeting", "page-gate", ...letterPageIds],
    [letterPageIds],
  );

  const isGateUnlocked = clockDropped || isTimeReached;
  const unlockMethod: UnlockMethod = clockDropped
    ? "tapped"
    : isTimeReached
      ? "time"
      : null;

  // Preload & pre-decode both photographs at startup so reveals & flips never stall
  useEffect(() => {
    const preload = (src: string) => {
      const img = new Image();
      img.src = src;
      img.decode?.().catch(() => {});
    };
    preload(watercolorCakeImg);
    preload(TIA_PHOTO_URL);
  }, []);

  const commitPageChange = useCallback((nextPage: PageId) => {
    if (nextPage === "page-cover") {
      setCakeTapCount(0);
      setPhotoAnimating(false);
      setGreetingWritten(false);
      greetingPenRef.current = 0;
    } else if (nextPage !== "page-greeting") {
      setPhotoAnimating(false);
    }
    if (nextPage !== "page-gate") {
      setGateJustUnlocked(false);
    }
    setGreetingBlockedHint(null);
    setGateBlockedHint(null);
    setCurrentPage(nextPage);
  }, []);

  const triggerLockedNudge = useCallback((page: PageId) => {
    if (page === "page-greeting") {
      setGreetingBlockedHint(
        "Ketuk gambar kue 3 kali dulu untuk membuka pesannya ya.",
      );
    } else if (page === "page-gate") {
      setGateBlockedHint(
        "Tunggu pukul 22.00 WIB dulu ya untuk membuka suratnya.",
      );
    }
    setLockedNudge(true);
    if (nudgeTimerRef.current !== null) {
      window.clearTimeout(nudgeTimerRef.current);
    }
    nudgeTimerRef.current = window.setTimeout(() => {
      nudgeTimerRef.current = null;
      setLockedNudge(false);
    }, 340);
  }, []);

  const handleTimeUnlocked = useCallback(() => {
    setGateJustUnlocked(true);
    setIsTimeReached(true);
  }, []);

  const handleGreetingComplete = useCallback(() => {
    setGreetingWritten(true);
  }, []);

  const handleLetterComplete = useCallback((id: PageId) => {
    setCompletedLetterPages((prev) =>
      prev[id] ? prev : { ...prev, [id]: true },
    );
  }, []);

  const handleCakeImgError = useCallback(() => {
    setCakeImgError(true);
  }, []);

  const handleClockTap = useCallback(() => {
    if (clockFalling || clockDropped || isTimeReached || clockTapCount >= 3) {
      return;
    }
    lofiBgm.init();
    setGateBlockedHint(null);
    setClockTapBounce(true);
    if (clockBounceTimerRef.current !== null) {
      window.clearTimeout(clockBounceTimerRef.current);
    }
    clockBounceTimerRef.current = window.setTimeout(() => {
      clockBounceTimerRef.current = null;
      setClockTapBounce(false);
    }, 150);

    const next = clockTapCount + 1;
    setClockTapCount(next);

    if (next >= 3) {
      setClockFalling(true);
      if (!lofiBgm.getIsPlaying()) {
        lofiBgm.start();
      }
      lofiBgm.playWishChime();
      confetti({
        particleCount: 55,
        spread: 72,
        origin: { y: 0.55 },
        colors: ROMANCE_CONFETTI_COLORS,
      });
      if (clockDropTimerRef.current !== null) {
        window.clearTimeout(clockDropTimerRef.current);
      }
      clockDropTimerRef.current = window.setTimeout(() => {
        clockDropTimerRef.current = null;
        setGateJustUnlocked(true);
        setClockDropped(true);
        setClockFalling(false);
      }, 720);
    }
  }, [clockDropped, clockFalling, clockTapCount, isTimeReached]);

  // Apply drag or GPU CSS transition for the turning page leaf (zero RAF loops)
  useLayoutEffect(() => {
    const leafEl = leafRef.current;
    const shadowEl = underShadowRef.current;
    if (!flipSession || !leafEl) return;

    if (flipSession.phase === "dragging") {
      leafEl.classList.remove("book-leaf-transition");
      shadowEl?.classList.remove("book-shadow-transition");
      leafEl.style.transitionDuration = "";
      leafEl.style.transitionDelay = "";
      if (shadowEl) {
        shadowEl.style.transitionDuration = "";
      }
      const v = getLeafVisuals(flipSession.mode, flipSession.startProgress);
      leafEl.style.transform = `rotateY(${v.angle}deg)`;
      leafEl.style.opacity = String(v.opacity);
      if (shadowEl) {
        shadowEl.style.opacity = String(v.underShadowOpacity);
      }
      return;
    }

    // Settling phase: set initial pose, commit frame, then run slow native GPU compositor transition
    leafEl.classList.remove("book-leaf-transition");
    shadowEl?.classList.remove("book-shadow-transition");
    leafEl.style.transitionDuration = "";
    leafEl.style.transitionDelay = "";
    if (shadowEl) {
      shadowEl.style.transitionDuration = "";
    }

    const startV = getLeafVisuals(flipSession.mode, flipSession.startProgress);
    leafEl.style.transform = `rotateY(${startV.angle}deg)`;
    leafEl.style.opacity = String(startV.opacity);
    if (shadowEl) {
      shadowEl.style.opacity = String(startV.underShadowOpacity);
    }

    // Force single synchronous layout read before enabling GPU transition
    void leafEl.offsetWidth;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    const isCoverFlip =
      flipSession.fromPage === "page-cover" ||
      flipSession.toPage === "page-cover";
    const baseTransformMs = prefersReducedMotion
      ? 180
      : isCoverFlip
        ? 1220
        : 900;
    const remainingRatio = Math.max(
      0.35,
      Math.abs(flipSession.targetProgress - flipSession.startProgress),
    );
    const transformMs = prefersReducedMotion
      ? 180
      : Math.max(460, Math.round(baseTransformMs * remainingRatio));
    const shouldDelayFade =
      !prefersReducedMotion &&
      flipSession.mode === "forward" &&
      flipSession.targetProgress === 1 &&
      flipSession.startProgress < 0.25;
    const opacityDelay = shouldDelayFade ? Math.round(transformMs * 0.42) : 0;
    const opacityMs = prefersReducedMotion
      ? 160
      : shouldDelayFade
        ? Math.max(320, transformMs - opacityDelay)
        : Math.max(320, Math.round(transformMs * 0.72));

    const endV = getLeafVisuals(flipSession.mode, flipSession.targetProgress);
    leafEl.classList.add("book-leaf-transition");
    shadowEl?.classList.add("book-shadow-transition");
    leafEl.style.transitionDuration = `${transformMs}ms, ${opacityMs}ms`;
    leafEl.style.transitionDelay = `0ms, ${opacityDelay}ms`;
    if (shadowEl) {
      shadowEl.style.transitionDuration = `${transformMs}ms`;
    }

    leafEl.style.transform = `rotateY(${endV.angle}deg)`;
    leafEl.style.opacity = String(endV.opacity);
    if (shadowEl) {
      shadowEl.style.opacity = String(endV.underShadowOpacity);
    }

    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current);
    }
    settleTimerRef.current = window.setTimeout(() => {
      settleTimerRef.current = null;
      const shouldCommit = flipSession.targetProgress === 1;
      const nextTarget = flipSession.toPage;
      setFlipSession(null);
      dragProgressRef.current = 0;
      if (shouldCommit) {
        commitPageChange(nextTarget);
      }
    }, transformMs + 30);

    return () => {
      if (settleTimerRef.current !== null) {
        window.clearTimeout(settleTimerRef.current);
        settleTimerRef.current = null;
      }
    };
  }, [commitPageChange, flipSession]);

  // Recompute non-scrolling letter pagination cleanly
  useEffect(() => {
    const stageEl = bookStageRef.current;
    if (!stageEl) return;

    let resizeRaf: number | null = null;
    const recompute = () => {
      const rect = stageEl.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const nextChunks = paginateLetterContent(rect.width, rect.height);
        setLetterPages((prev) =>
          JSON.stringify(prev) === JSON.stringify(nextChunks)
            ? prev
            : nextChunks,
        );
      }
    };

    const scheduleRecompute = () => {
      if (resizeRaf !== null) cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        resizeRaf = null;
        recompute();
      });
    };

    recompute();
    const observer = new ResizeObserver(scheduleRecompute);
    observer.observe(stageEl);

    let active = true;
    document.fonts?.ready?.then(() => {
      if (active) recompute();
    });

    return () => {
      active = false;
      if (resizeRaf !== null) cancelAnimationFrame(resizeRaf);
      observer.disconnect();
    };
  }, []);

  // Clamp currentPage if viewport resize reduces total letter pages
  useEffect(() => {
    if (!pages.includes(currentPage)) {
      setCurrentPage(pages[pages.length - 1]);
    }
  }, [currentPage, pages]);

  // Cancel timers on unmount
  useEffect(() => {
    return () => {
      if (settleTimerRef.current !== null) {
        window.clearTimeout(settleTimerRef.current);
      }
      if (clockDropTimerRef.current !== null) {
        window.clearTimeout(clockDropTimerRef.current);
      }
      if (cakeBounceTimerRef.current !== null) {
        window.clearTimeout(cakeBounceTimerRef.current);
      }
      if (clockBounceTimerRef.current !== null) {
        window.clearTimeout(clockBounceTimerRef.current);
      }
      if (nudgeTimerRef.current !== null) {
        window.clearTimeout(nudgeTimerRef.current);
      }
      if (dragResetTimerRef.current !== null) {
        window.clearTimeout(dragResetTimerRef.current);
      }
    };
  }, []);

  // Clear gate hint when gate unlocks
  useEffect(() => {
    if (isGateUnlocked) {
      setGateBlockedHint(null);
    }
  }, [isGateUnlocked]);

  // Trigger a GPU-composited flip (Cover click, Arrow keys, or Edge taps)
  const triggerProgrammaticFlip = useCallback(
    (direction: FlipDirection) => {
      if (wasDraggedRef.current || flipSession) return;
      const idx = pages.indexOf(currentPage);

      if (direction === "forward") {
        if (idx >= pages.length - 1) return;
        if (currentPage === "page-greeting" && cakeTapCount < 3) {
          triggerLockedNudge("page-greeting");
          return;
        }
        if (currentPage === "page-gate" && !isGateUnlocked) {
          triggerLockedNudge("page-gate");
          return;
        }
        dragProgressRef.current = 0;
        setFlipSession({
          mode: "forward",
          fromPage: currentPage,
          toPage: pages[idx + 1],
          phase: "settling",
          startProgress: 0,
          targetProgress: 1,
        });
      } else {
        if (idx <= 0) return;
        dragProgressRef.current = 0;
        setFlipSession({
          mode: "backward",
          fromPage: currentPage,
          toPage: pages[idx - 1],
          phase: "settling",
          startProgress: 0,
          targetProgress: 1,
        });
      }
    },
    [
      cakeTapCount,
      currentPage,
      flipSession,
      isGateUnlocked,
      pages,
      triggerLockedNudge,
    ],
  );

  // Keyboard arrow navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeTag = document.activeElement?.tagName;
      if (activeTag === "INPUT" || activeTag === "TEXTAREA") return;
      if (e.key === "ArrowRight") {
        triggerProgrammaticFlip("forward");
      } else if (e.key === "ArrowLeft") {
        triggerProgrammaticFlip("backward");
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [triggerProgrammaticFlip]);

  // Interactive Pointer Swipe Engine (direct transform writes, 0 React re-renders during drag)
  useEffect(() => {
    const scheduleDragReset = () => {
      if (dragResetTimerRef.current !== null) {
        window.clearTimeout(dragResetTimerRef.current);
      }
      dragResetTimerRef.current = window.setTimeout(() => {
        dragResetTimerRef.current = null;
        wasDraggedRef.current = false;
      }, 60);
    };

    const handlePointerMove = (e: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag.active) return;
      if (drag.pointerId !== null && e.pointerId !== drag.pointerId) return;

      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      const nowTime = performance.now();
      const dt = Math.max(1, nowTime - drag.lastTime);
      const instantVel = (e.clientX - drag.lastX) / dt;
      drag.velocityX = drag.velocityX * 0.5 + instantVel * 0.5;
      drag.lastX = e.clientX;
      drag.lastTime = nowTime;

      if (drag.lockedAxis === "none") {
        if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy) * 0.9) return;

        const idx = pages.indexOf(currentPage);
        if (dx < 0) {
          if (idx >= pages.length - 1) {
            drag.active = false;
            return;
          }
          if (
            (currentPage === "page-greeting" && cakeTapCount < 3) ||
            (currentPage === "page-gate" && !isGateUnlocked)
          ) {
            drag.active = false;
            wasDraggedRef.current = true;
            scheduleDragReset();
            triggerLockedNudge(currentPage);
            return;
          }
          drag.mode = "forward";
          drag.toPage = pages[idx + 1];
        } else {
          if (idx <= 0) {
            drag.active = false;
            return;
          }
          drag.mode = "backward";
          drag.toPage = pages[idx - 1];
        }

        drag.lockedAxis = "x";
        drag.startX = e.clientX;
        wasDraggedRef.current = true;
        dragProgressRef.current = 0;
        setFlipSession({
          mode: drag.mode,
          fromPage: currentPage,
          toPage: drag.toPage,
          phase: "dragging",
          startProgress: 0,
          targetProgress: 0,
        });

        try {
          bookStageRef.current?.setPointerCapture?.(e.pointerId);
        } catch {
          // Ignore synthetic or already released pointer
        }
      }

      if (drag.lockedAxis === "x" && drag.mode && leafRef.current) {
        const activeDx = e.clientX - drag.startX;
        const stageWidth = bookStageRef.current?.clientWidth || 360;
        const flipSpan = Math.min(stageWidth * 0.55, 290);
        const progress =
          drag.mode === "forward"
            ? Math.min(1, Math.max(0, -activeDx / flipSpan))
            : Math.min(1, Math.max(0, activeDx / flipSpan));

        dragProgressRef.current = progress;
        const v = getLeafVisuals(drag.mode, progress);
        leafRef.current.style.transform = `rotateY(${v.angle}deg)`;
        leafRef.current.style.opacity = String(v.opacity);
        if (underShadowRef.current) {
          underShadowRef.current.style.opacity = String(v.underShadowOpacity);
        }
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag.active) return;
      if (drag.pointerId !== null && e.pointerId !== drag.pointerId) return;
      drag.active = false;

      if (drag.lockedAxis === "x") {
        try {
          if (bookStageRef.current?.hasPointerCapture?.(e.pointerId)) {
            bookStageRef.current.releasePointerCapture(e.pointerId);
          }
        } catch {
          // Ignore already released pointer
        }
      }

      scheduleDragReset();

      // Fast flick fallback
      if (drag.lockedAxis === "none") {
        const dx = e.clientX - drag.startX;
        const dy = e.clientY - drag.startY;
        const idx = pages.indexOf(currentPage);
        if (Math.abs(dx) > 24 && Math.abs(dx) > Math.abs(dy)) {
          if (dx < 0 && idx < pages.length - 1) {
            if (
              (currentPage === "page-greeting" && cakeTapCount < 3) ||
              (currentPage === "page-gate" && !isGateUnlocked)
            ) {
              triggerLockedNudge(currentPage);
              return;
            }
            setFlipSession({
              mode: "forward",
              fromPage: currentPage,
              toPage: pages[idx + 1],
              phase: "settling",
              startProgress: 0.04,
              targetProgress: 1,
            });
          } else if (dx > 0 && idx > 0) {
            setFlipSession({
              mode: "backward",
              fromPage: currentPage,
              toPage: pages[idx - 1],
              phase: "settling",
              startProgress: 0.04,
              targetProgress: 1,
            });
          }
        }
        return;
      }

      const mode = drag.mode;
      const toPage = drag.toPage;
      drag.lockedAxis = "none";
      drag.mode = null;
      drag.toPage = null;

      if (!mode || !toPage) return;

      const startProgress = dragProgressRef.current;
      const shouldComplete =
        mode === "forward"
          ? startProgress > 0.24 ||
            (startProgress > 0.1 && drag.velocityX < -0.2) ||
            drag.velocityX < -0.4
          : startProgress > 0.24 ||
            (startProgress > 0.1 && drag.velocityX > 0.2) ||
            drag.velocityX > 0.4;

      setFlipSession({
        mode,
        fromPage: currentPage,
        toPage,
        phase: "settling",
        startProgress,
        targetProgress: shouldComplete ? 1 : 0,
      });
    };

    window.addEventListener("pointermove", handlePointerMove, {
      passive: true,
    });
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
    };
  }, [cakeTapCount, currentPage, isGateUnlocked, pages, triggerLockedNudge]);

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (flipSession) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;

    if (dragResetTimerRef.current !== null) {
      window.clearTimeout(dragResetTimerRef.current);
      dragResetTimerRef.current = null;
    }
    wasDraggedRef.current = false;
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      lockedAxis: "none",
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastTime: performance.now(),
      velocityX: 0,
      mode: null,
      toPage: null,
    };
  };

  // Logika Ketuk Kue 3 Kali -> Buka Foto + Mulai Menulis Ucapan
  const handleCakeTap = useCallback(() => {
    if (cakeTapCount >= 3) return;

    lofiBgm.init();
    setGreetingBlockedHint(null);
    setCakeTapBounce(true);
    if (cakeBounceTimerRef.current !== null) {
      window.clearTimeout(cakeBounceTimerRef.current);
    }
    cakeBounceTimerRef.current = window.setTimeout(() => {
      cakeBounceTimerRef.current = null;
      setCakeTapBounce(false);
    }, 150);

    const nextTap = cakeTapCount + 1;
    setCakeTapCount(nextTap);

    if (nextTap >= 3) {
      setPhotoAnimating(true);
      if (!lofiBgm.getIsPlaying()) {
        lofiBgm.start();
      }
      lofiBgm.playWishChime();
      greetingPenRef.current = 0;
      confetti({
        particleCount: 55,
        spread: 72,
        origin: { y: 0.56 },
        colors: ROMANCE_CONFETTI_COLORS,
      });
    }
  }, [cakeTapCount]);

  const underPageId: PageId | null = flipSession
    ? flipSession.mode === "forward"
      ? flipSession.toPage
      : flipSession.fromPage
    : null;

  const turningPageId: PageId | null = flipSession
    ? flipSession.mode === "forward"
      ? flipSession.fromPage
      : flipSession.toPage
    : null;

  const currentIdx = pages.indexOf(currentPage);
  const hasPrev = currentIdx > 0;
  const hasNext = currentIdx >= 0 && currentIdx < pages.length - 1;

  const handleOpenBook = useCallback(() => {
    triggerProgrammaticFlip("forward");
  }, [triggerProgrammaticFlip]);

  const handleFlipPrev = useCallback(() => {
    triggerProgrammaticFlip("backward");
  }, [triggerProgrammaticFlip]);

  const handleFlipNext = useCallback(() => {
    triggerProgrammaticFlip("forward");
  }, [triggerProgrammaticFlip]);

  const sharedPageProps = {
    hasPrev,
    hasNext,
    onOpenBook: handleOpenBook,
    onFlipPrev: handleFlipPrev,
    onFlipNext: handleFlipNext,
    cakeTapCount,
    cakeTapBounce,
    cakeImgError,
    animatePhotoReveal: photoAnimating,
    onCakeImgError: handleCakeImgError,
    onCakeTap: handleCakeTap,
    greetingBlockedHint,
    greetingPenRef,
    greetingWritten,
    onGreetingComplete: handleGreetingComplete,
    isGateUnlocked,
    animateGateUnlock: gateJustUnlocked,
    unlockMethod,
    clockTapCount,
    clockFalling,
    clockTapBounce,
    onClockTap: handleClockTap,
    onTimeUnlocked: handleTimeUnlocked,
    gateBlockedHint,
    letterPages,
    letterPageIds,
    letterProgressRef,
    completedLetterPages,
    onLetterComplete: handleLetterComplete,
  };

  return (
    <div className="h-[100dvh] w-full overflow-hidden romance-page-outer flex flex-col py-4 pl-4 pr-3 sm:py-6 sm:pl-6 sm:pr-5 relative">
      {/* Main 3D Stacked Paper Container */}
      <main className="w-full h-full flex-1 relative z-10 pr-2.5 pb-2.5 sm:pr-3.5 sm:pb-3.5">
        <div
          ref={bookStageRef}
          onPointerDown={handleStagePointerDown}
          onDragStart={(e) => e.preventDefault()}
          className={`book-stage-3d relative w-full h-full ${lockedNudge ? "book-locked-nudge" : ""}`}
        >
          {/* Realistic 3D Stacked Paper Sheets Peeking at Outer Right & Bottom Edges */}
          <div
            className="pointer-events-none absolute inset-0 translate-x-2.5 translate-y-2.5 sm:translate-x-3.5 sm:translate-y-3.5 rotate-[0.45deg] paper-stack-back-2"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-0 translate-x-1.5 translate-y-1.5 sm:translate-x-2 sm:translate-y-2 -rotate-[0.25deg] paper-stack-back-1"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-0 translate-x-[3px] translate-y-[3px] bg-[#FAF4E8] border border-[#D4BD9A] rounded-[6px_18px_18px_6px]"
            aria-hidden="true"
          />

          {/* Stationary Binder Rings Anchored Along the Left Spine */}
          <BookSpineRings />

          {/* Resting Page OR Lightweight GPU-Composited 3D Book Leaf Transition */}
          {!flipSession || !underPageId || !turningPageId ? (
            <div className="relative w-full h-full z-10">
              <PageSheet
                pageId={currentPage}
                isActivePage={true}
                {...sharedPageProps}
              />
            </div>
          ) : (
            <>
              {/* Underneath Page Being Revealed / Covered */}
              <div className="absolute inset-0 z-10">
                <PageSheet
                  pageId={underPageId}
                  isActivePage={false}
                  {...sharedPageProps}
                  animatePhotoReveal={false}
                  animateGateUnlock={false}
                />
                <div
                  ref={underShadowRef}
                  className="pointer-events-none absolute inset-0 rounded-[6px_18px_18px_6px] z-30"
                  style={{
                    background:
                      "linear-gradient(to right, rgba(42, 24, 15, 0.72) 0%, rgba(42, 24, 15, 0.25) 30%, transparent 72%)",
                    opacity: 0,
                    willChange: "opacity",
                  }}
                />
              </div>

              {/* Single GPU-Composited Turning Leaf Hinged on Left Spine */}
              <div
                ref={leafRef}
                className="book-leaf-3d absolute inset-0 z-20 pointer-events-none"
                style={{
                  transform: `rotateY(${flipSession.mode === "backward" ? -LEAF_MAX_ANGLE : 0}deg)`,
                  opacity: flipSession.mode === "backward" ? 0.22 : 1,
                }}
              >
                <PageSheet
                  pageId={turningPageId}
                  isActivePage={false}
                  {...sharedPageProps}
                  animatePhotoReveal={false}
                  animateGateUnlock={false}
                />
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
