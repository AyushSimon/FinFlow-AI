# Project map

The source layout is intentionally retained so Expo Router, imports, database migrations and Android build paths continue to resolve.

| Location | Purpose |
| --- | --- |
| `app/` | Expo Router screens and navigation |
| `components/` | Reusable interface and chart components |
| `features/` | Feature-specific UI |
| `domain/` | Financial calculations, insights and categorization |
| `database/` | SQLite schema, migrations, repositories and backups |
| `services/` | Exports, news, device helpers and optional adapters |
| `store/` | Application state |
| `theme/` | Colors, typography and motion tokens |
| `assets/` | Bundled mobile app images |
| `android/` | Native Android project and Gradle configuration |
| `tests/` | Automated tests |
| `docs/` | Architecture, build, backup and schema guides |
| `docs/visuals/` | GitHub README illustrations and feature icons |
| `release/` | Installable APK and release documentation |

## Documentation

- [Architecture](ARCHITECTURE.md)
- [Build instructions](BUILD-INSTRUCTIONS.md)
- [Database schema](DATABASE-SCHEMA.md)
- [Backup and restore](BACKUP-RESTORE.md)
- [Android installation](../README-INSTALLATION.md)
- [Release notes](../RELEASE-NOTES.md)

## Generated files

Dependencies and build caches are generated locally and should not be uploaded. The release APK is included separately for installation. Native Android source and build configuration are kept in the repository; machine-specific build paths may need adjustment on another computer.
