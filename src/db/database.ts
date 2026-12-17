import type {
  ExerciseCatalogEntry,
  ExerciseCatalogImport,
} from './seeds/exercise-catalog/catalog.types';

import type {
  Workout,
  WorkoutBlock,
  WorkoutExercise,
  PlannedSet,
  ActualSet,
  ExerciseReplacement,
} from '../entities/workout/model';


import Dexie, { type Table } from 'dexie';

import type { UUID } from '../entities/base';
import type { UserProfile } from '../entities/user/model';

import type {
  Exercise,
  MuscleGroup,
  Equipment,
  ExerciseMuscle,
  ExerciseEquipment,
  ExerciseAlternative,
} from '../entities/exercise/model';

import type {
  ExerciseMedia,
  MediaFile,
} from '../entities/exercise/media';

import type {
  ExerciseSetup,
} from '../entities/exercise/setup';

import type {
  WorkoutTemplate,
  TemplateVersion,
  TemplateBlock,
  TemplateExercise,
  TemplateSet,
} from '../entities/workout-template/model';

export class MyTrainingDatabase extends Dexie {
  userProfiles!: Table<UserProfile, UUID>;
  exercises!: Table<Exercise, UUID>;
  muscleGroups!: Table<MuscleGroup, UUID>;
  equipment!: Table<Equipment, UUID>;
  exerciseMuscles!: Table<ExerciseMuscle, UUID>;
  exerciseEquipment!: Table<ExerciseEquipment, UUID>;
  exerciseAlternatives!: Table<ExerciseAlternative, UUID>;
  exerciseMedia!: Table<ExerciseMedia, UUID>;
  mediaFiles!: Table<MediaFile, UUID>;
  exerciseSetups!: Table<ExerciseSetup, UUID>;

  workoutTemplates!: Table<WorkoutTemplate, UUID>;
  templateVersions!: Table<TemplateVersion, UUID>;
  templateBlocks!: Table<TemplateBlock, UUID>;
  templateExercises!: Table<TemplateExercise, UUID>;
  templateSets!: Table<TemplateSet, UUID>;

  workouts!: Table<Workout, UUID>;
  workoutBlocks!: Table<WorkoutBlock, UUID>;
  workoutExercises!: Table<WorkoutExercise, UUID>;
  plannedSets!: Table<PlannedSet, UUID>;
  actualSets!: Table<ActualSet, UUID>;
  exerciseReplacements!: Table<ExerciseReplacement, UUID>;

  exerciseCatalogEntries!:
    Table<ExerciseCatalogEntry, UUID>;

  exerciseCatalogImports!:
    Table<ExerciseCatalogImport, UUID>;

  constructor() {
    super('MyTrainingDB');

    this.version(1).stores({
      userProfiles: 'id',
      exercises: 'id, ownerId, name, activityType, updatedAt',
      muscleGroups: 'id, ownerId, name, parentId',
      equipment: 'id, ownerId, name',
      exerciseMuscles:
        'id, ownerId, exerciseId, muscleGroupId, &[exerciseId+muscleGroupId]',
      exerciseEquipment:
        'id, ownerId, exerciseId, equipmentId, &[exerciseId+equipmentId]',
      exerciseAlternatives:
        'id, ownerId, exerciseId, alternativeId, &[exerciseId+alternativeId]',
      exerciseMedia:
        'id, ownerId, exerciseId, fileId, thumbnailId, [exerciseId+sortOrder]',
      mediaFiles: 'id, ownerId',
      exerciseSetups:
        'id, ownerId, exerciseId, equipmentId',
    });

    this.version(2).stores({
      workoutTemplates:
        'id, ownerId, currentVersionId, updatedAt',
      templateVersions:
        'id, ownerId, templateId, workoutType, &[templateId+versionNumber]',
      templateBlocks:
        'id, ownerId, templateVersionId, &[templateVersionId+sortOrder]',
      templateExercises:
        'id, ownerId, blockId, exerciseId, setupId, &[blockId+sortOrder]',
      templateSets:
        'id, ownerId, templateExerciseId, &[templateExerciseId+setNumber]',
    });

    this.version(3)
      .stores({
        templateExercises:
          'id, ownerId, blockId, exerciseId, setupId, logicalId, &[blockId+sortOrder]',
      })
      .upgrade(async (transaction) => {
        await transaction
          .table('templateExercises')
          .toCollection()
          .modify((exercise: TemplateExercise) => {
            if (!exercise.logicalId) {
              exercise.logicalId = exercise.id;
            }
          });
      });

    this.version(4).stores({
      workouts:
        'id, ownerId, workoutDate, status, templateVersionId, [ownerId+workoutDate], [ownerId+status]',
      workoutBlocks:
        'id, ownerId, workoutId, templateBlockId, &[workoutId+sortOrder]',
      workoutExercises:
        'id, ownerId, workoutBlockId, exerciseId, templateExerciseId, setupId, [workoutBlockId+sortOrder]',
      plannedSets:
        'id, ownerId, workoutExerciseId, templateSetId, &[workoutExerciseId+setNumber]',
      actualSets:
        'id, ownerId, workoutExerciseId, plannedSetId, status, [workoutExerciseId+setNumber]',
      exerciseReplacements:
        'id, ownerId, workoutId, &originalExerciseId, &replacementExerciseId',
    });

    this.version(5)
      .stores({})
      .upgrade(async (transaction) => {
        const exercises = await transaction
          .table('workoutExercises')
          .toArray();

        const blocksWithExercises = new Set(
          exercises.map(
            exercise => exercise.workoutBlockId,
          ),
        );

        await transaction
          .table('workoutBlocks')
          .toCollection()
          .modify((block: WorkoutBlock) => {
            const isStandaloneStretching =
              block.blockType === 'STRETCHING' &&
              !blocksWithExercises.has(block.id);

            block.status = isStandaloneStretching
              ? 'PENDING'
              : null;

            block.completedAt = null;
          });
      });
    this.version(6).stores({
      exerciseCatalogEntries:
        'id, ownerId, exerciseId, &[ownerId+catalogId+exerciseKey]',

      exerciseCatalogImports:
        'id, ownerId, &[ownerId+catalogId+batchId]',
    });
  }
}

export const db = new MyTrainingDatabase();
