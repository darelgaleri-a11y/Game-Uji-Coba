/**
 * Public, deliberately small API exposed to built-in and future plugins.
 * New capabilities must be added through an explicit contract decision.
 */
export interface CorePluginAPI {
  readonly log: (message: string) => void;
}
