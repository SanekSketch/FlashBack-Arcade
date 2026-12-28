#!/usr/bin/env bash
# Downloads the classic Flash games listed below into games/<Title>/game.swf
set -u
cd "$(dirname "$0")/.."

A="https://raw.githubusercontent.com/AmmarSAA/Flash-Games-Directory/main"
L="https://raw.githubusercontent.com/LuaGunsX/Flash-Game-Collection/main"

LIST=$(cat <<EOF
Age of War|$A/age-of-war.swf
Alien Hominid|$A/alien-hominid.swf
Bloons TD|$A/bloons-tower-defence.swf
Bloxorz|$A/bloxorz.swf
Canabalt|$A/canabalt.swf
Crush the Castle|$A/crush-the-castle.swf
Desktop Tower Defense|$A/desktop-tower-defense.swf
Dino Run|https://archive.org/download/dinorun-1/dinorun%20%281%29.swf
Duck Life|$A/duck-life-1.swf
Earn to Die|$A/earn-to-die.swf
Epic Battle Fantasy|$A/epic-battle-fantasy.swf
Fireboy and Watergirl|$L/Fireboy%20and%20Watergirl%20in%20The%20Forest%20Temple.swf
GemCraft|$A/gemcraft.swf
Happy Wheels|$L/Happy%20Wheels.swf
Interactive Buddy|$A/interactive-buddy.swf
Kingdom Rush|$A/kingdom-rush.swf
Line Rider|$A/line-rider.swf
Motherload|$A/motherload.swf
N|$A/n.swf
Papa's Pizzeria|$A/papas-pizzeria.swf
Portal - The Flash Game|$A/portal-flash.swf
QWOP|$A/qwop.swf
Riddle School|$A/riddle-school.swf
Run 3|https://archive.org/download/adobeflash-run3/Run%203.swf
Shift|$A/shift.swf
Stick RPG|$A/stick-rpg.swf
Strike Force Heroes|$A/strike-force-heroes.swf
Super Mario 63|$A/super-mario-63.swf
Swords and Sandals 2|$L/Swords%20and%20Sandals%202.swf
The Fancy Pants Adventure|$A/the-fancy-pants-adventure-1.swf
The Impossible Quiz|$A/the-impossible-quiz.swf
The Last Stand|$A/the-last-stand.swf
The World's Hardest Game|$A/the-world's-hardest-game.swf
This is the Only Level|$A/this-is-the-Only-level.swf
Warfare 1917|https://archive.org/download/flash-games-neowarez-collection/Warfare%201917%20-%20Other%20Sites%20Version.swf
Zombotron|$A/zombotron.swf
EOF
)

export -f 2>/dev/null || true

dl() {
  local title="$1" url="$2"
  local dir="games/$title"
  local out="$dir/game.swf"
  mkdir -p "$dir"
  if [ -s "$out" ]; then
    local magic
    magic=$(head -c 3 "$out")
    if [ "$magic" = "FWS" ] || [ "$magic" = "CWS" ] || [ "$magic" = "ZWS" ]; then
      echo "SKIP $title"
      return 0
    fi
  fi
  curl -sSL -m 600 --retry 2 -o "$out" "$url"
  local magic
  magic=$(head -c 3 "$out" 2>/dev/null)
  if [ "$magic" = "FWS" ] || [ "$magic" = "CWS" ] || [ "$magic" = "ZWS" ]; then
    echo "OK   $title ($(wc -c < "$out") bytes)"
  else
    echo "FAIL $title (got: $magic)"
    rm -f "$out"
  fi
}
export -f dl

printf '%s\n' "$LIST" | while IFS='|' read -r title url; do
  [ -n "$title" ] || continue
  printf '%s\0%s\0' "$title" "$url"
done | xargs -0 -n 2 -P 6 bash -c 'dl "$0" "$1"'
