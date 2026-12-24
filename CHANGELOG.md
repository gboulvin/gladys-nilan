# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-11

### Added

- First version of the Nilan integration, created from the Gladys JavaScript template.
- Local Modbus TCP client (no extra dependency) and a Nilan device: on/off, ventilation speed, target temperature and four temperature sensors.
- Scene triggers `speed_changed` and `unit_unreachable`, scene actions `set_ventilation_speed` and `set_power`, and the `nilan_status` dashboard widget.
- "Test the connection" action, descriptions and texts in English, French, German and Spanish, documentation in the four languages, new cover image.

### Fixed

- The `host` configuration field now uses the `string` type, the one the store accepts (it was `text`).

### Removed

- The template's demo devices, weather provider, example scene entries and widget.

[Unreleased]: https://github.com/gboulvin/gladys-nilan/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-nilan/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-nilan/releases/tag/v1.1.0
