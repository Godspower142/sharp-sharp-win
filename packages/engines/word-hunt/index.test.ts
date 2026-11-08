import { describe, it, expect } from 'vitest';
import { WordHuntEngine, wordHuntEngine } from './index';
import { WordHuntAction } from './types';
import { PUZZLE_SETS } from './words';

const ALL_8_DIRECTIONS = [
  { dr: 0, dc: 1 },
  { dr: 0, dc: -1 },
  { dr: 1, dc: 0 },
  { dr: -1, dc: 0 },
  { dr: 1, dc: 1 },
  { dr: -1, dc: -1 },
  { dr: 1, dc: -1 },
  { dr: -1, dc: 1 },
];

function findWordOccurrences(grid: string[][], word: string) {
  const R = grid.length;
  const C = grid[0].length;
  const W = word.toUpperCase();
  const occurrences: { r: number; c: number; dr: number; dc: number }[] = [];

  for (let r = 0; r < R; r++) {
    for (let c = 0; c < C; c++) {
      for (const dir of ALL_8_DIRECTIONS) {
        let match = true;
        for (let i = 0; i < W.length; i++) {
          const nr = r + dir.dr * i;
          const nc = c + dir.dc * i;
          if (nr < 0 || nr >= R || nc < 0 || nc >= C || grid[nr][nc] !== W[i]) {
            match = false;
            break;
          }
        }
        if (match) {
          occurrences.push({ r, c, dr: dir.dr, dc: dir.dc });
        }
      }
    }
  }
  return occurrences;
}

describe('WordHuntEngine Unit Tests', () => {
  it('generates identical initial state from identical seed', () => {
    const config1 = wordHuntEngine.createConfig('seed-word-123');
    const config2 = wordHuntEngine.createConfig('seed-word-123');

    const state1 = wordHuntEngine.init(config1);
    const state2 = wordHuntEngine.init(config2);

    expect(state1.puzzle.id).toBe(state2.puzzle.id);
    expect(state1.puzzle.targets).toEqual(state2.puzzle.targets);
    expect(state1.puzzle.grid).toEqual(state2.puzzle.grid);
  });

  it('selects puzzles deterministically by difficulty level', () => {
    const configEasy = wordHuntEngine.createConfig('seed-level-test', 'easy');
    const stateEasy = wordHuntEngine.init(configEasy);
    expect(stateEasy.puzzle.difficulty).toBe('easy');

    const configMed = wordHuntEngine.createConfig('seed-level-test', 'medium');
    const stateMed = wordHuntEngine.init(configMed);
    expect(stateMed.puzzle.difficulty).toBe('medium');

    const configHard = wordHuntEngine.createConfig('seed-level-test', 'hard');
    const stateHard = wordHuntEngine.init(configHard);
    expect(stateHard.puzzle.difficulty).toBe('hard');
  });

  it('awards 20 points per letter when finding a target word', () => {
    const engine = new WordHuntEngine();
    const config = engine.createConfig('test-nigerian-vibes');
    let state = engine.init(config);

    // Mock puzzle for isolated test assertion
    state.puzzle = {
      id: 'test-mock-vibes',
      theme: 'Test Vibes',
      difficulty: 'easy',
      rows: 10,
      cols: 10,
      grid: [
        ['L', 'A', 'G', 'O', 'S', 'X', 'Y', 'Z', 'S', 'U'],
        ['A', 'B', 'U', 'J', 'A', 'M', 'P', 'Q', 'U', 'Y'],
        ['S', 'U', 'Y', 'A', 'K', 'A', 'N', 'O', 'Y', 'A'],
        ['K', 'E', 'L', 'O', 'W', 'O', 'J', 'O', 'A', 'M'],
        ['J', 'O', 'L', 'L', 'O', 'F', 'P', 'R', 'R', 'S'],
        ['Z', 'E', 'B', 'U', 'K', 'A', 'O', 'B', 'M', 'T'],
        ['N', 'A', 'I', 'R', 'A', 'M', 'W', 'A', 'Y', 'A'],
        ['C', 'H', 'I', 'N', 'C', 'H', 'I', 'N', 'O', 'R'],
        ['A', 'G', 'B', 'A', 'D', 'A', 'L', 'K', 'J', 'S'],
        ['F', 'E', 'D', 'O', 'W', 'N', 'E', 'W', 'A', 'H'],
      ],
      targets: [
        'LAGOS',
        'ABUJA',
        'SUYA',
        'KANO',
        'JOLLOF',
        'NAIRA',
        'CHINCHIN',
        'AGBADA',
        'EWA',
        'EBUKA',
      ],
      placements: [],
    };

    // 'LAGOS' is at (0,0) to (0,4)
    state = engine.reduce(state, {
      type: 'SELECT_WORD',
      word: 'LAGOS',
      positions: [
        { r: 0, c: 0 },
        { r: 0, c: 1 },
        { r: 0, c: 2 },
        { r: 0, c: 3 },
        { r: 0, c: 4 },
      ],
      t: 3000,
    });

    expect(state.foundWords.length).toBe(1);
    expect(state.foundWordKeys).toEqual(['LAGOS']);
    expect(state.score).toBe(100); // 5 letters * 20 pts
  });

  it('rejects already found words or words not in target list', () => {
    const engine = new WordHuntEngine();
    const config = engine.createConfig('test-dup');
    let state = engine.init(config);
    state.puzzle.targets = ['LAGOS', 'ABUJA'];
    state.puzzle.grid[0] = ['L', 'A', 'G', 'O', 'S', 'X', 'Y', 'Z', 'S', 'U'];

    // Find LAGOS first
    state = engine.reduce(state, {
      type: 'SELECT_WORD',
      word: 'LAGOS',
      positions: [
        { r: 0, c: 0 },
        { r: 0, c: 1 },
        { r: 0, c: 2 },
        { r: 0, c: 3 },
        { r: 0, c: 4 },
      ],
      t: 1000,
    });
    expect(state.score).toBe(100);

    // Try finding LAGOS again
    state = engine.reduce(state, {
      type: 'SELECT_WORD',
      word: 'LAGOS',
      positions: [
        { r: 0, c: 0 },
        { r: 0, c: 1 },
        { r: 0, c: 2 },
        { r: 0, c: 3 },
        { r: 0, c: 4 },
      ],
      t: 2000,
    });
    expect(state.foundWords.length).toBe(1);
    expect(state.score).toBe(100); // unchanged

    // Try finding non-target word
    state = engine.reduce(state, {
      type: 'SELECT_WORD',
      word: 'XYZ',
      positions: [
        { r: 0, c: 5 },
        { r: 0, c: 6 },
        { r: 0, c: 7 },
      ],
      t: 3000,
    });
    expect(state.foundWords.length).toBe(1);
    expect(state.score).toBe(100); // unchanged
  });

  it('evaluates success at >= 7 words and awards +100 bonus for all 10 words', () => {
    const engine = new WordHuntEngine();
    const config = engine.createConfig('test-success-bonus');
    let state = engine.init(config);

    // Mock targets: 10 single-letter words for clean assertion
    const dummyTargets = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
    state.puzzle.targets = dummyTargets;
    state.puzzle.grid[0] = dummyTargets;

    // Find 7 words
    for (let i = 0; i < 7; i++) {
      state = engine.reduce(state, {
        type: 'SELECT_WORD',
        word: dummyTargets[i],
        positions: [{ r: 0, c: i }],
        t: (i + 1) * 1000,
      });
    }

    expect(state.foundWords.length).toBe(7);
    let res = engine.result(state);
    expect(res.success).toBe(true);
    expect(state.isComplete).toBe(false);

    // Find remaining 3 words (all 10)
    for (let i = 7; i < 10; i++) {
      state = engine.reduce(state, {
        type: 'SELECT_WORD',
        word: dummyTargets[i],
        positions: [{ r: 0, c: i }],
        t: (i + 1) * 1000,
      });
    }

    expect(state.foundWords.length).toBe(10);
    expect(state.isComplete).toBe(true);
    // 10 letters * 20 = 200 + 100 bonus = 300
    expect(state.score).toBe(300);
    res = engine.result(state);
    expect(res.success).toBe(true);
    expect(res.score).toBe(300);
  });

  it('golden replay test: deterministic input actions reproduce exact score and state', () => {
    const engine = new WordHuntEngine();
    const config = engine.createConfig('golden-word-seed');

    const runReplay = () => {
      let state = engine.init(config);
      const target = state.puzzle.targets[0];
      const placement = state.puzzle.placements.find((p) => p.word === target);
      expect(placement).toBeDefined();

      const positions = Array.from({ length: target.length }, (_, i) => ({
        r: placement!.start.r + placement!.direction.dr * i,
        c: placement!.start.c + placement!.direction.dc * i,
      }));

      const actions: WordHuntAction[] = [
        {
          type: 'SELECT_WORD',
          word: target,
          positions,
          t: 1500,
        },
      ];

      for (const a of actions) {
        state = engine.reduce(state, a);
      }
      return state;
    };

    const run1 = runReplay();
    const run2 = runReplay();

    expect(run1.puzzle.id).toBe(run2.puzzle.id);
    expect(run1.score).toBe(run2.score);
    expect(run1.foundWords).toEqual(run2.foundWords);
  });
});

describe('WordHunt Comprehensive Puzzle Validation (Every Puzzle)', () => {
  it('contains at least 6 puzzles for each difficulty (easy, medium, hard)', () => {
    const easyPuzzles = PUZZLE_SETS.filter((p) => p.difficulty === 'easy');
    const medPuzzles = PUZZLE_SETS.filter((p) => p.difficulty === 'medium');
    const hardPuzzles = PUZZLE_SETS.filter((p) => p.difficulty === 'hard');

    expect(easyPuzzles.length).toBeGreaterThanOrEqual(6);
    expect(medPuzzles.length).toBeGreaterThanOrEqual(6);
    expect(hardPuzzles.length).toBeGreaterThanOrEqual(6);
    expect(PUZZLE_SETS.length).toBeGreaterThanOrEqual(18);
  });

  PUZZLE_SETS.forEach((puzzle) => {
    describe(`Puzzle: [${puzzle.difficulty.toUpperCase()}] ${puzzle.id} ("${puzzle.theme}")`, () => {
      it('has exactly 10x10 dimensions and 10 target words', () => {
        expect(puzzle.rows).toBe(10);
        expect(puzzle.cols).toBe(10);
        expect(puzzle.grid.length).toBe(10);
        puzzle.grid.forEach((row) => expect(row.length).toBe(10));
        expect(puzzle.targets.length).toBe(10);
        expect(puzzle.placements.length).toBe(10);
      });

      it('satisfies word length constraints for its difficulty level', () => {
        puzzle.targets.forEach((word) => {
          if (puzzle.difficulty === 'easy') {
            expect(word.length).toBeGreaterThanOrEqual(3);
            expect(word.length).toBeLessThanOrEqual(5);
          } else if (puzzle.difficulty === 'medium') {
            expect(word.length).toBeGreaterThanOrEqual(4);
            expect(word.length).toBeLessThanOrEqual(7);
          } else if (puzzle.difficulty === 'hard') {
            expect(word.length).toBeGreaterThanOrEqual(5);
            expect(word.length).toBeLessThanOrEqual(8);
          }
        });
      });

      it('satisfies placement direction constraints for its difficulty level', () => {
        puzzle.placements.forEach((placement) => {
          const { dr, dc } = placement.direction;
          if (puzzle.difficulty === 'easy') {
            // Easy: horizontal L-to-R (0, 1) and vertical top-to-bottom (1, 0) only
            const isEasyDir = (dr === 0 && dc === 1) || (dr === 1 && dc === 0);
            expect(isEasyDir).toBe(true);
          } else if (puzzle.difficulty === 'medium') {
            // Medium: horizontal L-to-R, vertical top-to-bottom, and forward diagonals (1, 1) and (-1, 1)
            const isMedDir =
              (dr === 0 && dc === 1) ||
              (dr === 1 && dc === 0) ||
              (dr === 1 && dc === 1) ||
              (dr === -1 && dc === 1);
            expect(isMedDir).toBe(true);
          } else if (puzzle.difficulty === 'hard') {
            // Hard: any of the 8 directions
            const is8Dir = Math.max(Math.abs(dr), Math.abs(dc)) === 1;
            expect(is8Dir).toBe(true);
          }
        });
      });

      it('has each target word in its stated position and direction with letters matching the grid', () => {
        puzzle.placements.forEach((placement) => {
          const { word, start, direction } = placement;
          let reconstructed = '';
          for (let i = 0; i < word.length; i++) {
            const r = start.r + direction.dr * i;
            const c = start.c + direction.dc * i;
            expect(r).toBeGreaterThanOrEqual(0);
            expect(r).toBeLessThan(10);
            expect(c).toBeGreaterThanOrEqual(0);
            expect(c).toBeLessThan(10);
            reconstructed += puzzle.grid[r][c];
          }
          expect(reconstructed).toBe(word);
        });
      });

      it('has every target word appearing EXACTLY ONCE in the grid (no duplicates anywhere)', () => {
        puzzle.targets.forEach((word) => {
          const occurrences = findWordOccurrences(puzzle.grid, word);
          expect(
            occurrences.length,
            `Word "${word}" in puzzle "${puzzle.id}" appeared ${occurrences.length} times instead of exactly 1! Occurrences: ${JSON.stringify(occurrences)}`
          ).toBe(1);
        });
      });
    });
  });
});
