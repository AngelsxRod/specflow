#!/bin/sh
# Instalador de specflow (Linux y macOS). No necesita npm ni permisos de administrador.
#
#   curl -fsSL https://raw.githubusercontent.com/AngelsxRod/specflow/master/install.sh | sh
#   curl -fsSL …/install.sh | sh -s -- --version v0.1.0
#   ./install.sh --local .          # desde un clon, tras `pnpm install && pnpm build`
#
# Variables: SPECFLOW_HOME (por defecto ~/.specflow) y SPECFLOW_BIN_DIR (por defecto ~/.local/bin).
set -eu

REPO="AngelsxRod/specflow"
ASSET="specflow.tar.gz"
SPECFLOW_HOME="${SPECFLOW_HOME:-$HOME/.specflow}"
SPECFLOW_BIN_DIR="${SPECFLOW_BIN_DIR:-$HOME/.local/bin}"
VERSION="latest"
LOCAL=""

say() { printf 'specflow: %s\n' "$1"; }
fail() { printf 'specflow: error: %s\n' "$1" >&2; exit 1; }

while [ $# -gt 0 ]; do
  case "$1" in
    --version) [ $# -ge 2 ] || fail "--version necesita un valor (ej. v0.1.0)"; VERSION="$2"; shift 2 ;;
    --local) [ $# -ge 2 ] || fail "--local necesita la ruta del repositorio"; LOCAL="$2"; shift 2 ;;
    -h|--help) sed -n '2,9p' "$0" 2>/dev/null || true; exit 0 ;;
    *) fail "opción desconocida: $1" ;;
  esac
done

case "$VERSION" in
  latest|v[0-9]*) ;;
  *) fail "versión no válida: $VERSION" ;;
esac

# Node.js 24 o superior.
command -v node >/dev/null 2>&1 || fail "se necesita Node.js 24 o superior (https://nodejs.org)"
NODE_MAJOR=$(node -p 'process.versions.node.split(".")[0]')
[ "$NODE_MAJOR" -ge 24 ] || fail "se necesita Node.js 24 o superior (tienes $(node -v))"

TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT INT TERM

if [ -n "$LOCAL" ]; then
  DIST="$LOCAL/packages/cli/dist"
  [ -f "$DIST/index.mjs" ] || fail "no existe $DIST/index.mjs; ejecuta antes: pnpm install && pnpm build"
  mkdir -p "$TMP/specflow"
  cp "$DIST/index.mjs" "$TMP/specflow/specflow.mjs"
  cp -R "$DIST/assets" "$TMP/specflow/assets"
  say "instalando la compilación local de $LOCAL"
else
  if [ "$VERSION" = "latest" ]; then
    BASE="https://github.com/$REPO/releases/latest/download"
  else
    BASE="https://github.com/$REPO/releases/download/$VERSION"
  fi
  download() {
    if command -v curl >/dev/null 2>&1; then curl -fsSL --proto '=https' --tlsv1.2 -o "$2" "$1"
    elif command -v wget >/dev/null 2>&1; then wget -q --https-only -O "$2" "$1"
    else fail "se necesita curl o wget"; fi
  }
  say "descargando $VERSION desde github.com/$REPO"
  download "$BASE/$ASSET" "$TMP/$ASSET" || fail "no se pudo descargar $BASE/$ASSET"
  download "$BASE/$ASSET.sha256" "$TMP/$ASSET.sha256" || fail "no se pudo descargar el checksum"

  EXPECTED=$(cut -d ' ' -f 1 "$TMP/$ASSET.sha256")
  if command -v sha256sum >/dev/null 2>&1; then ACTUAL=$(sha256sum "$TMP/$ASSET" | cut -d ' ' -f 1)
  elif command -v shasum >/dev/null 2>&1; then ACTUAL=$(shasum -a 256 "$TMP/$ASSET" | cut -d ' ' -f 1)
  else fail "se necesita sha256sum o shasum para verificar la descarga"; fi
  [ -n "$EXPECTED" ] && [ "$EXPECTED" = "$ACTUAL" ] || fail "el checksum no coincide; no se instaló nada"

  tar -xzf "$TMP/$ASSET" -C "$TMP"
  [ -f "$TMP/specflow/specflow.mjs" ] || fail "el paquete descargado no tiene el formato esperado"
fi

# Reemplazo atómico de la instalación anterior.
mkdir -p "$SPECFLOW_HOME" "$SPECFLOW_BIN_DIR"
rm -rf "$SPECFLOW_HOME/lib.new"
mv "$TMP/specflow" "$SPECFLOW_HOME/lib.new"
rm -rf "$SPECFLOW_HOME/lib"
mv "$SPECFLOW_HOME/lib.new" "$SPECFLOW_HOME/lib"

cat > "$SPECFLOW_BIN_DIR/specflow" <<EOF
#!/bin/sh
exec node "$SPECFLOW_HOME/lib/specflow.mjs" "\$@"
EOF
chmod 755 "$SPECFLOW_BIN_DIR/specflow"

say "instalado $(node "$SPECFLOW_HOME/lib/specflow.mjs" --version) en $SPECFLOW_BIN_DIR/specflow"
case ":$PATH:" in
  *":$SPECFLOW_BIN_DIR:"*) ;;
  *) say "añade $SPECFLOW_BIN_DIR a tu PATH, por ejemplo: echo 'export PATH=\"$SPECFLOW_BIN_DIR:\$PATH\"' >> ~/.zshrc" ;;
esac
say "desinstalar: rm -rf \"$SPECFLOW_HOME\" \"$SPECFLOW_BIN_DIR/specflow\""
