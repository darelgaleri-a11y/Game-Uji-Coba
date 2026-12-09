
import type {
  GamePlugin,
  PluginState,
} from "./PluginContracts";

import {
  PluginPermissionError,
} from "./PluginPermissionPolicy";

import type {
  PluginPermissionPolicy,
} from "./PluginPermissionPolicy";

import {
  isValidSemanticVersion,
} from "../../shared/utilities/SemanticVersion";


interface PluginRecord<API> {
  readonly plugin: GamePlugin<API>;
  state: PluginState;
}

const DENY_ALL_PERMISSIONS: PluginPermissionPolicy = {
  hasPermission: () => false,
};

export class PluginManager<API> {
  private readonly plugins = new Map<string, PluginRecord<API>>();
  private readonly activeOrder: string[] = [];

  private readonly api: API;
  private readonly supportedApiVersion: string;
  private readonly permissions: PluginPermissionPolicy;

  private disposed = false;
  private disposalPromise: Promise<void> | undefined;

  constructor(
    api: API,
    supportedApiVersion: string,
    permissions: PluginPermissionPolicy = DENY_ALL_PERMISSIONS,
  ) {
    if (!isValidSemanticVersion(supportedApiVersion)) {
      throw new Error("Plugin API version tidak valid.");
    }

    this.api = api;
    this.supportedApiVersion = supportedApiVersion;
    this.permissions = permissions;
  }

  register(plugin: GamePlugin<API>): void {
    this.assertAvailable();
    this.validateManifest(plugin);

    const id = plugin.manifest.id;

    if (this.plugins.has(id)) {
      throw new Error(`Plugin "${id}" sudah terdaftar.`);
    }

    try {
      plugin.register(this.api);
    } catch (registrationError) {
      try {
        plugin.dispose();
      } catch (cleanupError) {
        throw new AggregateError(
          [registrationError, cleanupError],
          `Plugin "${id}" gagal registrasi dan cleanup.`,
        );
      }

      throw registrationError;
    }

    this.plugins.set(id, {
      plugin,
      state: "registered",
    });
  }

  async activate(id: string): Promise<void> {
    this.assertAvailable();

    const activatedDuringCall: string[] = [];
    const visiting = new Set<string>();

    try {
      await this.activateRecursive(
        id,
        visiting,
        activatedDuringCall,
      );
    } catch (activationError) {
      const errors: unknown[] = [activationError];

      for (const activatedId of [...activatedDuringCall].reverse()) {
        try {
          await this.deactivateSingle(activatedId);
        } catch (rollbackError) {
          errors.push(rollbackError);
        }
      }

      if (errors.length > 1) {
        throw new AggregateError(
          errors,
          `Plugin "${id}" gagal diaktifkan dan rollback tidak sepenuhnya berhasil.`,
        );
      }

      throw activationError;
    }
  }

  private async activateRecursive(
    id: string,
    visiting: Set<string>,
    activatedDuringCall: string[],
  ): Promise<void> {
    const record = this.requirePlugin(id);

    if (record.state === "active") {
      return;
    }

    if (
      record.state !== "registered" &&
      record.state !== "failed"
    ) {
      throw new Error(
        `Plugin "${id}" tidak dapat diaktifkan dari state "${record.state}".`,
      );
    }

    if (visiting.has(id)) {
      throw new Error(
        `Plugin dependency cycle terdeteksi pada "${id}".`,
      );
    }

    visiting.add(id);

    try {
      for (const dependencyId of record.plugin.manifest.dependencies) {
        if (!this.plugins.has(dependencyId)) {
          throw new Error(
            `Plugin "${id}" membutuhkan dependency "${dependencyId}" yang belum terdaftar.`,
          );
        }

        await this.activateRecursive(
          dependencyId,
          visiting,
          activatedDuringCall,
        );
      }

      this.assertPermissions(record.plugin);

      record.state = "activating";

      try {
        await record.plugin.activate();
        record.state = "active";
        this.activeOrder.push(id);
        activatedDuringCall.push(id);
      } catch (error) {
        record.state = "failed";
        throw error;
      }
    } finally {
      visiting.delete(id);
    }
  }

  async deactivate(id: string): Promise<void> {
    this.assertAvailable();

    const record = this.requirePlugin(id);

    if (record.state === "registered") {
      return;
    }

    if (record.state !== "active") {
      throw new Error(
        `Plugin "${id}" tidak dapat dinonaktifkan dari state "${record.state}".`,
      );
    }

    // Nonaktifkan plugin yang bergantung pada target terlebih dahulu.
    const dependents = [...this.plugins.entries()]
      .filter(([otherId, other]) =>
        otherId !== id &&
        other.state === "active" &&
        other.plugin.manifest.dependencies.includes(id),
      )
      .map(([otherId]) => otherId);

    for (const dependentId of dependents.reverse()) {
      await this.deactivate(dependentId);
    }

    await this.deactivateSingle(id);
  }

  private async deactivateSingle(id: string): Promise<void> {
    const record = this.requirePlugin(id);

    if (record.state !== "active") {
      return;
    }

    record.state = "deactivating";

    try {
      await record.plugin.deactivate();
      record.state = "registered";

      const index = this.activeOrder.lastIndexOf(id);
      if (index !== -1) {
        this.activeOrder.splice(index, 1);
      }
    } catch (error) {
      record.state = "active";
      throw error;
    }
  }

  async unregister(id: string): Promise<void> {
    this.assertAvailable();

    const record = this.requirePlugin(id);

    const dependents = [...this.plugins.entries()]
      .filter(([otherId, other]) =>
        otherId !== id &&
        other.state !== "disposed" &&
        other.plugin.manifest.dependencies.includes(id),
      );

    if (dependents.length > 0) {
      throw new Error(
        `Plugin "${id}" masih dibutuhkan oleh plugin lain: ${
          dependents.map(([otherId]) => otherId).join(", ")
        }.`,
      );
    }

    if (record.state === "active") {
      await this.deactivate(id);
    }

    if (
      record.state === "activating" ||
      record.state === "deactivating"
    ) {
      throw new Error(
        `Plugin "${id}" sedang menjalankan lifecycle.`,
      );
    }

    try {
      record.plugin.dispose();
      record.state = "disposed";
      this.plugins.delete(id);
    } catch (error) {
      record.state = "failed";
      throw error;
    }
  }

  getState(id: string): PluginState | undefined {
    return this.plugins.get(id)?.state;
  }

  getManifest(id: string) {
    return this.plugins.get(id)?.plugin.manifest;
  }

  getRegisteredPluginIds(): readonly string[] {
    return [...this.plugins.keys()];
  }

  get registeredCount(): number {
    return this.plugins.size;
  }

  dispose(): Promise<void> {
    if (this.disposalPromise) {
      return this.disposalPromise;
    }

    this.disposed = true;
    this.disposalPromise = this.disposePlugins();

    return this.disposalPromise;
  }

  private async disposePlugins(): Promise<void> {
    const orderedIds = [...this.activeOrder].reverse();
    const seen = new Set(orderedIds);

    for (const id of [...this.plugins.keys()].reverse()) {
      if (!seen.has(id)) {
        orderedIds.push(id);
      }
    }

    const errors: unknown[] = [];

    for (const id of orderedIds) {
      const record = this.plugins.get(id);
      if (!record) continue;

      if (record.state === "active") {
        try {
          await record.plugin.deactivate();
          record.state = "registered";
        } catch (error) {
          errors.push(error);
          record.state = "failed";
        }
      }

      try {
        record.plugin.dispose();
        record.state = "disposed";
      } catch (error) {
        errors.push(error);
        record.state = "failed";
      }
    }

    this.plugins.clear();
    this.activeOrder.length = 0;

    if (errors.length > 0) {
      throw new AggregateError(
        errors,
        "Satu atau lebih plugin gagal dibersihkan.",
      );
    }
  }

  private validateManifest(plugin: GamePlugin<API>): void {
    const manifest = plugin.manifest;

    if (
      !/^[a-z0-9][a-z0-9._-]{0,127}$/.test(manifest.id) ||
      !isValidSemanticVersion(manifest.version) ||
      !isValidSemanticVersion(manifest.apiVersion)
    ) {
      throw new Error(
        "Plugin manifest memiliki ID atau versi yang tidak valid.",
      );
    }

    if (manifest.apiVersion !== this.supportedApiVersion) {
      throw new Error(
        `Plugin "${manifest.id}" membutuhkan API ${manifest.apiVersion}, ` +
        `sedangkan runtime menyediakan ${this.supportedApiVersion}.`,
      );
    }

    if (
      !Array.isArray(manifest.dependencies) ||
      !Array.isArray(manifest.capabilities)
    ) {
      throw new Error(
        `Plugin "${manifest.id}" memiliki manifest yang tidak valid.`,
      );
    }

    if (
      manifest.dependencies.some((value) =>
        typeof value !== "string" ||
        !/^[a-z0-9][a-z0-9._-]{0,127}$/.test(value),
      ) ||
      manifest.capabilities.some((value) =>
        typeof value !== "string" ||
        !/^[a-z][a-z0-9._:-]{0,127}$/.test(value),
      )
    ) {
      throw new Error(
        `Plugin "${manifest.id}" memiliki dependency atau capability tidak valid.`,
      );
    }

    if (
      new Set(manifest.dependencies).size !== manifest.dependencies.length ||
      new Set(manifest.capabilities).size !== manifest.capabilities.length
    ) {
      throw new Error(
        `Plugin "${manifest.id}" memiliki dependency atau capability duplikat.`,
      );
    }

    if (manifest.dependencies.includes(manifest.id)) {
      throw new Error(
        `Plugin "${manifest.id}" tidak boleh bergantung pada dirinya sendiri.`,
      );
    }
  }

  private assertPermissions(plugin: GamePlugin<API>): void {
    for (const capability of plugin.manifest.capabilities) {
      if (!this.permissions.hasPermission(
        plugin.manifest.id,
        capability,
      )) {
        throw new PluginPermissionError(
          plugin.manifest.id,
          capability,
        );
      }
    }
  }

  private requirePlugin(id: string): PluginRecord<API> {
    const record = this.plugins.get(id);

    if (!record) {
      throw new Error(`Plugin "${id}" tidak ditemukan.`);
    }

    return record;
  }

  private assertAvailable(): void {
    if (this.disposed) {
      throw new Error("PluginManager sudah di-dispose.");
    }
  }
}
