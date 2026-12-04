#!/usr/bin/env bash
# sdd-flow-kit installer for macOS and Linux. Needs only bash and the tools every system has
# (find, awk, sed, a sha256 tool); no Node, no Python.
#
#   ./install.sh                         # interactive: the whole kit or only skills; where, which agents, which skills
#   ./install.sh --template --project <dir> --agent <integration> [--module-skills backend,frontend,mobile] [--project-modules ci,commit-message,pre-commit,pre-push,github-issues,github-pr,adr,boundaries] [--install-node | --skip-node] [--dry-run] [--force]
#   ./install.sh --agent cursor,gemini [--module-skills mobile | --skills <custom,...>] [--project <dir> | --user] [--dry-run] [--force] [--check]
#
# Agents: claude (.claude/skills), kiro (.kiro/skills), codex and agents (.agents/skills), cursor (.cursor/skills),
#         copilot (.github/skills), gemini (.gemini/skills); both = claude + kiro; all = every agent.
# User folders (--user): ~/.claude, $KIRO_HOME or ~/.kiro, ~/.agents, ~/.cursor, ~/.copilot, ~/.gemini (all under skills/).
# --template installs the Spec Kit core for one or more agents without overwriting existing files unless --force.
# Each skill is installed as a unit, with a manifest of hashes (.sdd-flow-kit-manifest.json, same format as install.ps1).
# A skill you edited, or installed without a manifest, is a conflict and is kept unless --force.
# Exit codes: 0 ok / conforming, 1 conflict, drift or failure, 2 invalid usage.

set -u
KIT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SOURCE="$KIT/template/common/skills"
REGISTRY="$KIT/template/integrations/registry.json"
MODULE_CATALOG="$KIT/template/optional/catalog.md"
ARCHITECTURE_SKILL_CATALOG="$KIT/template/module-skills.md"
MANIFEST=".sdd-flow-kit-manifest.json"
ALL_AGENTS="claude kiro codex cursor copilot gemini"
BASELINE_SKILLS="clean-code code-analyze flow-walkthrough"

JSON=0
json_escape() { printf '%s' "$1" | sed 's/\\/\\\\/g; s/"/\\"/g; s/	/\\t/g'; }
emit_json() { # status code operations-json conflicts-json rollback-json next-steps-json
  printf '{"status":"%s","resultClass":%s,"operations":%s,"conflicts":%s,"rollback":%s,"nextSteps":%s}\n' "$1" "$2" "${3:-[]}" "${4:-[]}" "${5:-null}" "${6:-[]}"
}
die() { if [ "$JSON" -eq 1 ]; then emit_json error "${2:-2}" '[]' '[]' null "[\"$(json_escape "$1")\"]"; else printf '%s\n' "$*" >&2; fi; exit "${2:-2}"; }

# ---------------------------------------------------------------- helpers
sha256_of() {
  local input="$1"
  # Git may check text files out with CRLF. Hash their canonical LF form so an
  # otherwise intact installation does not look locally edited across systems.
  if [ ! -s "$1" ] || LC_ALL=C grep -Iq . "$1"; then
    sed 's/\r$//' "$1" > "$TMP/hash-input" 2>/dev/null || return 1
    input="$TMP/hash-input"
  fi
  if command -v sha256sum >/dev/null 2>&1; then sha256sum "$input" | awk '{print $1}'
  elif command -v shasum >/dev/null 2>&1; then shasum -a 256 "$input" | awk '{print $1}'
  elif command -v openssl >/dev/null 2>&1; then openssl dgst -sha256 "$input" | awk '{print $NF}'
  else die "No sha256 tool found (sha256sum, shasum or openssl)." 1; fi
}

# "relative-path<TAB>hash" for every file under $1, sorted
hashes_of() {
  [ -d "$1" ] || return 0
  (cd "$1" && find . -type f | sed 's|^\./||' | LC_ALL=C sort) | while IFS= read -r rel; do
    printf '%s\t%s\n' "$rel" "$(sha256_of "$1/$rel")"
  done
}

agent_dir_project() {
  case "$1" in
    claude) echo ".claude/skills";; kiro) echo ".kiro/skills";; codex|agents) echo ".agents/skills";;
    cursor) echo ".cursor/skills";; copilot) echo ".github/skills";; gemini) echo ".gemini/skills";;
    *) return 1;;
  esac
}
agent_dir_user() {
  case "$1" in
    claude) echo "$HOME/.claude/skills";; kiro) echo "${KIRO_HOME:-$HOME/.kiro}/skills";;
    codex|agents) echo "$HOME/.agents/skills";; cursor) echo "$HOME/.cursor/skills";;
    copilot) echo "$HOME/.copilot/skills";; gemini) echo "$HOME/.gemini/skills";;
    *) return 1;;
  esac
}

expand_agents() { # comma list -> space list, validated and deduplicated
  local out="" a
  for a in $(printf '%s' "$1" | tr ',' ' '); do
    a="$(printf '%s' "$a" | tr 'A-Z' 'a-z')"
    case "$a" in
      both) a="claude kiro";;
      all) a="$ALL_AGENTS";;
      claude|kiro|codex|cursor|copilot|gemini|agents) ;;
      *) die "Unknown agent \"$a\". Use: claude, kiro, codex, cursor, copilot, gemini, agents, both, all (comma separated).";;
    esac
    for b in $a; do case " $out " in *" $b "*) ;; *) out="$out $b";; esac; done
  done
  echo "$out"
}

# Redraw in place without clearing the screen first: erase each line's tail, then everything below.
draw_frame() {
  local body="${frame//$'\n'/$'\033[K\n'}"
  [ -t 2 ] && printf '\033[?25l' >&2
  printf '\033[H%s\033[K\033[J' "$body" >&2
}
show_cursor() { [ -t 2 ] && printf '\033[?25h' >&2; return 0; }
trap show_cursor EXIT
read_selection_key() {
  if ! IFS= read -rsn1 key <&"$INPUT_FD"; then die 'Input ended before selection was confirmed.' 1; fi
  if [ "$key" = $'\033' ]; then
    rest=''
    if IFS= read -rsn2 -t 1 rest <&"$INPUT_FD"; then key="$key$rest"; fi
  fi
}

# ---------------------------------------------------------------- interactive checkbox
# usage: select_multi "title" "item1 item2 ..." "preselected items"   -> prints chosen items (space separated) on fd 3
# keys: up/down or k/j move, space toggles, a toggles all, enter confirms, q quits
select_multi() { # title, items, preselected -> selected IDs on stdout
  local title="$1" items=($2) pre=" $3 " cursor=0 i key any chosen
  local n=${#items[@]}
  local confirm=$n selected=()
  for ((i=0;i<n;i++)); do case "$pre" in *" ${items[$i]} "*) selected[$i]=1;; *) selected[$i]=0;; esac; done
  while true; do
    frame="$( {
    printf '%s\n' "$title" >&2
    printf 'Up/Down or J/K: move  |  Enter/Space: select or deselect  |  A: toggle all  |  Q/Escape: cancel\n' >&2
    printf 'Move to "Continue and confirm" and press Enter when ready.\n\n' >&2
    for ((i=0;i<n;i++)); do
      local pointer=' ' mark='[ ]'; [ "$i" -eq "$cursor" ] && pointer='>'; [ "${selected[$i]}" -eq 1 ] && mark='[x]'
      printf '%s %s %s\n' "$pointer" "$mark" "${items[$i]//_/ }" >&2
    done
    printf '\n' >&2; if [ "$cursor" -eq "$confirm" ]; then printf '> [ Continue and confirm ]\n' >&2; else printf '  [ Continue and confirm ]\n' >&2; fi
    } 2>&1 )"; draw_frame
    read_selection_key
    case "$key" in
      $'\033[A'|k|K) cursor=$(((cursor+n)%(n+1)));;
      $'\033[B'|j|J) cursor=$(((cursor+1)%(n+1)));;
      ' ') [ "$cursor" -lt "$n" ] && { if [ "${selected[$cursor]}" -eq 1 ]; then selected[$cursor]=0; else selected[$cursor]=1; fi; };;
      a|A) any=0; for ((i=0;i<n;i++)); do [ "${selected[$i]}" -eq 0 ] && any=1; done; for ((i=0;i<n;i++)); do selected[$i]=$any; done;;
      $'\033') die 'Cancelled.' 1;; q|Q) die 'Cancelled.' 1;;
      '')
        if [ "$cursor" -eq "$confirm" ]; then chosen=''; for ((i=0;i<n;i++)); do [ "${selected[$i]}" -eq 1 ] && chosen="$chosen ${items[$i]}"; done; echo "${chosen# }"; return; fi
        if [ "${selected[$cursor]}" -eq 1 ]; then selected[$cursor]=0; else selected[$cursor]=1; fi;;
    esac
  done
}

select_one() { # title, choices -> selected index
  local title="$1" items=($2) cursor=0 i key
  local n=${#items[@]}
  while true; do
    frame="$( {
    printf '%s\n' "$title" >&2
    printf 'Up/Down or J/K: move  |  Enter: confirm  |  Q/Escape: cancel\n\n' >&2
    for ((i=0;i<n;i++)); do
      local pointer=' ' mark='[ ]'; [ "$i" -eq "$cursor" ] && { pointer='>'; mark='[x]'; }
      printf '%s %s %s\n' "$pointer" "$mark" "${items[$i]//_/ }" >&2
    done
    } 2>&1 )"; draw_frame
    read_selection_key
    case "$key" in
      $'\033[A'|k|K) cursor=$(((cursor+n-1)%n));;
      $'\033[B'|j|J) cursor=$(((cursor+1)%n));;
      $'\033') die 'Cancelled.' 1;; q|Q) die 'Cancelled.' 1;;
      '') echo "${items[$cursor]}"; return;;
    esac
  done
}
module_document() {
  awk -v target="$1" '
    $0 == "## " target { printing=1; next }
    printing && /^## / { exit }
    printing { print }
  ' "$MODULE_CATALOG"
}

wrap_module_text() { # prefix, text
  local prefix="$1" text="$2" width="${SDD_TERMINAL_WIDTH:-${COLUMNS:-}}" available
  if [ -z "$width" ] && command -v tput >/dev/null 2>&1; then width="$(tput cols 2>/dev/null || true)"; fi
  [ -n "$width" ] || width=96
  available=$((width-${#prefix}-1))
  [ "$available" -lt 12 ] && available=12
  if command -v fold >/dev/null 2>&1; then
    printf '%s\n' "$text" | fold -s -w "$available" | while IFS= read -r line; do printf '%s%s\n' "$prefix" "$line" >&2; done
  else printf '%s%s\n' "$prefix" "$text" >&2; fi
}

render_module_details() {
  local name="$1" line trimmed
  printf 'Module: %s\n' "$name" >&2
  module_document "$name" | while IFS= read -r line; do
    trimmed="$(printf '%s' "$line" | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')"
    if [ -z "$trimmed" ]; then printf '\n' >&2
    else case "$trimmed" in
      '### '*) printf '%s:\n' "${trimmed#'### '}" >&2;;
      '- '*) wrap_module_text '  - ' "${trimmed#'- '}";;
      *) wrap_module_text '  ' "$trimmed";;
    esac; fi
  done
}

print_module_brief() {
  local name="$1" purpose requirements
  purpose="$(module_document "$name" | awk '/^### Purpose/{p=1;next} /^### /{if(p)exit} p&&NF{printf "%s%s",(out?" ":""),$0;out=1}')"
  requirements="$(module_document "$name" | awk '/^### Requirements/{p=1;next} /^### /{if(p)exit} p&&NF{gsub(/^- /,"");printf "%s%s",(out?"; ":""),$0;out=1}')"
  printf '  %s\n' "$name" >&2
  wrap_module_text '    ' "$purpose"
  wrap_module_text '    ' "Needs: $requirements"
}

select_project_modules() { # preselected IDs -> selected IDs on stdout
  local pre=" $1 " items=(ci commit-message pre-commit pre-push github-issues github-pr adr boundaries)
  local n=${#items[@]} cursor=0 i key rest any chosen
  local confirm=$n
  local selected=()
  for ((i=0;i<n;i++)); do case "$pre" in *" ${items[$i]} "*) selected[$i]=1;; *) selected[$i]=0;; esac; done

  while true; do
    frame="$( {
    printf 'Optional project modules\n' >&2
    printf 'Up/Down or J/K: move  |  Enter/Space: select or deselect\n' >&2
    printf 'Move to "Continue and confirm" and press Enter when ready.  A: toggle all  |  Q: cancel\n\n' >&2
    for ((i=0;i<n;i++)); do
      local pointer=' ' mark='[ ]'
      [ "$i" -eq "$cursor" ] && pointer='>'
      [ "${selected[$i]}" -eq 1 ] && mark='[x]'
      printf '%s %s %s\n' "$pointer" "$mark" "${items[$i]}" >&2
    done
    printf '\n' >&2
    if [ "$cursor" -eq "$confirm" ]; then printf '> [ Continue and confirm ]\n' >&2; else printf '  [ Continue and confirm ]\n' >&2; fi
    printf '\n------------------------------------------------------------------------\n' >&2
    if [ "$cursor" -eq "$confirm" ]; then
      chosen=''; for ((i=0;i<n;i++)); do [ "${selected[$i]}" -eq 1 ] && chosen="$chosen ${items[$i]}"; done
      printf 'Review selection\n' >&2
      if [ -n "$chosen" ]; then wrap_module_text '  ' "${chosen# }"; else wrap_module_text '  ' 'No optional modules. Only the core and selected agent integration will be installed.'; fi
      printf '\n' >&2; wrap_module_text '  ' 'Press Enter to continue, or move back to change the selection.'
    else render_module_details "${items[$cursor]}"; fi

    } 2>&1 )"; draw_frame
    read_selection_key
    case "$key" in
      $'\033[A'|k|K) cursor=$(((cursor+n)%(n+1)));;
      $'\033[B'|j|J) cursor=$(((cursor+1)%(n+1)));;
      ' ') [ "$cursor" -lt "$n" ] && { if [ "${selected[$cursor]}" -eq 1 ]; then selected[$cursor]=0; else selected[$cursor]=1; fi; };;
      a|A) any=0; for ((i=0;i<n;i++)); do [ "${selected[$i]}" -eq 0 ] && any=1; done; for ((i=0;i<n;i++)); do selected[$i]=$any; done;;
      $'\033') die 'Cancelled.' 1;;
      q|Q) die 'Cancelled.' 1;;
      '')
        if [ "$cursor" -eq "$confirm" ]; then
          chosen=''; for ((i=0;i<n;i++)); do [ "${selected[$i]}" -eq 1 ] && chosen="$chosen ${items[$i]}"; done
          echo "${chosen# }"; return
        fi
        if [ "${selected[$cursor]}" -eq 1 ]; then selected[$cursor]=0; else selected[$cursor]=1; fi;;
    esac
  done
}

architecture_skill_document() {
  awk -v target="$1" '
    $0 == "## " target { printing=1; next }
    printing && /^## / { exit }
    printing { print }
  ' "$ARCHITECTURE_SKILL_CATALOG"
}

render_architecture_skill_details() {
  local name="$1" line trimmed
  printf 'Architecture skill: %s\n' "$name" >&2
  architecture_skill_document "$name" | while IFS= read -r line; do
    trimmed="$(printf '%s' "$line" | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')"
    if [ -z "$trimmed" ]; then printf '\n' >&2
    else case "$trimmed" in
      '### '*) printf '%s:\n' "${trimmed#'### '}" >&2;;
      '- '*) wrap_module_text '  - ' "${trimmed#'- '}";;
      *) wrap_module_text '  ' "$trimmed";;
    esac; fi
  done
}

print_architecture_skill_brief() {
  local name="$1" purpose requirements installed
  purpose="$(architecture_skill_document "$name" | awk '/^### Purpose/{p=1;next} /^### /{if(p)exit} p&&NF{printf "%s%s",(out?" ":""),$0;out=1}')"
  requirements="$(architecture_skill_document "$name" | awk '/^### Requirements/{p=1;next} /^### /{if(p)exit} p&&NF{gsub(/^- /,"");printf "%s%s",(out?"; ":""),$0;out=1}')"
  case "$name" in backend) installed=backend-modules;; frontend) installed=frontend-modules;; mobile) installed=mobile-modules;; esac
  printf '  %s -> %s\n' "$name" "$installed" >&2
  wrap_module_text '    ' "$purpose"
  wrap_module_text '    ' "Needs: $requirements"
}

select_architecture_skills() { # preselected IDs -> selected IDs on stdout
  local pre=" $1 " items=(backend frontend mobile) n=${#items[@]} cursor=0 i key rest any chosen
  local confirm=$n selected=()
  for ((i=0;i<n;i++)); do case "$pre" in *" ${items[$i]} "*) selected[$i]=1;; *) selected[$i]=0;; esac; done
  while true; do
    frame="$( {
    printf 'Architecture module skills\n' >&2
    printf 'clean-code is always installed and is not part of this selection.\n' >&2
    printf 'Up/Down or J/K: move  |  Enter/Space: select or deselect\n' >&2
    printf 'Move to "Continue and confirm" and press Enter when ready.  A: toggle all  |  Q: cancel\n\n' >&2
    for ((i=0;i<n;i++)); do
      local pointer=' ' mark='[ ]'; [ "$i" -eq "$cursor" ] && pointer='>'; [ "${selected[$i]}" -eq 1 ] && mark='[x]'
      printf '%s %s %s\n' "$pointer" "$mark" "${items[$i]}" >&2
    done
    printf '\n' >&2; if [ "$cursor" -eq "$confirm" ]; then printf '> [ Continue and confirm ]\n' >&2; else printf '  [ Continue and confirm ]\n' >&2; fi
    printf '\n------------------------------------------------------------------------\n' >&2
    if [ "$cursor" -eq "$confirm" ]; then
      chosen=''; for ((i=0;i<n;i++)); do [ "${selected[$i]}" -eq 1 ] && chosen="$chosen ${items[$i]}"; done
      printf 'Review selection\n' >&2
      if [ -n "$chosen" ]; then wrap_module_text '  ' "${chosen# }"; else wrap_module_text '  ' 'No architecture module skill. clean-code and the Spec Kit workflow skills remain installed.'; fi
      printf '\n' >&2; wrap_module_text '  ' 'Press Enter to continue, or move back to change the selection.'
    else render_architecture_skill_details "${items[$cursor]}"; fi
    } 2>&1 )"; draw_frame
    read_selection_key
    case "$key" in
      $'\033[A'|k|K) cursor=$(((cursor+n)%(n+1)));;
      $'\033[B'|j|J) cursor=$(((cursor+1)%(n+1)));;
      ' ') [ "$cursor" -lt "$n" ] && { if [ "${selected[$cursor]}" -eq 1 ]; then selected[$cursor]=0; else selected[$cursor]=1; fi; };;
      a|A) any=0; for ((i=0;i<n;i++)); do [ "${selected[$i]}" -eq 0 ] && any=1; done; for ((i=0;i<n;i++)); do selected[$i]=$any; done;;
      $'\033') die 'Cancelled.' 1;;
      q|Q) die 'Cancelled.' 1;;
      '')
        if [ "$cursor" -eq "$confirm" ]; then chosen=''; for ((i=0;i<n;i++)); do [ "${selected[$i]}" -eq 1 ] && chosen="$chosen ${items[$i]}"; done; echo "${chosen# }"; return; fi
        if [ "${selected[$cursor]}" -eq 1 ]; then selected[$cursor]=0; else selected[$cursor]=1; fi;;
    esac
  done
}

node_major_version() {
  command -v node >/dev/null 2>&1 || { echo 0; return; }
  node --version 2>/dev/null | sed 's/^v//' | cut -d. -f1
}

install_latest_node_lts() {
  local major
  major="$(node_major_version)"
  if [ "${major:-0}" -ge 22 ] 2>/dev/null; then
    [ "$JSON" -eq 0 ] && echo "Node.js $(node --version) already satisfies the required version."
    return
  fi
  if [ "$DRY" -eq 1 ]; then
    [ "$JSON" -eq 0 ] && echo 'Would install the latest Node.js LTS with the available trusted package manager.'
    return
  fi

  if command -v volta >/dev/null 2>&1; then
    volta install node@lts || die 'Volta could not install Node.js.' 5
  elif command -v fnm >/dev/null 2>&1; then
    fnm install --lts || die 'fnm could not install Node.js.' 5
    eval "$(fnm env)" || die 'fnm installed Node.js but could not activate it.' 5
    fnm use --lts || die 'fnm installed Node.js but could not activate it.' 5
  elif command -v nvm >/dev/null 2>&1; then
    nvm install --lts || die 'nvm could not install Node.js.' 5
    nvm use --lts || die 'nvm installed Node.js but could not activate it.' 5
  elif command -v brew >/dev/null 2>&1; then
    if brew list node >/dev/null 2>&1; then brew upgrade node || die 'Homebrew could not update Node.js.' 5
    else brew install node || die 'Homebrew could not install Node.js.' 5; fi
  elif command -v snap >/dev/null 2>&1; then
    if snap list node >/dev/null 2>&1; then
      if [ "$(id -u)" -eq 0 ]; then snap refresh node --channel=lts
      elif command -v sudo >/dev/null 2>&1; then sudo snap refresh node --channel=lts
      else die 'snap is available, but updating Node.js requires root privileges.' 5; fi
    elif [ "$(id -u)" -eq 0 ]; then snap install node --classic --channel=lts
    elif command -v sudo >/dev/null 2>&1; then sudo snap install node --classic --channel=lts
    else die 'snap is available, but installing Node.js requires root privileges.' 5; fi
  else
    die 'Cannot install Node.js automatically without Volta, fnm, nvm, Homebrew, or snap. Install the latest LTS from https://nodejs.org/.' 2
  fi

  hash -r
  major="$(node_major_version)"
  [ "${major:-0}" -ge 22 ] 2>/dev/null || die 'Node.js was installed but is not visible as version 22 or newer. Restart the terminal and verify with node --version.' 5
  [ "$JSON" -eq 0 ] && echo "Installed Node.js $(node --version)."
}

confirm_node_for_full_install() { # 1 allows an interactive prompt; 0 only honors flags
  local may_prompt="$1" major choice
  [ "$INSTALL_NODE" -eq 1 ] && [ "$SKIP_NODE" -eq 1 ] && die 'Use either --install-node or --skip-node, not both.'
  major="$(node_major_version)"
  { [ "${major:-0}" -ge 22 ] 2>/dev/null || [ "$SKIP_NODE" -eq 1 ]; } && return
  if [ "$INSTALL_NODE" -eq 1 ]; then install_latest_node_lts; return; fi
  [ "$may_prompt" -eq 1 ] || return
  choice="$(select_one 'Node.js 22+ runs walkthrough, diagram, table, and quality scripts. Install the latest Node.js LTS now?' 'yes no,_continue_without_Node.js')" || exit $?
  if [ "$choice" = yes ]; then install_latest_node_lts
  else echo 'Continuing without Node.js. The native installer and Markdown skills still work.' >&2; fi
}

resolve_architecture_skills() { # 1 allows interactive prompt; 0 preserves automation defaults
  local may_prompt="$1" raw name canonical out=""
  if [ "$may_prompt" -eq 1 ] && [ "$MODULE_SKILLS_SET" -eq 0 ]; then
    MODULE_SKILLS="$(select_architecture_skills 'backend frontend mobile')" || exit $?
  elif [ "$may_prompt" -eq 0 ] && [ "$MODULE_SKILLS_SET" -eq 0 ]; then
    MODULE_SKILLS='backend frontend mobile'
  fi
  raw="$(printf '%s' "$MODULE_SKILLS" | tr ',' ' ')"
  case " $raw " in *' none '*)
    [ "$(printf '%s' "$raw" | awk '{print NF}')" -eq 1 ] || die 'Architecture skill "none" cannot be combined with another skill.'
    MODULE_SKILLS=''; [ "$JSON" -eq 0 ] && echo 'Selected architecture skills: none (clean-code remains installed).' >&2; return;;
  esac
  for name in $raw; do
    case "$name" in
      backend|backend-modules) canonical=backend;;
      frontend|frontend-modules) canonical=frontend;;
      mobile|mobile-modules) canonical=mobile;;
      *) die "Unknown architecture skill \"$name\". Use: backend, frontend, mobile, none.";;
    esac
    case " $out " in *" $canonical "*) ;; *) out="$out $canonical";; esac
  done
  MODULE_SKILLS="${out# }"
  if [ "$JSON" -eq 0 ]; then
    if [ -z "$MODULE_SKILLS" ]; then echo 'Selected architecture skills: none (clean-code remains installed).' >&2
    else echo 'Selected architecture skills:' >&2; for name in $MODULE_SKILLS; do print_architecture_skill_brief "$name"; done; fi
  fi
}

resolve_project_modules() { # 1 allows an interactive prompt; 0 validates automation
  local may_prompt="$1" raw module expanded out=""
  if [ "$may_prompt" -eq 1 ] && [ "$PROJECT_MODULES_SET" -eq 0 ]; then
    PROJECT_MODULES="$(select_project_modules 'commit-message pre-commit pre-push github-issues github-pr adr boundaries')" || exit $?
  elif [ "$may_prompt" -eq 0 ] && [ "$PROJECT_MODULES_SET" -eq 0 ]; then
    # Preserve the modules installed by automated full-install commands before modular selection existed.
    PROJECT_MODULES='commit-message pre-commit pre-push github-issues github-pr adr boundaries'
  fi

  raw="$(printf '%s' "$PROJECT_MODULES" | tr ',' ' ')"
  case " $raw " in *' none '*)
    [ "$(printf '%s' "$raw" | awk '{print NF}')" -eq 1 ] || die 'Project module "none" cannot be combined with another module.'
    PROJECT_MODULES=""; [ "$JSON" -eq 0 ] && echo 'Selected optional project modules: none (core and selected agent integration only).' >&2; return;;
  esac
  for module in $raw; do
    case "$module" in
      husky) expanded='commit-message pre-commit pre-push';;
      github-templates) expanded='github-issues github-pr';;
      ci|commit-message|pre-commit|pre-push|github-issues|github-pr|adr|boundaries) expanded="$module";;
      *) die "Unknown project module \"$module\". Use: ci, commit-message, pre-commit, pre-push, github-issues, github-pr, adr, boundaries, husky, github-templates, none.";;
    esac
    for module in $expanded; do case " $out " in *" $module "*) ;; *) out="$out $module";; esac; done
  done
  PROJECT_MODULES="${out# }"
  if [ "$JSON" -eq 0 ] && [ -n "$PROJECT_MODULES" ]; then
    echo 'Selected optional modules:' >&2
    for module in $PROJECT_MODULES; do print_module_brief "$module"; done
  fi
}
include_full_install_skill() {
  case "$1" in
    backend-modules) case " $MODULE_SKILLS " in *' backend '*) return 0;; *) return 1;; esac;;
    frontend-modules) case " $MODULE_SKILLS " in *' frontend '*) return 0;; *) return 1;; esac;;
    mobile-modules) case " $MODULE_SKILLS " in *' mobile '*) return 0;; *) return 1;; esac;;
    *) return 0;;
  esac
}

# ---------------------------------------------------------------- manifest
# "skill<TAB>relative-path<TAB>hash" for every skill recorded in manifest $1
manifest_entries() {
  [ -f "$1" ] || return 0
  awk '
    /^[[:space:]]*"files":[[:space:]]*\{/ { skill=last; infiles=1; next }
    match($0, /^[[:space:]]*"[^"]+":[[:space:]]*\{[[:space:]]*$/) { s=$0; sub(/^[[:space:]]*"/, "", s); sub(/".*$/, "", s); last=s; next }
    infiles && /^[[:space:]]*\}/ { infiles=0; next }
    infiles && match($0, /"[^"]+":[[:space:]]*"[0-9a-f]+"/) {
      line=$0; sub(/^[[:space:]]*"/, "", line); rel=line; sub(/".*$/, "", rel)
      h=line; sub(/^[^"]*"[[:space:]]*:[[:space:]]*"/, "", h); sub(/".*$/, "", h)
      if (length(h) == 64) printf "%s\t%s\t%s\n", skill, rel, h }
  ' "$1"
}

write_manifest() { # path agent agents commit dirty entries-file
  local path="$1" agent="$2" agents="$3" commit="$4" dirty="$5" entries="$6"
  mkdir -p "$(dirname "$path")"
  local tmp="$path.tmp"
  {
    printf '{\n  "kit": "sdd-flow-kit",\n  "agent": "%s",\n  "agents": [%s],\n  "sourceCommit": "%s",\n  "sourceDirty": %s,\n  "skills": {\n' \
      "$agent" "$(printf '%s' "$agents" | awk '{for(i=1;i<=NF;i++){printf "%s\"%s\"", (i>1?", ":""), $i}}')" "$commit" "$dirty"
    LC_ALL=C sort -t "$(printf '\t')" -k1,1 -k2,2 "$entries" | awk -F'\t' '
      { if ($1 != cur) { if (cur != "") printf "\n      }\n    },\n"; printf "    \"%s\": {\n      \"files\": {\n", $1; cur=$1; first=1 }
        printf "%s        \"%s\": \"%s\"", (first ? "" : ",\n"), $2, $3; first=0 }
      END { if (cur != "") printf "\n      }\n    }\n" }'
    printf '  }\n}\n'
  } > "$tmp" && mv "$tmp" "$path"
}

# ---------------------------------------------------------------- whole kit (template/) into a project
# Copies the Spec Kit core, selected integration skills, and selected optional project modules as one transaction.
# Existing files are conflicts unless --force is explicit.
registry_record() { grep -E "\"id\":\"$1\"|\"aliases\":\[[^]]*\"$1\"" "$REGISTRY" | head -n1; }
registry_value() { printf '%s' "$1" | sed -n "s/.*\"$2\":\"\([^\"]*\)\".*/\1/p"; }
template_install() {
  local target="$1" agents records='' seen='' a rec id skills instruction invocation src rel to module skill_name conflicts='' count=0
  local primary_id='' primary_skills='' primary_instruction='' primary_invocation='' tab
  [ -n "$AGENT" ] || die 'Full installation requires at least one --agent integration.'
  agents="$(expand_agents "$AGENT")"; agents="${agents# }"; tab="$(printf '\t')"
  for a in $agents; do
    rec="$(registry_record "$a")"; [ -n "$rec" ] || die "Unsupported full integration: $a. Run --list-integrations."
    printf '%s' "$rec" | grep -q '"full":true' || die "Integration $a does not support full installation."
    id="$(registry_value "$rec" id)"
    case " $seen " in *" $id "*) continue;; esac; seen="$seen $id"
    skills="$(registry_value "$rec" projectSkillsDir)"; instruction="$(registry_value "$rec" instructionFile)"; invocation="$(registry_value "$rec" invocation)"
    records="$records$id$tab$skills$tab$instruction$tab$invocation
"
    if [ -z "$primary_id" ]; then primary_id="$id"; primary_skills="$skills"; primary_instruction="$instruction"; primary_invocation="$invocation"; fi
  done
  [ -n "$primary_id" ] || die 'No supported full integration selected.'
  [ -d "$target" ] || die "Project folder not found: $target"; target="$(cd "$target" && pwd)"; [ "$target" != "$KIT" ] || die 'The target is the kit itself.'

  while IFS= read -r rel; do [ -n "$rel" ] || continue; to="$rel"; [ -e "$target/$to" ] && conflicts="$conflicts\n$to"; count=$((count+1)); done <<EOF
$(cd "$KIT/template/common/project" && find . -type f | sed 's|^./||' | LC_ALL=C sort)
EOF
  while IFS="$tab" read -r id skills instruction invocation; do
    [ -n "$id" ] || continue
    while IFS= read -r rel; do [ -n "$rel" ] || continue; skill_name="${rel%%/*}"; include_full_install_skill "$skill_name" || continue; to="$skills/$rel"; [ -e "$target/$to" ] && conflicts="$conflicts\n$to"; count=$((count+1)); done <<EOF
$(cd "$SOURCE" && find . -type f | sed 's|^./||' | LC_ALL=C sort)
EOF
    [ -e "$target/$instruction" ] && conflicts="$conflicts\n$instruction"; count=$((count+1))
  done <<EOF
$records
EOF
  for module in $PROJECT_MODULES; do
    src="$KIT/template/optional/$module"
    if [ "$module" = ci ]; then rel='.github/workflows/ci.yml'; [ -e "$target/$rel" ] && conflicts="$conflicts\n$rel"; count=$((count+1))
    else while IFS= read -r rel; do [ -n "$rel" ] || continue; [ -e "$target/$rel" ] && conflicts="$conflicts\n$rel"; count=$((count+1)); done <<EOF
$(cd "$src" && find . -type f | sed 's|^./||' | LC_ALL=C sort)
EOF
    fi
  done
  for rel in '.specify/integration.json' '.specify/init-options.json'; do [ -e "$target/$rel" ] && conflicts="$conflicts\n$rel"; done
  if [ -n "$conflicts" ] && [ "$FORCE" -eq 0 ]; then printf 'Managed-content conflict; nothing was written:%b\n' "$conflicts" >&2; exit 3; fi
  if [ "$DRY" -eq 1 ]; then
    if [ "$JSON" -eq 1 ]; then emit_json ok 0 '[]' '[]' null "[\"$count files planned for $(json_escape "${seen# }")\"]"; else echo "$count files planned for ${seen# } at $target"; fi
    exit 0
  fi

  local txn stage backup applied overlay existed rollback_ok=true skill_dir integrations_json='[' ids_json='[' settings_json='{' sep=''
  local spec_version state_schema speckit_version feature_numbering spec_script ai_skills here_value
  txn="$(mktemp -d)" || exit 5; stage="$txn/stage"; backup="$txn/backup"; applied="$txn/applied"; mkdir -p "$stage" "$backup"; : > "$applied"
  cp -R "$KIT/template/common/project/." "$stage/" || exit 5
  for module in $PROJECT_MODULES; do
    if [ "$module" = ci ]; then mkdir -p "$stage/.github/workflows" || exit 5; cp "$KIT/template/optional/ci/.github/workflows/ci.yml" "$stage/.github/workflows/ci.yml" || exit 5
    else cp -R "$KIT/template/optional/$module/." "$stage/" || exit 5; fi
  done
  spec_version="$(sed -n 's/^[[:space:]]*"version":[[:space:]]*"\([^"]*\)".*/\1/p' "$KIT/template/common/project/.specify/integration.json" | head -n1)"
  state_schema="$(sed -n 's/^[[:space:]]*"integration_state_schema":[[:space:]]*\([0-9]*\).*/\1/p' "$KIT/template/common/project/.specify/integration.json" | head -n1)"
  speckit_version="$(sed -n 's/^[[:space:]]*"speckit_version":[[:space:]]*"\([^"]*\)".*/\1/p' "$KIT/template/common/project/.specify/init-options.json" | head -n1)"
  feature_numbering="$(sed -n 's/^[[:space:]]*"feature_numbering":[[:space:]]*"\([^"]*\)".*/\1/p' "$KIT/template/common/project/.specify/init-options.json" | head -n1)"
  ai_skills="$(sed -n 's/^[[:space:]]*"ai_skills":[[:space:]]*\(true\|false\).*/\1/p' "$KIT/template/common/project/.specify/init-options.json" | head -n1)"
  here_value="$(sed -n 's/^[[:space:]]*"here":[[:space:]]*\(true\|false\).*/\1/p' "$KIT/template/common/project/.specify/init-options.json" | head -n1)"
  case "$SCRIPT_FAMILY" in powershell) spec_script=ps;; bash) spec_script=sh;; *) spec_script="$SCRIPT_FAMILY";; esac
  while IFS="$tab" read -r id skills instruction invocation; do
    [ -n "$id" ] || continue
    mkdir -p "$stage/$skills" "$stage/$(dirname "$instruction")" || exit 5
    for skill_dir in "$SOURCE"/*; do [ -d "$skill_dir" ] || continue; skill_name="$(basename "$skill_dir")"; include_full_install_skill "$skill_name" || continue; cp -R "$skill_dir" "$stage/$skills/$skill_name" || exit 5; done
    case "$id" in kiro|cursor) overlay=sdd-flow-kit.md;; copilot) overlay=copilot-instructions.md;; *) overlay="$(basename "$instruction")";; esac
    cp "$KIT/template/integrations/$id/$overlay" "$stage/$instruction" || exit 5
    integrations_json="$integrations_json$sep{\"id\":\"$id\",\"skillsDir\":\"$skills\",\"instructionFile\":\"$instruction\",\"invocation\":\"$(json_escape "$invocation")\"}"
    ids_json="$ids_json$sep\"$id\""
    settings_json="$settings_json$sep\"$id\":{\"script\":\"$spec_script\",\"invoke_separator\":\"-\"}"
    sep=','
  done <<EOF
$records
EOF
  integrations_json="$integrations_json]"; ids_json="$ids_json]"; settings_json="$settings_json}"; mkdir -p "$stage/.specify" || exit 5
  printf '{"version":"%s","integration_state_schema":%s,"installed_integrations":%s,"integration_settings":%s,"integration":"%s","default_integration":"%s","sdd_flow_kit":{"scriptFamily":"%s","integrations":%s}}\n' "$spec_version" "$state_schema" "$ids_json" "$settings_json" "$primary_id" "$primary_id" "$SCRIPT_FAMILY" "$integrations_json" > "$stage/.specify/integration.json"
  printf '{"ai":"%s","ai_skills":%s,"feature_numbering":"%s","here":%s,"integration":"%s","integrations":%s,"script":"%s","speckit_version":"%s"}\n' "$primary_id" "$ai_skills" "$feature_numbering" "$here_value" "$primary_id" "$ids_json" "$spec_script" "$speckit_version" > "$stage/.specify/init-options.json"

  while IFS= read -r rel; do
    [ -n "$rel" ] || continue; existed=0
    if [ -f "$target/$rel" ]; then existed=1; mkdir -p "$backup/$(dirname "$rel")"; cp "$target/$rel" "$backup/$rel" || break; fi
    printf '%s\t%s\n' "$existed" "$rel" >> "$applied"
    mkdir -p "$target/$(dirname "$rel")" || break
    cp "$stage/$rel" "$target/$rel" || break
    if [ -n "${SDD_INSTALL_FAIL_ON_PATH_PREFIX:-}" ]; then case "$rel" in "$SDD_INSTALL_FAIL_ON_PATH_PREFIX"*) break;; esac; fi
    if [ -n "${SDD_INSTALL_FAIL_AFTER:-}" ] && [ "$(wc -l < "$applied" | tr -d ' ')" -ge "$SDD_INSTALL_FAIL_AFTER" ]; then break; fi
  done <<EOF
$(cd "$stage" && find . -type f | sed 's|^./||' | LC_ALL=C sort)
EOF
  if [ "$(wc -l < "$applied" | tr -d ' ')" -ne "$(cd "$stage" && find . -type f | wc -l | tr -d ' ')" ] || { [ -n "${SDD_INSTALL_FAIL_AFTER:-}" ] && [ "$(wc -l < "$applied" | tr -d ' ')" -ge "$SDD_INSTALL_FAIL_AFTER" ]; }; then
    awk '{a[NR]=$0} END{for(i=NR;i>0;i--)print a[i]}' "$applied" | while IFS="$tab" read -r existed rel; do if [ "$existed" -eq 1 ]; then cp "$backup/$rel" "$target/$rel" || rollback_ok=false; else rm -f "$target/$rel" || rollback_ok=false; fi; done
    find "$target" -mindepth 1 -depth -type d -empty -delete 2>/dev/null || true; rm -rf "$txn"
    if [ "$JSON" -eq 1 ]; then emit_json error 5 '[]' '[]' "{\"attempted\":true,\"succeeded\":$rollback_ok,\"errors\":[]}" '[]'; else echo 'Application failure; rollback attempted.' >&2; fi
    exit 5
  fi
  rm -rf "$txn"
  if [ "$JSON" -eq 1 ]; then emit_json ok 0 '[]' '[]' '{"attempted":false,"succeeded":true,"errors":[]}' "[\"Installed integrations: $(json_escape "${seen# }")\"]"; else echo "Installed full kit for ${seen# } at $target."; fi
  exit 0
}
# ---------------------------------------------------------------- arguments
PROJECT="" ; AGENT="" ; SKILLS="" ; USER_MODE=0 ; DRY=0 ; FORCE=0 ; CHECK=0 ; TEMPLATE=0 ; ONLY="" ; SCRIPT_FAMILY="bash" ; INSTALL_NODE=0 ; SKIP_NODE=0 ; MODULE_SKILLS="" ; MODULE_SKILLS_SET=0 ; PROJECT_MODULES="" ; PROJECT_MODULES_SET=0
need_value() { [ $# -ge 2 ] && [ -n "$2" ] || die "Missing value for $1."; }
while [ $# -gt 0 ]; do
  case "$1" in
    --project) need_value "$@"; PROJECT="$2"; shift 2;;
    --agent) need_value "$@"; AGENT="$2"; shift 2;;
    --skills) need_value "$@"; SKILLS="$(printf '%s' "$2" | tr ',' ' ')"; shift 2;;
    --user) USER_MODE=1; shift;;
    --dry-run) DRY=1; shift;;
    --force) FORCE=1; shift;;
    --check) CHECK=1; shift;;
    --template) TEMPLATE=1; shift;;
    --module-skills) need_value "$@"; MODULE_SKILLS="$2"; MODULE_SKILLS_SET=1; shift 2;;
    --project-modules) need_value "$@"; PROJECT_MODULES="$2"; PROJECT_MODULES_SET=1; shift 2;;
    --install-node) INSTALL_NODE=1; shift;;
    --skip-node) SKIP_NODE=1; shift;;
    --json) JSON=1; shift;;
    --only) need_value "$@"; ONLY="$(printf '%s' "$2" | tr ',' ' ')"; shift 2;;
    --script-family) need_value "$@"; SCRIPT_FAMILY="$2"; shift 2;;
    --list-integrations) sed -n 's/.*"id":"\([^"]*\)".*"full":\([^,}]*\).*"skills":\([^,}]*\).*/\1: full=\2 skills=\3/p' "$REGISTRY"; exit 0;;
    -h|--help) sed -n '2,16p' "$0" | sed 's/^# \{0,1\}//'; exit 0;;
    *) if [ -z "$PROJECT" ] && [ -d "$1" ]; then PROJECT="$1"; shift; else die "Unknown argument: $1 (see --help)"; fi;;
  esac
done

if [ $TEMPLATE -eq 1 ]; then confirm_node_for_full_install 0; resolve_architecture_skills 0; resolve_project_modules 0; template_install "$PROJECT"; fi
[ -d "$SOURCE" ] || die "Skills not found at $SOURCE. Run this script from a full copy of the kit."

# interactive input device
INPUT_FD=0
INTERACTIVE=0
if [ -t 0 ]; then INTERACTIVE=1; elif [ -r /dev/tty ] && ( : </dev/tty ) 2>/dev/null; then exec 4</dev/tty; INPUT_FD=4; INTERACTIVE=1; elif [ "${SDD_ALLOW_STDIN:-}" = 1 ]; then INTERACTIVE=1; fi
NEED_ASK=0
ONLY_SKILLS_INTERACTIVE=0
{ [ -z "$AGENT" ] || { [ $USER_MODE -eq 0 ] && [ -z "$PROJECT" ]; }; } && NEED_ASK=1
if [ $NEED_ASK -eq 1 ] && [ $INTERACTIVE -eq 0 ]; then
  die "Not a terminal: pass --agent and --project <dir> (or --user). Use --module-skills for the standard selection or --skills for a custom list."
fi

if [ $NEED_ASK -eq 1 ]; then
  printf 'sdd-flow-kit: install into your own repository\n' >&2
  if [ $USER_MODE -eq 0 ] && [ -z "$AGENT$SKILLS" ]; then
    what="$(select_one "What do you want to install?" "only_skills the_whole_kit_(spec-kit,_skills,_hooks,_config)")" || exit $?
    case "$what" in
      only_skills) ONLY_SKILLS_INTERACTIVE=1;;
      the_whole_kit*)
        if [ -z "$PROJECT" ]; then
          where="$(select_one "Into which repository?" "this_folder_($PWD) another_folder")" || exit $?
          case "$where" in this_folder*) PROJECT="$PWD";; *) printf 'Folder of the repository: ' >&2; IFS= read -r PROJECT <&"$INPUT_FD";; esac
        fi
        if [ -z "$AGENT" ]; then
          PICKED="$(select_multi 'Which agents should the full kit configure?' "$ALL_AGENTS" 'claude')" || exit $?
          [ -n "$PICKED" ] || die 'No agent selected.' 1
          AGENT="$(printf '%s' "$PICKED" | tr ' ' ',')"
        fi
        confirm_node_for_full_install 1
        resolve_architecture_skills 1
        resolve_project_modules 1
        template_install "$PROJECT";;
    esac
  fi
  if [ $USER_MODE -eq 0 ] && [ -z "$PROJECT" ]; then
    scope="$(select_one "Where do you want the skills?" "this_folder_($PWD) another_folder my_user_account_(every_project)")" || exit $?
    case "$scope" in
      this_folder*) PROJECT="$PWD";;
      another_folder) printf 'Folder of the repository: ' >&2; IFS= read -r PROJECT <&"$INPUT_FD";;
      my_user*) USER_MODE=1;;
    esac
  fi
  if [ -z "$AGENT" ]; then
    PICKED="$(select_multi "Which agents do you use?" "$ALL_AGENTS agents" "claude")" || exit $?
    AGENT="$(printf '%s' "$PICKED" | tr ' ' ',')"
    [ -n "$AGENT" ] || die "No agent selected." 1
  fi
  if [ -z "$SKILLS" ]; then
    resolve_architecture_skills "$ONLY_SKILLS_INTERACTIVE"
    SKILLS="$BASELINE_SKILLS"
    for s in $MODULE_SKILLS; do case "$s" in backend) SKILLS="$SKILLS backend-modules";; frontend) SKILLS="$SKILLS frontend-modules";; mobile) SKILLS="$SKILLS mobile-modules";; esac; done
  fi
fi

[ -n "$AGENT" ] || AGENT="claude"
if [ -z "$SKILLS" ]; then
  resolve_architecture_skills 0
  SKILLS="$BASELINE_SKILLS"
  for s in $MODULE_SKILLS; do case "$s" in backend) SKILLS="$SKILLS backend-modules";; frontend) SKILLS="$SKILLS frontend-modules";; mobile) SKILLS="$SKILLS mobile-modules";; esac; done
fi
read -r -a SKILL_VALUES <<< "$SKILLS"
# Resolve legacy names to the one canonical package.
for i in "${!SKILL_VALUES[@]}"; do
  [ "${SKILL_VALUES[$i]}" = "modulos-backend" ] && SKILL_VALUES[$i]="backend-modules"
done
SKILLS="${SKILL_VALUES[*]}"
# Module skills and code-analyze use clean-code as their only skill baseline.
case " $SKILLS " in
  *" clean-code "*) ;;
  *) for s in "${SKILL_VALUES[@]}"; do
       case "$s" in backend-modules|frontend-modules|mobile-modules|code-analyze)
         SKILLS="clean-code $SKILLS"; echo "Adding clean-code: $s links to it." >&2; break;;
       esac
     done;;
esac
AGENTS="$(expand_agents "$AGENT")"
AGENTS="${AGENTS# }"
read -r -a AGENT_VALUES <<< "$AGENTS"
read -r -a SKILL_VALUES <<< "$SKILLS"
read -r -a PREFIX_VALUES <<< "$ONLY"
if [ $USER_MODE -eq 0 ]; then
  [ -n "$PROJECT" ] && [ -d "$PROJECT" ] || die "Project folder not found: ${PROJECT:-<none>}"
  PROJECT="$(cd "$PROJECT" && pwd)"
  [ "$PROJECT" != "$KIT" ] || die "The target is the kit itself. Pass your repository."
fi
for s in "${SKILL_VALUES[@]}"; do
  case "$s" in *[!a-z0-9-]*|-*|"") die "Invalid skill name: $s";; esac
  [ -f "$SOURCE/$s/SKILL.md" ] || die "Skill not found in the kit: $s"
  name_line="$(sed -n 's/^name:[[:space:]]*//p' "$SOURCE/$s/SKILL.md" | head -n1 | sed "s/^['\"]//; s/['\"]\$//; s/[[:space:]]*\$//")"
  [ "$name_line" = "$s" ] || die "Invalid skill source: $s has frontmatter name \"$name_line\"."
  grep -q '^description:' "$SOURCE/$s/SKILL.md" || die "Invalid skill source: $s has no description."
done

COMMIT="unknown"; DIRTY=false
if command -v git >/dev/null 2>&1 && git -C "$KIT" rev-parse HEAD >/dev/null 2>&1; then
  COMMIT="$(git -C "$KIT" rev-parse HEAD)"
  [ -n "$(git -C "$KIT" status --porcelain -- template 2>/dev/null)" ] && DIRTY=true
fi

# ---------------------------------------------------------------- plan
ROOT_VALUES=()
ROOT_AGENTS=()
for a in "${AGENT_VALUES[@]}"; do
  if [ $USER_MODE -eq 1 ]; then r="$(agent_dir_user "$a")"; else r="$PROJECT/$(agent_dir_project "$a")"; fi
  found=-1
  for ((i=0; i<${#ROOT_VALUES[@]}; i++)); do [ "${ROOT_VALUES[$i]}" = "$r" ] && { found=$i; break; }; done
  if [ "$found" -ge 0 ]; then ROOT_AGENTS[$found]="${ROOT_AGENTS[$found]} $a"; else ROOT_VALUES+=("$r"); ROOT_AGENTS+=("$a"); fi
done
ROOTS=""
for ((i=0; i<${#ROOT_VALUES[@]}; i++)); do ROOTS="${ROOTS}${ROOT_VALUES[$i]}	${ROOT_AGENTS[$i]}
"; done
ROOTS="$(printf '%b' "$ROOTS")"

TMP="$(mktemp -d)"; trap 'show_cursor; rm -rf "$TMP"' EXIT
CONFLICTS=""
PLAN="$TMP/plan.txt"; : > "$PLAN"   # root<TAB>skill<TAB>action
while IFS="$(printf '\t')" read -r root agents_here; do
  [ -n "$root" ] || continue
  manifest="$root/$MANIFEST"
  manifest_entries "$manifest" > "$TMP/m.txt"
  for s in "${SKILL_VALUES[@]}"; do
    hashes_of "$SOURCE/$s" > "$TMP/src.txt"
    hashes_of "$root/$s" > "$TMP/inst.txt"
    awk -F'\t' -v s="$s" '$1==s {print $2 "\t" $3}' "$TMP/m.txt" | LC_ALL=C sort > "$TMP/rec.txt"
    if [ ! -d "$root/$s" ]; then action=create
    elif cmp -s "$TMP/src.txt" "$TMP/inst.txt"; then action=unchanged
    elif [ -s "$TMP/rec.txt" ] && cmp -s "$TMP/rec.txt" "$TMP/inst.txt"; then action=update
    else action=conflict; fi
    printf '%s\t%s\t%s\n' "$root" "$s" "$action" >> "$PLAN"
  done
done <<EOF
$ROOTS
EOF

if [ $CHECK -eq 1 ]; then
  bad=0
  while IFS="$(printf '\t')" read -r root agents_here; do
    [ -n "$root" ] || continue
    manifest="$root/$MANIFEST"
    [ -f "$manifest" ] || { echo "DRIFT: manifest missing at $manifest" >&2; bad=1; }
    manifest_entries "$manifest" > "$TMP/m.txt"
    for s in "${SKILL_VALUES[@]}"; do
      hashes_of "$SOURCE/$s" > "$TMP/src.txt"; hashes_of "$root/$s" > "$TMP/inst.txt"
      awk -F'\t' -v s="$s" '$1==s {print $2 "\t" $3}' "$TMP/m.txt" | LC_ALL=C sort > "$TMP/rec.txt"
      if [ ! -d "$root/$s" ]; then echo "DRIFT: $root/$s is not installed" >&2; bad=1
      elif ! cmp -s "$TMP/src.txt" "$TMP/inst.txt"; then echo "DRIFT: $root/$s differs from the kit (edited, missing or stale files)" >&2; bad=1
      elif ! cmp -s "$TMP/rec.txt" "$TMP/inst.txt"; then echo "DRIFT: manifest of $root does not match $s" >&2; bad=1; fi
    done
  done <<EOF
$ROOTS
EOF
  if [ $bad -eq 0 ]; then
    if [ "$JSON" -eq 1 ]; then emit_json ok 0 '[]' '[]' null '["Managed content matches the kit."]'; else echo "OK: $SKILLS match the kit ($AGENTS)."; fi
    exit 0
  fi
  [ "$JSON" -eq 1 ] && emit_json drift 4 '[]' '[]' null '["Reinstall managed skills to repair drift."]'
  exit 4
fi

if [ $DRY -eq 1 ]; then
  if [ "$JSON" -eq 1 ]; then
    ops='['; sep=''
    while IFS="$(printf '\t')" read -r root s action; do ops="$ops$sep{\"target\":\"$(json_escape "$root")\",\"skill\":\"$(json_escape "$s")\",\"action\":\"$action\"}"; sep=','; done < "$PLAN"
    emit_json ok 0 "$ops]" '[]' null '["Run without --dry-run to apply the plan."]'
  else while IFS="$(printf '\t')" read -r root s action; do printf '%s: %s -> %s\n' "$root" "$s" "$action"; done < "$PLAN"; fi
  exit 0
fi

if grep -q "	conflict$" "$PLAN" && [ $FORCE -eq 0 ]; then
  if [ "$JSON" -eq 1 ]; then
    conflicts='['; sep=''; while IFS="$(printf '\t')" read -r root s action; do [ "$action" = conflict ] || continue; conflicts="$conflicts$sep\"$(json_escape "$root/$s")\""; sep=','; done < "$PLAN"
    emit_json conflict 3 '[]' "$conflicts]" null '["Review local edits or run again with --force."]'
  else
    echo "Conflict: these skills differ from what the kit installed (edited, or no manifest). Nothing was written. Review them, or run again with --force:" >&2
    awk -F'\t' '$3=="conflict" {print "  " $1 "/" $2}' "$PLAN" >&2
  fi
  exit 3
fi

# ---------------------------------------------------------------- apply (all targets or none)
STAMP="$$-$(date +%s)"
APPLIED=()   # roots already applied, kept in application order for reverse rollback
rollback() {
  local r i
  for ((i=${#APPLIED[@]}-1; i>=0; i--)); do
    r="${APPLIED[$i]}"
    local stage="$r/.sdd-stage-$STAMP" backup="$r/.sdd-backup-$STAMP"
    while IFS="$(printf '\t')" read -r pr ps pa; do
      [ "$pr" = "$r" ] || continue
      case "$pa" in create|update|conflict) rm -rf "$r/$ps"; [ -d "$backup/$ps" ] && mv "$backup/$ps" "$r/$ps";; esac
    done < "$PLAN"
    if [ -f "$backup/.manifest" ]; then mv "$backup/.manifest" "$r/$MANIFEST"; else rm -f "$r/$MANIFEST"; fi
    rm -rf "$stage" "$backup"
    rmdir "$r" 2>/dev/null || true
  done
}
fail() {
  rollback
  if [ "$JSON" -eq 1 ]; then emit_json error 5 '[]' '[]' '{"attempted":true,"succeeded":true,"errors":[]}' '[]'; else echo "Install failed and was rolled back: $*" >&2; fi
  exit 5
}

while IFS="$(printf '\t')" read -r root agents_here; do
  [ -n "$root" ] || continue
  stage="$root/$(printf '.sdd-stage-%s' "$STAMP")"; backup="$root/.sdd-backup-$STAMP"
  mkdir -p "$stage" "$backup" || fail "cannot create $root"
  APPLIED+=("$root")
  [ -f "$root/$MANIFEST" ] && cp "$root/$MANIFEST" "$backup/.manifest"
  : > "$TMP/entries.txt"
  manifest_entries "$root/$MANIFEST" | awk -F'\t' -v skills=" $SKILLS " 'index(skills, " " $1 " ") == 0' >> "$TMP/entries.txt"
  for s in "${SKILL_VALUES[@]}"; do
    action="$(awk -F'\t' -v r="$root" -v s="$s" '$1==r && $2==s {print $3}' "$PLAN")"
    case "$action" in
      create|update|conflict)
        cp -R "$SOURCE/$s" "$stage/$s" || fail "copy of $s"
        hashes_of "$SOURCE/$s" > "$TMP/src.txt"; hashes_of "$stage/$s" > "$TMP/stg.txt"
        cmp -s "$TMP/src.txt" "$TMP/stg.txt" || fail "hash mismatch while staging $s"
        [ -d "$root/$s" ] && mv "$root/$s" "$backup/$s"
        mv "$stage/$s" "$root/$s" || fail "swap of $s"
        ;;
    esac
    [ "${SDD_INSTALL_FAIL_ON:-}" = "$(printf '%s' "$agents_here" | awk '{print $1}')" ] && fail "simulated failure"
    hashes_of "$SOURCE/$s" | awk -F'\t' -v s="$s" '{print s "\t" $1 "\t" $2}' >> "$TMP/entries.txt"
    hashes_of "$root/$s" > "$TMP/inst.txt"; hashes_of "$SOURCE/$s" > "$TMP/src.txt"
    cmp -s "$TMP/src.txt" "$TMP/inst.txt" || fail "post-condition failed for $s"
    [ "$JSON" -eq 0 ] && echo "$(printf '%s' "$agents_here" | awk '{print $1}'): $s $action"
  done
  write_manifest "$root/$MANIFEST" "$(printf '%s' "$agents_here" | awk '{print $1}')" "$agents_here" "$COMMIT" "$DIRTY" "$TMP/entries.txt" || fail "manifest at $root"
done <<EOF
$ROOTS
EOF
while IFS="$(printf '\t')" read -r root agents_here; do [ -n "$root" ] && rm -rf "$root/.sdd-stage-$STAMP" "$root/.sdd-backup-$STAMP"; done <<EOF
$ROOTS
EOF
if [ "$JSON" -eq 1 ]; then emit_json ok 0 '[]' '[]' '{"attempted":false,"succeeded":true,"errors":[]}' '["Start a new agent session to load the skills."]'; else echo "Done. Manifest(s) written with sourceCommit $COMMIT. Start a new session in your agent to load the skills."; fi
