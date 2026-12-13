export const pointsPerExercise: number;
export const pointsPerError: number;

export function scoreExercise(success: boolean, errors: number): number;

export const exerciseCriterion: Readonly<{
  color: 'color';
  pattern: 'pattern';
  nameAndColor: 'name-and-color';
  colorAndPattern: 'color-and-pattern';
  size: 'size';
}>;
