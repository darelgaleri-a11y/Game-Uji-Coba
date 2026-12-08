
# Changelog

All notable project changes are recorded here.

## [Unreleased]

### Added - M3 Isometric World

- Isometric coordinate conversion.
- Chunk coordinate utilities.
- Deterministic chunk generator.
- Chunk manager.
- Isometric Phaser tilemap renderer.
- Procedural terrain atlas.
- Camera pan controls.
- Camera zoom controls.
- Foot-point depth sorting.
- Chunk loading and unloading.
- World unit tests.

### Architecture

- World domain separated from Phaser rendering.
- Chunk generation independent of rendering.
- Phaser tilemap handled by platform adapter.
- Camera controls handled by WorldScene.
- Chunk resources cleaned during scene shutdown.

### Notes

- Terrain graphics are procedural placeholders.
- Player movement belongs to M4.
- Collision belongs to M4.
- Final art assets are not included.
- Local validation is pending.
