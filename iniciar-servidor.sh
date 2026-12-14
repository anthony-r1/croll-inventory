#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$SCRIPT_DIR/backend"
PORT="${PORT:-8080}"

if ! command -v python3 >/dev/null 2>&1; then
  echo "Error: python3 no está instalado o no se encuentra en PATH." >&2
  exit 1
fi

if command -v ss >/dev/null 2>&1 && ss -tuln | grep -qE ":${PORT}\b"; then
  echo "El puerto ${PORT} ya está en uso. Detén el proceso existente o define otro puerto con PORT=xxxx." >&2
  exit 1
fi

echo "Iniciando Inventarios Croll en http://localhost:${PORT} ..."
echo "API REST disponible en http://localhost:${PORT}/api/v1/health"
echo "Presiona Ctrl+C para detener el servidor."

cd "$BACKEND_DIR"
export PORT
exec python3 -u server.py
