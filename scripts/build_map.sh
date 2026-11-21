#!/usr/bin/env bash
# Builds public/data/br_mun.topo.json from the current IBGE municipal mesh
# (IBGE "malhas" API v4, minimum quality, one request per state).
# Requires: curl, python3, npx (mapshaper).
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p data/raw/geo
for uf in 11 12 13 14 15 16 17 21 22 23 24 25 26 27 28 29 31 32 33 35 41 42 43 50 51 52 53; do
  curl -sf -o "data/raw/geo/mun-$uf.json" \
    "https://servicodados.ibge.gov.br/api/v4/malhas/estados/$uf?formato=application/vnd.geo%2Bjson&qualidade=minima&intrarregiao=municipio"
done
python3 - <<'PY'
import glob, json
fs = []
for f in sorted(glob.glob("data/raw/geo/mun-*.json")):
    for ft in json.load(open(f, encoding="utf-8"))["features"]:
        code = ft.get("id") or (ft.get("properties") or {}).get("codarea")
        ft["properties"] = {"id": int(code)}
        fs.append(ft)
json.dump({"type": "FeatureCollection", "features": fs}, open("data/raw/geo/br_mun.geojson", "w"))
print(len(fs), "municípios na malha")
PY
npx -y mapshaper@0.6 data/raw/geo/br_mun.geojson snap -rename-layers br_mun \
  -o format=topojson quantization=50000 public/data/br_mun.topo.json
