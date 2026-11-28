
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
  }
}

export const db = new MyTrainingDatabase();
