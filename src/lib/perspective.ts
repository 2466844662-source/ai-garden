import type { PerspectiveCalibration, PlanPoint } from '@/types';
import type { PlantingMaskAnalysis } from '@/lib/placement-engine';

function solveLinearSystem(matrix: number[][], values: number[]) {
  const size = values.length;
  const augmented = matrix.map((row, index) => [...row, values[index]]);

  for (let column = 0; column < size; column += 1) {
    let pivot = column;
    for (let row = column + 1; row < size; row += 1) {
      if (Math.abs(augmented[row][column]) > Math.abs(augmented[pivot][column])) pivot = row;
    }
    if (Math.abs(augmented[pivot][column]) < 1e-9) return null;
    [augmented[column], augmented[pivot]] = [augmented[pivot], augmented[column]];

    const divisor = augmented[column][column];
    for (let index = column; index <= size; index += 1) augmented[column][index] /= divisor;

    for (let row = 0; row < size; row += 1) {
      if (row === column) continue;
      const factor = augmented[row][column];
      for (let index = column; index <= size; index += 1) {
        augmented[row][index] -= factor * augmented[column][index];
      }
    }
  }

  return augmented.map((row) => row[size]);
}

export function perspectiveMatrix(calibration?: PerspectiveCalibration | null) {
  if (!calibration || calibration.points.length !== 4) return null;
  const destination: PlanPoint[] = [
    { x: 8, y: 16 },
    { x: 92, y: 16 },
    { x: 92, y: 86 },
    { x: 8, y: 86 },
  ];
  const matrix: number[][] = [];
  const values: number[] = [];

  calibration.points.forEach((source, index) => {
    const target = destination[index];
    matrix.push([source.x, source.y, 1, 0, 0, 0, -target.x * source.x, -target.x * source.y]);
    values.push(target.x);
    matrix.push([0, 0, 0, source.x, source.y, 1, -target.y * source.x, -target.y * source.y]);
    values.push(target.y);
  });

  return solveLinearSystem(matrix, values);
}

export function rectifyPoint(point: PlanPoint, matrix: number[] | null) {
  if (!matrix) return point;
  const denominator = matrix[6] * point.x + matrix[7] * point.y + 1;
  if (Math.abs(denominator) < 1e-7) return point;
  return {
    x: (matrix[0] * point.x + matrix[1] * point.y + matrix[2]) / denominator,
    y: (matrix[3] * point.x + matrix[4] * point.y + matrix[5]) / denominator,
  };
}

export function invertPerspectiveMatrix(matrix: number[] | null) {
  if (!matrix) return null;
  const [a, b, c, d, e, f, g, h] = matrix;
  const full = [
    [a, b, c],
    [d, e, f],
    [g, h, 1],
  ];
  const determinant =
    full[0][0] * (full[1][1] * full[2][2] - full[1][2] * full[2][1]) -
    full[0][1] * (full[1][0] * full[2][2] - full[1][2] * full[2][0]) +
    full[0][2] * (full[1][0] * full[2][1] - full[1][1] * full[2][0]);
  if (Math.abs(determinant) < 1e-9) return null;
  const inv = [
    [
      (full[1][1] * full[2][2] - full[1][2] * full[2][1]) / determinant,
      (full[0][2] * full[2][1] - full[0][1] * full[2][2]) / determinant,
      (full[0][1] * full[1][2] - full[0][2] * full[1][1]) / determinant,
    ],
    [
      (full[1][2] * full[2][0] - full[1][0] * full[2][2]) / determinant,
      (full[0][0] * full[2][2] - full[0][2] * full[2][0]) / determinant,
      (full[0][2] * full[1][0] - full[0][0] * full[1][2]) / determinant,
    ],
    [
      (full[1][0] * full[2][1] - full[1][1] * full[2][0]) / determinant,
      (full[0][1] * full[2][0] - full[0][0] * full[2][1]) / determinant,
      (full[0][0] * full[1][1] - full[0][1] * full[1][0]) / determinant,
    ],
  ];
  const scale = inv[2][2];
  if (Math.abs(scale) < 1e-9) return null;
  return [
    inv[0][0] / scale,
    inv[0][1] / scale,
    inv[0][2] / scale,
    inv[1][0] / scale,
    inv[1][1] / scale,
    inv[1][2] / scale,
    inv[2][0] / scale,
    inv[2][1] / scale,
  ];
}

export function unrectifyPoint(point: PlanPoint, matrix: number[] | null) {
  return rectifyPoint(point, invertPerspectiveMatrix(matrix));
}

export function rectifyMask(mask: PlantingMaskAnalysis | null, matrix: number[] | null) {
  if (!mask || !matrix) return mask;
  const samples = mask.samples
    .map((sample) => rectifyPoint(sample, matrix))
    .filter((sample) => Number.isFinite(sample.x) && Number.isFinite(sample.y) && sample.x >= 0 && sample.x <= 100 && sample.y >= 0 && sample.y <= 100);
  if (samples.length < 8) return mask;
  return {
    ...mask,
    samples,
    bounds: {
      minX: Math.min(...samples.map((sample) => sample.x)),
      maxX: Math.max(...samples.map((sample) => sample.x)),
      minY: Math.min(...samples.map((sample) => sample.y)),
      maxY: Math.max(...samples.map((sample) => sample.y)),
    },
  };
}
