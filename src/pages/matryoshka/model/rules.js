import { pointsPerError, pointsPerExercise } from './constants.js';

export { exerciseCriterion, pointsPerError, pointsPerExercise } from './constants.js';

export function scoreExercise(success, errors) {
  return success ? Math.max(0, pointsPerExercise - errors * pointsPerError) : 0;
}
