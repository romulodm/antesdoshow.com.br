#!/usr/bin/env bash
# Gera public/data/br_mun.topo.json a partir da malha municipal do IBGE (via tbrugz/geodata-br).
# Requer: curl, python3, npx (mapshaper).
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p data/raw/geo
for uf in 11 12 13 14 15 16 17 21 22 23 24 25 26 27 28 29 31 32 33 35 41 42 43 50 51 52 53; do
  curl -sf -o "data/raw/geo/geojs-$uf-mun.json" \
    "https://raw.githubusercontent.com/tbrugz/geodata-br/master/geojson/geojs-$uf-mun.json"
done
python3 - <<'EOF'
import json, glob
fs = []
for f in sorted(glob.glob("data/raw/geo/geojs-*-mun.json")):
    for ft in json.load(open(f, encoding="utf-8"))["features"]:
        ft["properties"] = {"id": int(ft["properties"]["id"])}
        fs.append(ft)
json.dump({"type": "FeatureCollection", "features": fs}, open("data/raw/geo/br_mun.geojson", "w"))
print(len(fs), "municípios na malha")
EOF
npx -y mapshaper@0.6 data/raw/geo/br_mun.geojson -simplify 6% keep-shapes \
  -o format=topojson quantization=20000 public/data/br_mun.topo.json
