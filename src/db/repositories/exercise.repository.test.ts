
import {
  describe,
  it,
  expect,
  beforeEach,
  afterAll,
} from 'vitest';

import { db } from '../database';
import { exerciseRepository } from './exercise.repository';

import {
  ActivityType,
  LoadType,
  WeightMode,
} from '../../entities/exercise/types';

import { createId } from '../../shared/lib/entity';

describe('ExerciseRepository', () => {
  let userId: string;
  let anotherUserId: string;

  const baseInput = {
    name: 'Румынская тяга',
    activityType: ActivityType.STRENGTH,
    loadType: LoadType.EXTERNAL_WEIGHT,
  };

  beforeEach(async () => {
    await db.exercises.clear();

    userId = createId();
    anotherUserId = createId();
  });

  afterAll(() => {
    db.close();
  });

  // TC-001
  it('should create and persist an exercise', async () => {
    const exercise = await exerciseRepository.create(
      userId,
      baseInput,
    );

    expect(exercise.id).toBeTruthy();
    expect(exercise.name).toBe(baseInput.name);
    expect(exercise.ownerId).toBe(userId);
    expect(exercise.createdBy).toBe(userId);
    expect(exercise.updatedBy).toBe(userId);
    expect(exercise.createdAt).toBeTruthy();

    const stored = await db.exercises.get(exercise.id);

    expect(stored).toEqual(exercise);
  });

  // TC-002
  it('should apply default values', async () => {
    const exercise = await exerciseRepository.create(
      userId,
      baseInput,
    );

    expect(exercise).toMatchObject({
      defaultRestSec: 60,
      isUnilateral: false,
      isArchived: false,
      progressionEnabled: false,
      weightIncrementKg: null,
      weightMode: null,
      description: '',
      technique: '',
      commonMistakes: '',
      personalNotes: '',
    });
  });

  // TC-003
  it('should reject an empty exercise name', async () => {
    await expect(
      exerciseRepository.create(userId, {
        ...baseInput,
        name: '   ',
      }),
    ).rejects.toThrow('Название упражнения обязательно');

    expect(await db.exercises.count()).toBe(0);
  });

  // TC-004
  it('should return an exercise by ID', async () => {
    const created = await exerciseRepository.create(
      userId,
      baseInput,
    );

    const found = await exerciseRepository.getById(
      userId,
      created.id,
    );

    expect(found).toEqual(created);
  });

  // TC-005
  it('should return all user exercises', async () => {
    await exerciseRepository.create(userId, baseInput);

    await exerciseRepository.create(userId, {
      ...baseInput,
      name: 'Болгарские выпады',
    });

    const exercises =
      await exerciseRepository.getAll(userId);

    expect(exercises).toHaveLength(2);
  });

  // TC-006
  it('should update an exercise', async () => {
    const created = await exerciseRepository.create(
      userId,
      baseInput,
    );

    const updated = await exerciseRepository.update(
      userId,
      created.id,
      {
        name: 'Румынская тяга в Смите',
        defaultRestSec: 90,
        weightMode: WeightMode.PER_SIDE,
        weightIncrementKg: 2.5,
        progressionEnabled: true,
      },
    );

    expect(updated).toMatchObject({
      id: created.id,
      ownerId: userId,
      createdAt: created.createdAt,
      name: 'Румынская тяга в Смите',
      defaultRestSec: 90,
      weightMode: WeightMode.PER_SIDE,
      weightIncrementKg: 2.5,
      progressionEnabled: true,
    });

    const stored = await db.exercises.get(created.id);

    expect(stored).toEqual(updated);
  });

  // TC-007
  it('should archive an exercise', async () => {
    const exercise = await exerciseRepository.create(
      userId,
      baseInput,
    );

    await exerciseRepository.archive(
      userId,
      exercise.id,
    );

    const stored = await exerciseRepository.getById(
      userId,
      exercise.id,
    );

    expect(stored?.isArchived).toBe(true);
    expect(await db.exercises.count()).toBe(1);
  });

  // TC-008
  it('should exclude archived exercises by default', async () => {
    const exercise = await exerciseRepository.create(
      userId,
      baseInput,
    );

    await exerciseRepository.archive(
      userId,
      exercise.id,
    );

    const active =
      await exerciseRepository.getAll(userId);

    const all = await exerciseRepository.getAll(
      userId,
      { includeArchived: true },
    );

    expect(active).toHaveLength(0);
    expect(all).toHaveLength(1);
    expect(all[0]?.isArchived).toBe(true);
  });

  // TC-009
  it('should restore an archived exercise', async () => {
    const exercise = await exerciseRepository.create(
      userId,
      baseInput,
    );

    await exerciseRepository.archive(
      userId,
      exercise.id,
    );

    await exerciseRepository.restore(
      userId,
      exercise.id,
    );

    const restored = await exerciseRepository.getById(
      userId,
      exercise.id,
    );

    expect(restored?.isArchived).toBe(false);

    expect(
      await exerciseRepository.getAll(userId),
    ).toHaveLength(1);
  });

  // TC-010
  it('should isolate exercises between users', async () => {
    const exercise = await exerciseRepository.create(
      userId,
      baseInput,
    );

    expect(
      await exerciseRepository.getAll(anotherUserId),
    ).toHaveLength(0);

    expect(
      await exerciseRepository.getById(
        anotherUserId,
        exercise.id,
      ),
    ).toBeUndefined();

    await expect(
      exerciseRepository.update(
        anotherUserId,
        exercise.id,
        { name: 'Чужое упражнение' },
      ),
    ).rejects.toThrow('Упражнение не найдено');

    await expect(
      exerciseRepository.archive(
        anotherUserId,
        exercise.id,
      ),
    ).rejects.toThrow('Упражнение не найдено');

    await expect(
      exerciseRepository.restore(
        anotherUserId,
        exercise.id,
      ),
    ).rejects.toThrow('Упражнение не найдено');

    expect(
      await db.exercises.get(exercise.id),
    ).toEqual(exercise);
  });

  // TC-011
  it('should reject updating a nonexistent exercise', async () => {
    await expect(
      exerciseRepository.update(
        userId,
        createId(),
        { name: 'Новое название' },
      ),
    ).rejects.toThrow('Упражнение не найдено');
  });

  // TC-012
  it('should sort exercises alphabetically', async () => {
    for (const name of [
      'Румынская тяга',
      'Болгарские выпады',
      'Жим гантелей',
    ]) {
      await exerciseRepository.create(userId, {
        ...baseInput,
        name,
      });
    }

    const exercises =
      await exerciseRepository.getAll(userId);

    expect(exercises.map((exercise) => exercise.name))
      .toEqual([
        'Болгарские выпады',
        'Жим гантелей',
        'Румынская тяга',
      ]);
  });
});
