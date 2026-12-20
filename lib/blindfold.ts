import { puzzles } from "cubing/puzzles";

export type OrbitName = "edges" | "corners";

export type CubeAnalysis = {
  edgeState: StickerState;
  cornerState: StickerState;
  edgeMemo: string[];
  cornerMemo: string[];
  facelets: Record<string, string[]>;
  parity: boolean;
};

export type StickerState = Record<string, string>;

export type TraceInfo = {
  solved: boolean;
  cycleBreak: boolean;
  expectedTarget: string | null;
  buffer: string;
  bufferName: string;
  unsolvedPieces: number;
  validCycleBreakTargets: string[];
};

type OrbitPattern = {
  pieces: number[];
  orientation: number[];
};

// cubing.js uses these piece orders for the 3x3 KPuzzle. Each group is ordered
// so adding the orientation value selects the sticker currently facing a slot.
export const EDGE_GROUPS = [
  ["C", "I"], // UF
  ["B", "M"], // UR — Old Pochmann buffer
  ["A", "Q"], // UB
  ["D", "E"], // UL
  ["U", "K"], // DF
  ["V", "O"], // DR
  ["W", "S"], // DB
  ["X", "G"], // DL
  ["J", "P"], // FR
  ["L", "F"], // FL
  ["T", "N"], // BR
  ["R", "H"], // BL
] as const;

export const CORNER_GROUPS = [
  ["C", "J", "M"], // UFR
  ["B", "N", "Q"], // URB
  ["A", "R", "E"], // UBL — Old Pochmann buffer
  ["D", "F", "I"], // ULF
  ["V", "P", "K"], // DFR
  ["U", "L", "G"], // DLF
  ["X", "H", "S"], // DBL
  ["W", "T", "O"], // DRB
] as const;

const FACE_SLOTS = {
  U: { letters: ["A", "B", "C", "D"], center: "U" },
  L: { letters: ["E", "F", "G", "H"], center: "L" },
  F: { letters: ["I", "J", "K", "L"], center: "F" },
  R: { letters: ["M", "N", "O", "P"], center: "R" },
  B: { letters: ["Q", "R", "S", "T"], center: "B" },
  D: { letters: ["U", "V", "W", "X"], center: "D" },
} as const;

function stickerState(
  pattern: OrbitPattern,
  groups: readonly (readonly string[])[],
): StickerState {
  const state: StickerState = {};

  groups.forEach((position, positionIndex) => {
    const piece = groups[pattern.pieces[positionIndex]];
    const orientation = pattern.orientation[positionIndex];

    position.forEach((slot, stickerIndex) => {
      state[slot] = piece[(stickerIndex + orientation) % position.length];
    });
  });

  return state;
}

function isSolved(
  state: StickerState,
  groups: readonly (readonly string[])[],
) {
  return groups.flat().every((letter) => state[letter] === letter);
}

function swapBufferWithTarget(
  state: StickerState,
  groups: readonly (readonly string[])[],
  buffer: string,
  target: string,
) {
  const bufferGroup = groups.find((group) => group.includes(buffer));
  const targetGroup = groups.find((group) => group.includes(target));

  if (!bufferGroup || !targetGroup || bufferGroup === targetGroup) return false;

  const targetOffset = targetGroup.indexOf(target);
  for (let index = 0; index < bufferGroup.length; index += 1) {
    const bufferSlot = bufferGroup[index];
    const targetSlot = targetGroup[(targetOffset + index) % targetGroup.length];
    [state[bufferSlot], state[targetSlot]] = [
      state[targetSlot],
      state[bufferSlot],
    ];
  }

  return true;
}

function canonicalMemo(
  initialState: StickerState,
  groups: readonly (readonly string[])[],
  buffer: string,
) {
  const state = { ...initialState };
  const bufferGroup = groups.find((group) => group.includes(buffer))!;
  const memo: string[] = [];

  for (let guard = 0; guard < 100 && !isSolved(state, groups); guard += 1) {
    const occupant = state[buffer];
    let target = occupant;

    if (bufferGroup.includes(occupant)) {
      const cycleBreak = groups.find(
        (group) =>
          !group.includes(buffer) &&
          group.some((letter) => state[letter] !== letter),
      );
      if (!cycleBreak) break;
      target = cycleBreak[0];
    }

    memo.push(target);
    swapBufferWithTarget(state, groups, buffer, target);
  }

  return memo;
}

function faceForSticker(letter: string) {
  const code = letter.charCodeAt(0) - 65;
  return ["U", "L", "F", "R", "B", "D"][Math.floor(code / 4)];
}

function buildFacelets(edgeState: StickerState, cornerState: StickerState) {
  return Object.fromEntries(
    Object.entries(FACE_SLOTS).map(([face, definition]) => {
      const [a, b, c, d] = definition.letters;
      const occupants = [
        cornerState[a],
        edgeState[a],
        cornerState[b],
        edgeState[d],
        definition.center,
        edgeState[b],
        cornerState[d],
        edgeState[c],
        cornerState[c],
      ];
      return [
        face,
        occupants.map((sticker, index) =>
          index === 4 ? definition.center : faceForSticker(sticker),
        ),
      ];
    }),
  );
}

export async function analyzeScramble(scramble: string): Promise<CubeAnalysis> {
  const kpuzzle = await puzzles["3x3x3"].kpuzzle();
  const pattern = kpuzzle.defaultPattern().applyAlg(scramble).patternData;
  const edgeState = stickerState(pattern.EDGES, EDGE_GROUPS);
  const cornerState = stickerState(pattern.CORNERS, CORNER_GROUPS);
  const edgeMemo = canonicalMemo(edgeState, EDGE_GROUPS, "B");
  const cornerMemo = canonicalMemo(cornerState, CORNER_GROUPS, "A");

  return {
    edgeState,
    cornerState,
    edgeMemo,
    cornerMemo,
    facelets: buildFacelets(edgeState, cornerState),
    parity: edgeMemo.length % 2 === 1,
  };
}

export function normalizeMemo(value: string) {
  return value.toUpperCase().match(/[A-X]/g) ?? [];
}

export function validateMemo(
  initialState: StickerState,
  targets: string[],
  orbit: OrbitName,
) {
  const groups: readonly (readonly string[])[] =
    orbit === "edges" ? EDGE_GROUPS : CORNER_GROUPS;
  const buffer = orbit === "edges" ? "B" : "A";
  const bufferGroup = groups.find((group) => group.includes(buffer))!;
  const state = { ...initialState };

  for (const target of targets) {
    if (bufferGroup.includes(target)) {
      return { valid: false, reason: `${target} is a buffer sticker.` };
    }
    if (!swapBufferWithTarget(state, groups, buffer, target)) {
      return { valid: false, reason: `${target} is not a valid ${orbit} target.` };
    }
  }

  const unsolvedPieces = groups.filter((group) =>
    group.some((letter) => state[letter] !== letter),
  ).length;

  return {
    valid: isSolved(state, groups),
    reason:
      unsolvedPieces === 0
        ? "Solved"
        : `${unsolvedPieces} ${orbit === "edges" ? "edge" : "corner"} piece${
            unsolvedPieces === 1 ? "" : "s"
          } still unsolved.`,
  };
}

function orbitConfig(orbit: OrbitName) {
  return orbit === "edges"
    ? {
        groups: EDGE_GROUPS as readonly (readonly string[])[],
        buffer: "B",
        bufferName: "UR",
      }
    : {
        groups: CORNER_GROUPS as readonly (readonly string[])[],
        buffer: "A",
        bufferName: "UBL",
      };
}

export function getTraceInfo(
  state: StickerState,
  orbit: OrbitName,
): TraceInfo {
  const { groups, buffer, bufferName } = orbitConfig(orbit);
  const bufferGroup = groups.find((group) => group.includes(buffer))!;
  const solved = isSolved(state, groups);
  const occupant = state[buffer];
  const cycleBreak = !solved && bufferGroup.includes(occupant);
  const unsolvedGroups = groups.filter((group) =>
    group.some((letter) => state[letter] !== letter),
  );

  return {
    solved,
    cycleBreak,
    expectedTarget: solved || cycleBreak ? null : occupant,
    buffer,
    bufferName,
    unsolvedPieces: unsolvedGroups.length,
    validCycleBreakTargets: cycleBreak
      ? unsolvedGroups
          .filter((group) => !group.includes(buffer))
          .flatMap((group) => [...group])
      : [],
  };
}

export function submitTraceTarget(
  initialState: StickerState,
  target: string,
  orbit: OrbitName,
) {
  const { groups, buffer } = orbitConfig(orbit);
  const info = getTraceInfo(initialState, orbit);
  const normalizedTarget = target.toUpperCase();

  if (info.solved) {
    return {
      valid: false,
      reason: `All ${orbit} are already traced.`,
      state: { ...initialState },
      solved: true,
    };
  }

  if (!/^[A-X]$/.test(normalizedTarget)) {
    return {
      valid: false,
      reason: "Enter one Speffz letter from A to X.",
      state: { ...initialState },
      solved: false,
    };
  }

  if (info.cycleBreak) {
    if (!info.validCycleBreakTargets.includes(normalizedTarget)) {
      return {
        valid: false,
        reason: "Choose a sticker from any unsolved non-buffer piece.",
        state: { ...initialState },
        solved: false,
      };
    }
  } else if (normalizedTarget !== info.expectedTarget) {
    return {
      valid: false,
      reason: `That sticker is not currently in the ${info.bufferName} buffer.`,
      state: { ...initialState },
      solved: false,
    };
  }

  const state = { ...initialState };
  swapBufferWithTarget(state, groups, buffer, normalizedTarget);

  return {
    valid: true,
    reason: info.cycleBreak ? "Valid cycle break." : "Correct target.",
    state,
    solved: isSolved(state, groups),
  };
}

export function pairMemo(letters: string[]) {
  const pairs: string[] = [];
  for (let index = 0; index < letters.length; index += 2) {
    pairs.push(letters.slice(index, index + 2).join(""));
  }
  return pairs.join(" · ");
}
