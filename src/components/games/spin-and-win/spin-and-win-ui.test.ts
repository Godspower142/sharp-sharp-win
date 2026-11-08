import { describe, it, expect } from 'vitest';
import {
  NUM_SLICES,
  SLICE_ANGLE,
  getSliceCenterAngle,
  getSliceTargetAngle,
  calculateFinalSpinAngle,
  isSliceUnderPointer,
} from './spin-wheel-math';
import { WHEEL_SLICES, SPIN_AND_WIN_DEFAULTS } from '@engines/spin-and-win';

describe('Spin & Win Math & Segment Alignment Tests', () => {
  describe('Engine Segments Specification & PRD Integrity', () => {
    it('has exactly 8 official engine slices with exact labels and points', () => {
      expect(WHEEL_SLICES.length).toBe(8);
      expect(NUM_SLICES).toBe(8);
      expect(SLICE_ANGLE).toBe(45);

      const expectedSlices = [
        { index: 0, label: 'Lucky Star', virtualPoints: 50 },
        { index: 1, label: 'Booster', virtualPoints: 20 },
        { index: 2, label: 'Lightning', virtualPoints: 40 },
        { index: 3, label: 'Gem', virtualPoints: 100 },
        { index: 4, label: 'Clover', virtualPoints: 30 },
        { index: 5, label: 'Crown', virtualPoints: 150 },
        { index: 6, label: 'Bullseye', virtualPoints: 25 },
        { index: 7, label: 'Rocket', virtualPoints: 60 },
      ];

      expectedSlices.forEach((exp, idx) => {
        const slice = WHEEL_SLICES[idx];
        expect(slice.index).toBe(exp.index);
        expect(slice.label).toBe(exp.label);
        expect(slice.virtualPoints).toBe(exp.virtualPoints);
      });
    });

    it('requires exactly 3 spins per play session', () => {
      expect(SPIN_AND_WIN_DEFAULTS.totalSpins).toBe(3);
    });
  });

  describe('Segment Angles and Pointer Alignment for All 8 Segments', () => {
    it('guarantees getSliceCenterAngle places slice centers at 45 degree intervals', () => {
      for (let i = 0; i < NUM_SLICES; i++) {
        expect(getSliceCenterAngle(i)).toBe(i * 45);
      }
    });

    it('guarantees that for all 8 segments, the calculated target angle puts the segment centre exactly under the pointer (0 deg)', () => {
      for (let i = 0; i < NUM_SLICES; i++) {
        const targetAngle = getSliceTargetAngle(i);
        // (sliceCenter + targetAngle) % 360 must be 0
        const sliceCenter = getSliceCenterAngle(i);
        const pointerPos = (sliceCenter + targetAngle) % 360;
        expect(pointerPos).toBe(0);
        expect(isSliceUnderPointer(i, targetAngle)).toBe(true);
      }
    });

    it('guarantees that calculateFinalSpinAngle aligns all 8 segments under the pointer from initial 0 deg', () => {
      const initialRotation = 0;
      for (let i = 0; i < NUM_SLICES; i++) {
        const finalAngle = calculateFinalSpinAngle(initialRotation, i, 6);
        // Must rotate forward at least 6 full turns (2160 deg)
        expect(finalAngle).toBeGreaterThanOrEqual(initialRotation + 6 * 360);
        // Must align slice i under the top pointer
        expect(isSliceUnderPointer(i, finalAngle)).toBe(true);
      }
    });

    it('guarantees that calculateFinalSpinAngle aligns all 8 segments from non-zero and arbitrary rotations', () => {
      const arbitraryRotations = [45, 120, 315, 720, 2430.5];

      arbitraryRotations.forEach((currRot) => {
        for (let i = 0; i < NUM_SLICES; i++) {
          const finalAngle = calculateFinalSpinAngle(currRot, i, 5);
          expect(finalAngle).toBeGreaterThan(currRot);
          expect(isSliceUnderPointer(i, finalAngle)).toBe(true);
        }
      });
    });

    it('maintains exact alignment through 3 consecutive spins of a play', () => {
      let cumulativeRotation = 0;
      const sequence = [3, 0, 7]; // Gem -> Lucky Star -> Rocket

      sequence.forEach((sliceIdx) => {
        cumulativeRotation = calculateFinalSpinAngle(cumulativeRotation, sliceIdx, 6);
        expect(isSliceUnderPointer(sliceIdx, cumulativeRotation)).toBe(true);
      });
    });
  });
});

