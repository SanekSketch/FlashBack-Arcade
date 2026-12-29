#!/usr/bin/env bash
# Downloads extra classic Flash games into games/<Title>/game.swf
set -u
cd "$(dirname "$0")/.."

A="https://raw.githubusercontent.com/AmmarSAA/Flash-Games-Directory/main"
L="https://raw.githubusercontent.com/LuaGunsX/Flash-Game-Collection/main"

LIST=$(cat <<EOF
Bloons TD 2|$A/bloons-tower-defence-2.swf
Bloons TD 3|$A/bloons-tower-defence-3.swf
Bloons TD 4|$A/bloons-tower-defence-4.swf
Crush the Castle 2|$A/crush-the-castle-2.swf
Riddle School 2|$A/riddle-school-2.swf
Riddle School 3|$A/riddle-school-3.swf
Riddle School 4|$A/riddle-school-4.swf
Riddle School 5|$A/riddle-school-5.swf
Duck Life 2|$A/duck-life-2-world-champion.swf
Duck Life 3|$A/duck-life-3--evolution.swf
Duck Life 4|$A/duck-life-4.swf
Shift 2|$A/shift-2.swf
Shift 3|$A/shift-3.swf
Shift 4|$A/shift-4.swf
The Fancy Pants Adventure 2|$A/the-fancy-pants-adventure-2.swf
The Fancy Pants Adventure 3|$A/the-fancy-pants-adventure-3.swf
The Impossible Quiz 2|$A/the-impossible-quiz-2.swf
The Last Stand 2|$A/the-last-stand-2.swf
The World's Hardest Game 2|$A/the-world's-hardest-game-2.swf
This is the Only Level 2|$A/this-is-the-Only-level-2.swf
This is the Only Level 3|$A/this-is-the-Only-level-3.swf
Truck Loader|$A/truck-loader.swf
Truck Loader 2|$A/truck-loader-2.swf
Boxhead - Zombie Wars|$A/boxhead-the-zombie-wars.swf
Bubble Tanks|$A/bubble-tanks.swf
Bubble Tanks 2|$A/bubble-tanks-2.swf
Learn to Fly|$A/learn-to-fly.swf
Learn to Fly 3|$A/learn-to-fly-3.swf
Hobo|$A/hobo.swf
Hobo 2|$A/hobo-2.swf
Sonny|$A/sonny.swf
Raze|$A/raze.swf
Raze 2|$A/raze-2.swf
Storm the House|$A/storm-the-house.swf
Pandemic 2|$A/pandemic-2.swf
Penguin Diner|$A/penguin-diner.swf
Sugar, Sugar|$A/sugar-sugar.swf
Fish Tales|$A/fish-tales-deluxe-edition.swf
Shopping Cart Hero|$A/shopping-cart-hero.swf
Fragger|$A/fragger.swf
Madness Interactive|$A/madness-interactive.swf
Nanaca Crash|$A/nanaca-crash.swf
Elephant Quest|$A/elephant-quest.swf
Super Mario Flash 2|$A/super-mario-flash-2.swf
Super Smash Flash|$A/super-smash-flash.swf
Exit Path|$A/exit-path.swf
Don't Escape|$A/dont-escape.swf
Strike Force Kitty|$A/strikeforce-kitty.swf
Pocket Fighter Nova|$A/pocket-fighter-nova.swf
Age of Defense 8|$A/age-of-defense-8.swf
Steambirds|$A/steambirds.swf
Demolition City 2|$A/demolition-city-2.swf
Gravity Duck|$A/gravity-duck.swf
Age of War 2|$L/Age%20of%20War%202.swf
Moto X3M|$L/Moto%20X3M.swf
Papa's Freezeria|$L/Papa%27s%20Freezeria.swf
Papa's Burgeria|$L/Papa%27s%20Burgeria.swf
Papa's Taco Mia|$L/Papa%27s%20Taco%20Mia.swf
Papa's Wingeria|$L/Papa%27s%20Wingeria.swf
Papa's Scooperia|$L/Papa%27s%20Scooperia.swf
Papa's Donuteria|$L/Papa%27s%20Donuteria.swf
Fireboy and Watergirl - The Light Temple|$L/Fireboy%20and%20Watergirl%20in%20The%20Light%20Temple.swf
Fireboy and Watergirl - The Crystal Temple|$L/Fireboy%20and%20Watergirl%20in%20The%20Crystal%20Temple.swf
Raft Wars|$L/Raft%20Wars.swf
Raft Wars 2|$L/Raft%20Wars%202.swf
Bowman|$L/Bowman.swf
Minecraft Tower Defense|$L/Minecraft%20Tower%20Defense.swf
Minecraft Tower Defense 2|$L/Minecraft%20Tower%20Defense%202.swf
Pokemon Tower Defense|$L/Pokemon%20Tower%20Defense.swf
Pokemon Tower Defense 2|$L/Pokemon%20Tower%20Defense%202.swf
Super Mario Combat|$L/Super%20Mario%20Combat.swf
Super Mario World Flash|$L/Super%20Mario%20World%20Flash.swf
Trollface Quest|$L/Trollface%20Quest%20V1.swf
Scary Maze|$L/Scary%20Maze.swf
Super Meat Boy|$L/Super%20Meat%20Boy.swf
Ultimate Flash Sonic|$L/Ultimate%20Flash%20Sonic.swf
Haunt the House|$L/Haunt%20the%20House.swf
Whack Your PC|$L/Whack%20Your%20PC.swf
Zombocalypse|$L/Zombocalypse.swf
Flappy Bird|$L/Flappy%20Bird.swf
Frogger|$L/Frogger.swf
Pacman|$L/Pacman.swf
Donkey Kong 2|$L/Donkey%20Kong%202.swf
Missile Game 3D|$L/Missile%20Game%203D.swf
Causality|$L/Causality.swf
Swords and Sandals 3|$L/Swords%20and%20Sandals%203.swf
Mario Kart Flash|$L/Mario%20Kart%20Flash.swf
EOF
)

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
