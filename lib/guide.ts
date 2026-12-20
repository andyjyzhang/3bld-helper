export type ResourceKind = "video" | "playlist" | "doc" | "tool";

export type Resource = {
  kind: ResourceKind;
  title: string;
  source: string;
  url: string;
  note?: string;
};

export type Alg = { label: string; moves: string };

export type Stage = {
  id: string;
  number: string;
  name: string;
  short: string;
  tagline: string;
  edges: string;
  corners: string;
  target: string;
  optional?: boolean;
  summary: string;
  learn: string[];
  algs?: Alg[];
  milestone: string;
  practice?: { label: string; href: string };
  resources: Resource[];
};

/*
 * Every link below was checked when this guide was written (Dec 2026).
 * Video titles/authors come from YouTube's oEmbed data. If a link rots,
 * replace it rather than guessing a new URL.
 */
export const STAGES: Stage[] = [
  {
    id: "foundations",
    number: "00",
    name: "Foundations",
    short: "Foundations",
    tagline: "What to have down before you put the blindfold on.",
    edges: "—",
    corners: "—",
    target: "Comfortable sighted",
    summary:
      "Blindfolded solving is its own skill, separate from speed solving. You don't need to be fast, but you do need to be fluent with notation and a handful of PLLs, because almost every beginner method is built from them.",
    learn: [
      "Standard notation, including slice moves (M) and wide moves (r, Rw).",
      "The T-perm, Jb-perm and Y-perm as clean, automatic finger tricks. Old Pochmann is built on them.",
      "Always hold the cube the same way: white on top, green in front.",
      "Read jperm.net/bld once end to end before you start, so you know where you're heading.",
    ],
    milestone:
      "You can do a T-perm and Y-perm without thinking, and you can apply a scramble without mistakes.",
    resources: [
      {
        kind: "doc",
        title: "How To Solve a Rubik's Cube Blindfolded",
        source: "J Perm · jperm.net",
        url: "https://jperm.net/bld",
        note: "Written companion to his video: letter scheme, setup moves, parity.",
      },
      {
        kind: "doc",
        title: "Blindfolded Solving overview",
        source: "Speedsolving wiki",
        url: "https://www.speedsolving.com/wiki/index.php/Blindfolded_Solving",
        note: "Glossary and a map of every BLD method.",
      },
    ],
  },
  {
    id: "letters",
    number: "01",
    name: "Letter scheme & tracing",
    short: "Speffz + tracing",
    tagline: "Turn stickers into letters and learn to follow cycles.",
    edges: "Trace",
    corners: "Trace",
    target: "Trace any scramble",
    summary:
      "Every sticker gets a letter (Speffz, A–X), separately for edges and corners. Memorizing a solve just means following the piece in the buffer to where it belongs, writing down that letter, and repeating. When the buffer piece comes home early, you break into a new cycle.",
    learn: [
      "Speffz: letters A–X go clockwise around each face in the order U, L, F, R, B, D.",
      "Tracing: ask what is in the buffer and where it belongs, then follow it to the next target.",
      "Cycle breaks: when the buffer piece is solved but other pieces aren't, shoot to any unsolved piece.",
      "Flipped edges and twisted corners show up as short cycles. Treat them as normal targets for now.",
    ],
    milestone:
      "You can trace a full scramble, edges and corners, with no mistakes. Speed doesn't matter yet.",
    practice: { label: "Practice with guided trace", href: "/#top" },
    resources: [
      {
        kind: "video",
        title: "Beginner Blindfolded Tutorial Part 1: Lettering Scheme and Tracing",
        source: "Swift Cubing · Charlie Eggins",
        url: "https://www.youtube.com/watch?v=fqIU6Plcjr0",
      },
      {
        kind: "video",
        title: "How to memorise your letter scheme for 3BLD",
        source: "Jack Cai",
        url: "https://www.youtube.com/watch?v=Wwcw1_JQSQE",
        note: "Learn to find letters without reciting the alphabet.",
      },
      {
        kind: "doc",
        title: "Speffz letter scheme",
        source: "Speedsolving wiki",
        url: "https://www.speedsolving.com/wiki/index.php/Speffz",
      },
    ],
  },
  {
    id: "old-pochmann",
    number: "02",
    name: "Old Pochmann",
    short: "Old Pochmann",
    tagline: "The classic first method: one piece at a time.",
    edges: "OP (T-perm)",
    corners: "OP (Y-perm)",
    target: "First success → sub-2:00",
    summary:
      "Old Pochmann (also called Classic Pochmann) swaps the buffer with one target at a time. You do a setup move to bring the target to the swap spot, do the swap alg, then undo the setup. It's slow, but it's only about five algorithms, and everything later builds on it. This trainer uses the same buffers.",
    learn: [
      "Edges: buffer UR (B), swap spot UL (D), swapped with a T-perm.",
      "Corners: buffer UBL (A), swap spot DFR (P), swapped with a modified Y-perm.",
      "Setup moves must not disturb the buffer or the swap spot. Always undo them.",
      "Parity: with an odd number of edge targets, do the parity alg between edges and corners.",
      "Execute edges first, then parity if needed, then corners.",
    ],
    algs: [
      { label: "Edge swap: T-perm (UR ↔ UL)", moves: "R U R' U' R' F R2 U' R' U' R U R' F'" },
      { label: "Corner swap: modified Y-perm (UBL ↔ DFR)", moves: "R U' R' U' R U R' F' R U R' U' R' F R" },
      { label: "Parity (J Perm's version)", moves: "R U' R' U' R U R D R' U' R D' R' U2 R' U'" },
    ],
    milestone:
      "Most of your attempts succeed and you're around 2:00 or faster. J Perm calls sub-2 reasonable and sub-1 possible with OP.",
    practice: { label: "Drill OP memo in the trainer", href: "/" },
    resources: [
      {
        kind: "video",
        title: "How to Solve the Rubik's Cube Blindfolded Tutorial [Pochmann Method]",
        source: "J Perm",
        url: "https://www.youtube.com/watch?v=A64Sy4WKiWY",
        note: "The go-to beginner tutorial. Full setup-move list and an example memo.",
      },
      {
        kind: "doc",
        title: "jperm.net/bld: written OP guide",
        source: "J Perm · jperm.net",
        url: "https://jperm.net/bld",
        note: "Same buffers and algs as this trainer.",
      },
      {
        kind: "video",
        title: "M2 / Old Pochmann Blindfold Tutorial: Part 1",
        source: "eLimeback",
        url: "https://www.youtube.com/watch?v=ncpkVvIEcKc",
        note: "Older multi-part series covering OP corners alongside M2.",
      },
      {
        kind: "doc",
        title: "Classic Pochmann",
        source: "Speedsolving wiki",
        url: "https://www.speedsolving.com/wiki/index.php/Classic_Pochmann",
      },
    ],
  },
  {
    id: "memo",
    number: "03",
    name: "Better memo",
    short: "Letter pairs",
    tagline: "Stop memorizing letters. Memorize images.",
    edges: "Letter pairs",
    corners: "Letter pairs / audio",
    target: "Memo < 45s",
    summary:
      "Once execution is reliable, memo is usually the bottleneck. Group targets into pairs (LF, DS…) and turn each pair into a word or image, then chain the images into a quick story. Many solvers use images for edges and audio (just saying the pairs) for corners.",
    learn: [
      "Build a letter-pair list (all 24×24 pairs) gradually. Start with the pairs you see most often.",
      "Chain images into a short, vivid story, or place them along a familiar route (a memory palace).",
      "Use audio memo or rhythm for the corners, since they're short.",
      "Review the memo once before you put on the blindfold.",
    ],
    milestone:
      "Memo stops being the slow part and you rarely forget targets mid-solve.",
    practice: { label: "Time your memo in the trainer", href: "/" },
    resources: [
      {
        kind: "video",
        title: "How to Make and Use Letter Pairs for BLD",
        source: "Cubing World · Riley",
        url: "https://www.youtube.com/watch?v=KK6-7eDw0_s",
      },
      {
        kind: "video",
        title: "3x3 Blindfolded: 10 Tips for Faster & Easier Memo",
        source: "GuardCube",
        url: "https://www.youtube.com/watch?v=CFzIemRwwqI",
      },
      {
        kind: "doc",
        title: "BLD Memorization",
        source: "Speedsolving wiki",
        url: "https://www.speedsolving.com/wiki/index.php/BLD_Memorization",
        note: "Visual, audio, letter-pair and memory-palace techniques.",
      },
    ],
  },
  {
    id: "m2",
    number: "04",
    name: "M2 edges",
    short: "M2 / OP",
    tagline: "The classic intermediate upgrade for edges.",
    edges: "M2",
    corners: "OP",
    target: "≈ sub-1:30",
    summary:
      "M2 works like Old Pochmann, but the swap is a single M2 move instead of a T-perm, which makes edges much faster. The buffer moves to DF and the swap spot to UB. It's not a good first method, but it's a great second one. Lots of intermediate solvers stay with M2 edges and OP corners for a long time.",
    learn: [
      "Buffer DF, swap spot UB (A). Setup, then M2, then undo the setup.",
      "Because every M2 moves the M slice, the targets C, I, W and S use special algs.",
      "After an odd number of targets, the M slice is off by M2. Keep track of that while solving.",
      "M2 has its own parity alg. Learn it alongside the special cases.",
    ],
    algs: [{ label: "The swap itself", moves: "M2" }],
    milestone:
      "M2 edges feel automatic, special cases included, and your full solves are well under OP pace.",
    resources: [
      {
        kind: "video",
        title: "Rubik's Cube Blindfolded: M2 Method Tutorial",
        source: "J Perm",
        url: "https://www.youtube.com/watch?v=JTkSQxWk_u8",
      },
      {
        kind: "video",
        title: "M2 / Old Pochmann Tutorial part 3.5: Special edge cases",
        source: "eLimeback",
        url: "https://www.youtube.com/watch?v=2cL6ZYtmeXU",
      },
      {
        kind: "doc",
        title: "Blindfold Cubing with M2",
        source: "Cubefreak (mirror) · Shotaro Makisumi",
        url: "https://defhacks.github.io/cubefreak-mirror/bld/m2_guide.html",
        note: "Classic written guide with worked examples.",
      },
      {
        kind: "doc",
        title: "M2/R2",
        source: "Speedsolving wiki",
        url: "https://www.speedsolving.com/wiki/index.php/M2/R2",
      },
    ],
  },
  {
    id: "orozco",
    number: "05",
    name: "Orozco",
    short: "Orozco",
    tagline: "A bridge into commutators, with a fixed helper piece.",
    edges: "Orozco",
    corners: "Orozco",
    target: "≈ sub-1:15",
    optional: true,
    summary:
      "Orozco uses 3-Style-like commutators, but one of the three pieces is always the same helper. That makes it a stepping stone: you learn to write and execute commutators with a fraction of the cases. You can skip it and go straight to 3-Style. Many people use it for corners first.",
    learn: [
      "Each target is solved with two commutators that go through a fixed helper piece (for corners, buffer UFR and helper UBR).",
      "You can learn it from algorithm lists or work the commutators out yourself. Working them out builds 3-Style intuition.",
      "Switch buffers to the 3-Style ones (UF / UFR) now so you don't have to relearn later.",
    ],
    milestone:
      "You can explain why a commutator only moves three pieces, and Orozco corners feel faster than OP.",
    resources: [
      {
        kind: "video",
        title: "Orozco Tutorial: 3BLD Method (Corners)",
        source: "Jack Cai",
        url: "https://www.youtube.com/watch?v=X06bOHk0o4s",
        note: "Recommends Orozco as a placeholder before 3-Style.",
      },
      {
        kind: "video",
        title: "Eka & Orozco 3x3 Blindfolded Methods Tutorial [Edges]",
        source: "J Perm",
        url: "https://www.youtube.com/watch?v=kGCWIgmvFJw",
      },
      {
        kind: "video",
        title: "How the Orozco Method for 3BLD Corners Works",
        source: "Aiden Bartlett",
        url: "https://www.youtube.com/watch?v=I3ljD9SHPb8",
      },
      {
        kind: "doc",
        title: "Orozco tutorial (Google Doc)",
        source: "Community guide",
        url: "https://docs.google.com/document/u/0/d/1sPvzowlU1M6PV_CQhQnf6RthclGAMJEvf5wXNSZJQAg/mobilebasic",
        note: "Edges + corners, commutator primer, alg tables, parity.",
      },
    ],
  },
  {
    id: "3-style",
    number: "06",
    name: "3-Style",
    short: "3-Style",
    tagline: "What the fastest blindsolvers use: two targets per commutator.",
    edges: "3-Style (UF)",
    corners: "3-Style (UFR)",
    target: "sub-1:00 → sub-30",
    summary:
      "3-Style solves two targets at once with a 3-cycle commutator that includes the buffer, which halves the number of algs per solve. Commutators look like [A, B] = A B A' B', usually with a setup: [S: [A, B]]. Start with corners (fewer cases), then edges. Learn the commutators intuitively first, and look up better algs later.",
    learn: [
      "Commutator anatomy: an interchange (one move swapping two targets) and an insertion (three moves that bring the third target in).",
      "Conjugates [S: X] = S X S'. Setup moves turn an awkward case into a pure commutator.",
      "Buffers UFR (corners) and UF (edges) are the most common.",
      "Parity, twisted corners and flipped edges need their own algs.",
      "Drill one letter at a time, e.g. every case starting with A, until each one is automatic.",
    ],
    algs: [
      { label: "Pure corner commutator [R' D' R, U]", moves: "R' D' R U R' D R U'" },
      { label: "Edge commutator [M', U2]", moves: "M' U2 M U2" },
    ],
    milestone:
      "You can recognize and execute most comms without pausing, and you're consistently sub-1:00. Then it's about reps.",
    resources: [
      {
        kind: "video",
        title: "3x3 Blindfolded: 3-Style Method Tutorial (3BLD)",
        source: "J Perm",
        url: "https://www.youtube.com/watch?v=9KPqwwKNldc",
        note: "Overview and edges.",
      },
      {
        kind: "video",
        title: "Full 3-Style Blindfolded Method [Corners] Tutorial",
        source: "J Perm",
        url: "https://www.youtube.com/watch?v=7FMU90zhhWs",
      },
      {
        kind: "video",
        title: "3-Style Method: Parity / Corner Twists / Edge Flips!",
        source: "J Perm",
        url: "https://www.youtube.com/watch?v=ncqJcN9giQA",
      },
      {
        kind: "video",
        title: "Commutators and Conjugates: The Ultimate Instructional Video",
        source: "ImaginaryHuman072889",
        url: "https://www.youtube.com/watch?v=54SGrZbLcoE",
        note: "Deep dive on how and why commutators work.",
      },
      {
        kind: "tool",
        title: "BLDDB: 3BLD algorithm database",
        source: "blddb.net",
        url: "https://blddb.net",
        note: "Commutators for every corner/edge pair, plus twists and parity.",
      },
      {
        kind: "doc",
        title: "3-Style",
        source: "Speedsolving wiki",
        url: "https://www.speedsolving.com/wiki/index.php/3-Style",
      },
    ],
  },
  {
    id: "beyond",
    number: "07",
    name: "Beyond 3-Style",
    short: "Beyond",
    tagline: "Polish, then branch out into bigger blind events.",
    edges: "Floating, 2e2e…",
    corners: "Twist algs",
    target: "sub-30 and below",
    summary:
      "Past full 3-Style, improvements come from efficiency and reps: floating buffers (switching buffers mid-solve to avoid wasted cycle breaks), dedicated twist and flip algs, better parity handling, and slice-move finger tricks. The same skills carry over to 4BLD, 5BLD and Multi-Blind.",
    learn: [
      "Floating buffers: when a buffer gets solved early, keep going with another buffer.",
      "Dedicated algs for twisted corners, flipped edges and parity cases.",
      "Memory palaces for long memo (4BLD/5BLD/MBLD).",
      "Reps, reps, reps. Look over your DNFs to find the weak cases.",
    ],
    milestone: "There isn't one. Pick an event (MBLD, 4BLD, 5BLD) and keep going.",
    resources: [
      {
        kind: "playlist",
        title: "Blindfolded Tutorials (BLD) playlist",
        source: "J Perm",
        url: "https://www.youtube.com/playlist?list=PLI24ciRbl8BUXyPgDEfumkHUDh0IZaqPB",
        note: "Every J Perm BLD video, from M2 through advanced.",
      },
      {
        kind: "doc",
        title: "Getting Faster At Blindfolded",
        source: "J Perm · jperm.net",
        url: "https://jperm.net/bld/faster",
      },
      {
        kind: "video",
        title: "How I Learned 95% of 3-Style Edges in 1 Week (416 cases)",
        source: "J Perm",
        url: "https://www.youtube.com/watch?v=SeQYkhPlTRU",
      },
      {
        kind: "video",
        title: "Anthony's Multiblind (MBLD) tutorial",
        source: "Anthony Cubechester",
        url: "https://www.youtube.com/watch?v=FQosxW6lLhY",
        note: "Letter pairs, memory palaces and review systems.",
      },
    ],
  },
];
