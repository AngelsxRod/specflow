# Distribuir specflow sin npm — Plan

> Referencia: [spec](./spec.md).

## Enfoque

- **Paquete autocontenido.** Las dependencias de `packages/cli` pasan a `devDependencies`, así tsdown las empaqueta en `dist/index.mjs` (≈1,3 MB). Junto a `dist/assets` basta con Node.js para ejecutarlo.
- **Release.** Al empujar un tag `v*`, `release.yml` compila, arma `specflow/` (`specflow.mjs`, `assets/`, `LICENSE`, `README.md`) y adjunta `specflow.tar.gz` y su `.sha256` a la release. Los nombres son fijos para usar `releases/latest/download/…`.
- **Instalador.** `install.sh` en POSIX sh: valida Node 24+, descarga con `curl` o `wget`, verifica con `sha256sum` o `shasum -a 256`, instala en `$SPECFLOW_HOME` (`~/.specflow`) y crea el lanzador `$SPECFLOW_BIN_DIR/specflow` (`~/.local/bin`). `--version vX.Y.Z` fija versión; `--local <repo>` usa una compilación local.
- **MCP.** `MCP_SERVER` pasa a `{ command: "specflow", args: ["mcp"] }`.

## Archivos

| Archivo | Cambio |
| --- | --- |
| `packages/cli/package.json` | Dependencias a `devDependencies` |
| `packages/cli/src/init.ts` | Crea la raíz si no existe |
| `packages/adapters/src/types.ts`, `content.ts` | Comando `specflow` |
| `install.sh` | Instalador |
| `.github/workflows/release.yml` | Release con tarball y checksum |
| `plugins/**` | Regenerados |
| Documentación y README | Instalación sin npm |

## Pruebas

- CA-1: ejecutar `dist` copiado a una carpeta aislada (CLI y `initialize` del MCP).
- CA-3/CA-4: `install.sh --local` en un `HOME` temporal y un checksum alterado que debe fallar.
- CA-5: snapshot y búsqueda de `npx specflow` en plugins y docs.
- CA-6: prueba de `init` sobre una carpeta inexistente.

## Riesgos

- Clientes MCP de escritorio sin `~/.local/bin` en su PATH: documentar la ruta absoluta.
