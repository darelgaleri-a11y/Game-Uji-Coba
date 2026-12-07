
import type { Unsubscribe } from "../events/TypedEventBus";

export type StateListener<State extends object> = (
  currentState: Readonly<State>,
  previousState: Readonly<State>,
) => void;

export class StateManager<State extends object> {
  private currentState: State;

  private readonly listeners = new Set<StateListener<State>>();

  constructor(initialState: State) {
    this.currentState = initialState;
  }

  getState(): Readonly<State> {
    return this.currentState;
  }

  setState(nextState: State): void {
    if (Object.is(this.currentState, nextState)) {
      return;
    }

    const previousState = this.currentState;

    this.currentState = nextState;

    for (const listener of [...this.listeners]) {
      listener(this.currentState, previousState);
    }
  }

  update(updater: (state: Readonly<State>) => State): void {
    this.setState(updater(this.currentState));
  }

  subscribe(listener: StateListener<State>): Unsubscribe {
    this.listeners.add(listener);

    return () => {
      this.listeners.delete(listener);
    };
  }

  clearListeners(): void {
    this.listeners.clear();
  }

  get subscriberCount(): number {
    return this.listeners.size;
  }
}
