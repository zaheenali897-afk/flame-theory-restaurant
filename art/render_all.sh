#!/bin/sh
# Renders every production image. OUT=<dir> sh render_all.sh   (skips finished files)
cd "$(dirname "$0")"; export T=4
{ for d in theory-burger double-burn blue-flame-burger ember-mushroom beef-kofta fire-chicken halloumi-tomato blistered-tomato-flatbread burnt-onion-flatbread fire-corn skin-on-fries charred-tomatoes burnt-cheesecake torched-meringue smoked-lemonade blue-flame-soda burnt-berry-shrub; do echo ".86 dishes.py $d $d"; done
echo "1 scenes.py table scene-table"; echo "1 scenes.py embers scene-embers"; echo "1 scenes.py layers scene-layers"; echo "1 scenes.py heat scene-heat"
for d in theory-burger double-burn blue-flame-burger ember-mushroom beef-kofta fire-chicken halloumi-tomato blistered-tomato-flatbread burnt-onion-flatbread fire-corn skin-on-fries charred-tomatoes burnt-cheesecake torched-meringue smoked-lemonade blue-flame-soda burnt-berry-shrub; do echo ".72 dishes.py $d:b $d-b"; done; } |
xargs -P ${P:-1} -L1 sh -c '[ -f "$OUT/$3.png" ] || Q=$0 python3 "$1" "$2" >> "$OUT/log" 2>&1 || echo "FAIL $2" >> "$OUT/fail"'
