
export interface CoreEventMap {
  "runtime:started": {
    readonly at: number;
  };

  "runtime:stopped": {
    readonly at: number;
  };

  "runtime:disposed": {
    readonly at: number;
  };
}
