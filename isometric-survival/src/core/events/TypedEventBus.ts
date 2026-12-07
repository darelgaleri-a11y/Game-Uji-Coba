
export type Unsubscribe = () => void;

type EventListener<Payload> = (payload: Payload) => void;

export class TypedEventBus<Events extends object> {
  private readonly listeners = new Map<
    keyof Events,
    Set<EventListener<never>>
  >();

  on<K extends keyof Events>(
    eventName: K,
    listener: EventListener<Events[K]>,
  ): Unsubscribe {
    let eventListeners = this.listeners.get(eventName);

    if (!eventListeners) {
      eventListeners = new Set<EventListener<never>>();
      this.listeners.set(eventName, eventListeners);
    }

    const storedListener = listener as EventListener<never>;
    eventListeners.add(storedListener);

    return () => {
      const currentListeners = this.listeners.get(eventName);

      currentListeners?.delete(storedListener);

      if (currentListeners?.size === 0) {
        this.listeners.delete(eventName);
      }
    };
  }

  emit<K extends keyof Events>(
    eventName: K,
    payload: Events[K],
  ): void {
    const eventListeners = this.listeners.get(eventName);

    if (!eventListeners) {
      return;
    }

    for (const listener of [...eventListeners]) {
      (listener as EventListener<Events[K]>)(payload);
    }
  }

  listenerCount<K extends keyof Events>(
    eventName: K,
  ): number {
    return this.listeners.get(eventName)?.size ?? 0;
  }

  clear(): void {
    this.listeners.clear();
  }
}
