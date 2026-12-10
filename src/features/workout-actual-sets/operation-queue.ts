export class OperationQueue {
  private tail: Promise<void> = Promise.resolve();

  private pendingCount = 0;

  get isPending(): boolean {
    return this.pendingCount > 0;
  }

  enqueue<T>(
    operation: () => Promise<T>,
  ): Promise<T> {
    this.pendingCount += 1;

    const result = this.tail.then(operation);

    const tracked = result.finally(() => {
      this.pendingCount -= 1;
    });

    this.tail = tracked.then(
      () => undefined,
      () => undefined,
    );

    return tracked;
  }

  async drain(): Promise<void> {
    await this.tail;
  }
}

export class KeyedOperationQueue {
  private queues = new Map<string, OperationQueue>();

  enqueue<T>(
    key: string,
    operation: () => Promise<T>,
  ): Promise<T> {
    let queue = this.queues.get(key);

    if (!queue) {
      queue = new OperationQueue();
      this.queues.set(key, queue);
    }

    const currentQueue = queue;

    return currentQueue
      .enqueue(operation)
      .finally(() => {
        if (
          !currentQueue.isPending &&
          this.queues.get(key) === currentQueue
        ) {
          this.queues.delete(key);
        }
      });
  }

  isPending(key: string): boolean {
    return this.queues.get(key)?.isPending ?? false;
  }

  async drain(key: string): Promise<void> {
    await this.queues.get(key)?.drain();
  }
}


export const actualSetOperationQueue =
  new KeyedOperationQueue();
