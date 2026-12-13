export const pointsPerExercise = 100;
export const pointsPerError = 10;

export function scoreExercise(success, errors) {
  return success ? Math.max(0, pointsPerExercise - errors * pointsPerError) : 0;
}

export const exerciseCriterion = Object.freeze({
  color: 'color',
  pattern: 'pattern',
  nameAndColor: 'name-and-color',
  colorAndPattern: 'color-and-pattern',
  size: 'size',
});
