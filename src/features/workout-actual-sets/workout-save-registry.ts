import type { UUID } from '../../entities/base';

type Flush = () => Promise<void>;

class WorkoutSaveRegistry {
  private exercises = new Map<
    UUID,
    Map<UUID, Flush>
  >();

  register(
    exerciseId: UUID,
    setId: UUID,
    flush: Flush,
  ): () => void {
    let fields = this.exercises.get(exerciseId);

    if (!fields) {
      fields = new Map();
      this.exercises.set(exerciseId, fields);
    }

    const current = fields;

    current.set(setId, flush);

    return () => {
      if (current.get(setId) === flush) {
        current.delete(setId);
      }

      if (
        current.size === 0 &&
        this.exercises.get(exerciseId) === current
      ) {
        this.exercises.delete(exerciseId);
      }
    };
  }

  async flushAll(): Promise<void> {
    const exerciseIds = Array.from(
      this.exercises.keys(),
    );

    for (const exerciseId of exerciseIds) {
      await this.flushExercise(exerciseId);
    }
  }

  async flushExercise(
    exerciseId: UUID,
  ): Promise<void> {
    const callbacks = Array.from(
      this.exercises.get(exerciseId)?.values() ?? [],
    );

    for (const flush of callbacks) {
      await flush();
    }
  }
}

export const workoutSaveRegistry =
  new WorkoutSaveRegistry();
