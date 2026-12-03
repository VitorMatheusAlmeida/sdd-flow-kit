#!/usr/bin/env bash
# sdd-flow-kit installer for macOS and Linux. Needs only bash and the tools every system has
# (find, awk, sed, a sha256 tool); no Node, no Python.
#
#   ./install.sh                         # interactive: the whole kit or only skills; where, which agents, which skills
#   ./install.sh --template --project <dir> [--only <prefix,...>] [--dry-run] [--force]   # the whole template/ into a project
#   ./install.sh --agent cursor,gemini --skills mobile-modules [--project <dir> | --user] [--dry-run] [--force] [--check]
#
# Agents: claude (.claude/skills), kiro (.kiro/skills), codex and agents (.agents/skills), cursor (.cursor/skills),
#         copilot (.github/skills), gemini (.gemini/skills); both = claude + kiro; all = every agent.
# User folders (--user): ~/.claude, $KIRO_HOME or ~/.kiro, ~/.agents, ~/.cursor, ~/.copilot, ~/.gemini (all under skills/).
# --template copies template/ without overwriting existing files (listed instead) unless --force.
# Each skill is installed as a unit, with a manifest of hashes (.sdd-flow-kit-manifest.json, same format as install.ps1).
# A skill you edited, or installed without a manifest, is a conflict and is kept unless --force.
# Exit codes: 0 ok / conforming, 1 conflict, drift or failure, 2 invalid usage.

set -u
KIT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SOURCE="$KIT/template/.claude/skills"
MANIFEST=".sdd-flow-kit-manifest.json"
ALL_AGENTS="claude kiro codex cursor copilot gemini"
DEFAULT_SKILLS="clean-code modulos-backend frontend-modules mobile-modules code-analyze flow-walkthrough"

die() { printf '%s\n' "$*" >&2; exit "${2:-2}"; }

# ---------------------------------------------------------------- helpers
sha256_of() {
  if command -v sha256sum >/dev/null 2>&1; then sha256sum "$1" | awk '{print $1}'
  elif command -v shasum >/dev/null 2>&1; then shasum -a 256 "$1" | awk '{print $1}'
  elif command -v openssl >/dev/null 2>&1; then openssl dgst -sha256 "$1" | awk '{print $NF}'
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

# ---------------------------------------------------------------- interactive checkbox
# usage: select_multi "title" "item1 item2 ..." "preselected items"   -> prints chosen items (space separated) on fd 3
# keys: up/down or k/j move, space toggles, a toggles all, enter confirms, q quits
select_multi() {
  local title="$1" items=($2) pre=" $3 " n i key rest cur=0 first=1
  n=${#items[@]}
  local sel=()
  for ((i = 0; i < n; i++)); do case "$pre" in *" ${items[$i]} "*) sel[$i]=1;; *) sel[$i]=0;; esac; done
  printf '\n%s\n  (up/down move, space select, a all, enter confirm, q quit)\n' "$title" >&2
  while true; do
    if [ $first -eq 0 ]; then printf '\033[%dA' "$n" >&2; fi
    first=0
    for ((i = 0; i < n; i++)); do
      local mark="[ ]" ptr=" "
      [ "${sel[$i]}" = 1 ] && mark="[x]"
      [ $i -eq $cur ] && ptr=">"
      printf '\033[2K%s %s %s\n' "$ptr" "$mark" "${items[$i]}" >&2
    done
    IFS= read -rsn1 key <&"$INPUT_FD" || key=$'\n'
    if [ "$key" = $'\033' ]; then IFS= read -rsn2 -t 1 rest <&"$INPUT_FD" || rest=""; key="$key$rest"; fi
    case "$key" in
      $'\033[A'|k) cur=$(((cur + n - 1) % n));;
      $'\033[B'|j) cur=$(((cur + 1) % n));;
      " ") if [ "${sel[$cur]}" = 1 ]; then sel[$cur]=0; else sel[$cur]=1; fi;;
      a|A) local any=0; for ((i = 0; i < n; i++)); do [ "${sel[$i]}" = 0 ] && any=1; done
           for ((i = 0; i < n; i++)); do sel[$i]=$any; done;;
      q|Q) die "Cancelled." 1;;
      "") break;;
    esac
  done
  local out=""
  for ((i = 0; i < n; i++)); do [ "${sel[$i]}" = 1 ] && out="$out ${items[$i]}"; done
  echo "${out# }"
}

select_one() { # title, choices (space separated) -> prints the choice
  local title="$1" items=($2) n i key rest cur=0 first=1
  n=${#items[@]}
  printf '\n%s\n  (up/down move, enter confirm, q quit)\n' "$title" >&2
  while true; do
    if [ $first -eq 0 ]; then printf '\033[%dA' "$n" >&2; fi
    first=0
    for ((i = 0; i < n; i++)); do
      local mark="( )"; [ $i -eq $cur ] && mark="(*)"
      printf '\033[2K%s %s\n' "$mark" "${items[$i]//_/ }" >&2
    done
    IFS= read -rsn1 key <&"$INPUT_FD" || key=$'\n'
    if [ "$key" = $'\033' ]; then IFS= read -rsn2 -t 1 rest <&"$INPUT_FD" || rest=""; key="$key$rest"; fi
    case "$key" in
      $'\033[A'|k) cur=$(((cur + n - 1) % n));;
      $'\033[B'|j) cur=$(((cur + 1) % n));;
      q|Q) die "Cancelled." 1;;
      "") break;;
    esac
  done
  echo "${items[$cur]}"
}

# ---------------------------------------------------------------- manifest
# "skill<TAB>relative-path<TAB>hash" for every skill recorded in manifest $1
manifest_entries() {
  [ -f "$1" ] || return 0
  awk '
    /^[[:space:]]*"files":[[:space:]]*\{/ { skill=last; infiles=1; next }
    match($0, /^[[:space:]]*"[^"]+":[[:space:]]*\{[[:space:]]*$/) { s=$0; sub(/^[[:space:]]*"/, "", s); sub(/".*$/, "", s); last=s; next }
    infiles && /^[[:space:]]*\}/ { infiles=0; next }
    infiles && match($0, /"[^"]+":[[:space:]]*"[0-9a-f]{64}"/) {
      line=$0; sub(/^[[:space:]]*"/, "", line); rel=line; sub(/".*$/, "", rel)
      h=line; sub(/^[^"]*"[[:space:]]*:[[:space:]]*"/, "", h); sub(/".*$/, "", h)
      printf "%s\t%s\t%s\n", skill, rel, h }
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
# Copies every file of template/ that does not exist yet in the project; an existing file is kept and listed
# (merge it by hand), unless --force. --only limits the copy to paths starting with the given prefixes.
template_install() {
  local target="$1" src="$KIT/template" copied=0 over=0 kept="" rel p match
  [ -d "$src" ] || die "template/ not found at $src. Run this script from a full copy of the kit."
  [ -n "$target" ] && [ -d "$target" ] || die "Project folder not found: ${target:-<none>}"
  target="$(cd "$target" && pwd)"
  [ "$target" != "$KIT" ] || die "The target is the kit itself. Pass your repository."
  while IFS= read -r rel; do
    [ -n "$rel" ] || continue
    if [ -n "$ONLY" ]; then
      match=0
      for p in $ONLY; do p="${p%/}"; case "$rel" in "$p"|"$p"/*) match=1;; esac; done
      [ $match -eq 1 ] || continue
    fi
    if [ -e "$target/$rel" ]; then
      if [ $FORCE -eq 0 ]; then kept="$kept
  - $rel"; continue; fi
      over=$((over + 1))
    fi
    copied=$((copied + 1))
    if [ $DRY -eq 0 ]; then
      mkdir -p "$target/$(dirname "$rel")" && cp "$src/$rel" "$target/$rel" || die "Copy of $rel failed." 1
    fi
  done <<LIST
$(cd "$src" && find . -type f | sed 's|^\./||' | LC_ALL=C sort)
LIST
  if [ $DRY -eq 1 ]; then printf '%s file(s) to copy' "$copied"; else printf '%s file(s) copied' "$copied"; fi
  [ $over -gt 0 ] && printf ' (%s overwritten)' "$over"
  printf '.\n'
  [ -n "$kept" ] && printf '\nThese files already exist and were kept (merge by hand, or use --force):%s\n' "$kept"
  printf '\nNext steps (README > Configure):\n  1. Fill in %s/sdd.config.json\n  2. Write the project principles with the speckit-constitution skill\n' "$target"
  exit 0
}

# ---------------------------------------------------------------- arguments
PROJECT="" ; AGENT="" ; SKILLS="" ; USER_MODE=0 ; DRY=0 ; FORCE=0 ; CHECK=0 ; TEMPLATE=0 ; ONLY=""
while [ $# -gt 0 ]; do
  case "$1" in
    --project) PROJECT="${2:-}"; shift 2;;
    --agent) AGENT="${2:-}"; shift 2;;
    --skills) SKILLS="$(printf '%s' "${2:-}" | tr ',' ' ')"; shift 2;;
    --user) USER_MODE=1; shift;;
    --dry-run) DRY=1; shift;;
    --force) FORCE=1; shift;;
    --check) CHECK=1; shift;;
    --template) TEMPLATE=1; shift;;
    --only) ONLY="$(printf '%s' "${2:-}" | tr ',' ' ')"; shift 2;;
    -h|--help) sed -n '2,16p' "$0" | sed 's/^# \{0,1\}//'; exit 0;;
    *) if [ -z "$PROJECT" ] && [ -d "$1" ]; then PROJECT="$1"; shift; else die "Unknown argument: $1 (see --help)"; fi;;
  esac
done

[ $TEMPLATE -eq 1 ] && template_install "$PROJECT"
[ -d "$SOURCE" ] || die "Skills not found at $SOURCE. Run this script from a full copy of the kit."
AVAILABLE=""
for d in "$SOURCE"/*/; do [ -f "${d}SKILL.md" ] && AVAILABLE="$AVAILABLE $(basename "$d")"; done
AVAILABLE="${AVAILABLE# }"

# interactive input device
INPUT_FD=0
INTERACTIVE=0
if [ -t 0 ]; then INTERACTIVE=1; elif [ -r /dev/tty ] && ( : </dev/tty ) 2>/dev/null; then exec 4</dev/tty; INPUT_FD=4; INTERACTIVE=1; elif [ "${SDD_ALLOW_STDIN:-}" = 1 ]; then INTERACTIVE=1; fi
NEED_ASK=0
{ [ -z "$AGENT" ] || [ -z "$SKILLS" ] || { [ $USER_MODE -eq 0 ] && [ -z "$PROJECT" ]; }; } && NEED_ASK=1
if [ $NEED_ASK -eq 1 ] && [ $INTERACTIVE -eq 0 ]; then
  # piped input (scripted use): accept the answers from stdin lines is not supported; require flags
  die "Not a terminal: pass --agent, --skills and --project <dir> (or --user). See --help."
fi

if [ $NEED_ASK -eq 1 ]; then
  printf 'sdd-flow-kit: install into your own repository\n' >&2
  if [ $USER_MODE -eq 0 ] && [ -z "$AGENT$SKILLS" ]; then
    what="$(select_one "What do you want to install?" "only_skills the_whole_kit_(spec-kit,_skills,_hooks,_config)")"
    case "$what" in
      the_whole_kit*)
        if [ -z "$PROJECT" ]; then
          where="$(select_one "Into which repository?" "this_folder_($PWD) another_folder")"
          case "$where" in this_folder*) PROJECT="$PWD";; *) printf 'Folder of the repository: ' >&2; IFS= read -r PROJECT <&"$INPUT_FD";; esac
        fi
        template_install "$PROJECT";;
    esac
  fi
  if [ $USER_MODE -eq 0 ] && [ -z "$PROJECT" ]; then
    scope="$(select_one "Where do you want the skills?" "this_folder_($PWD) another_folder my_user_account_(every_project)")"
    case "$scope" in
      this_folder*) PROJECT="$PWD";;
      another_folder) printf 'Folder of the repository: ' >&2; IFS= read -r PROJECT <&"$INPUT_FD";;
      my_user*) USER_MODE=1;;
    esac
  fi
  if [ -z "$AGENT" ]; then
    AGENT="$(select_multi "Which agents do you use?" "$ALL_AGENTS agents" "claude" | tr ' ' ',')"
    [ -n "$AGENT" ] || die "No agent selected." 1
  fi
  if [ -z "$SKILLS" ]; then
    SKILLS="$(select_multi "Which skills?" "$AVAILABLE" "$DEFAULT_SKILLS")"
    [ -n "$SKILLS" ] || die "No skill selected." 1
  fi
fi

[ -n "$AGENT" ] || AGENT="claude"
[ -n "$SKILLS" ] || SKILLS="$DEFAULT_SKILLS"
# The module skills and code-analyze link to clean-code: it always goes with them.
case " $SKILLS " in
  *" clean-code "*) ;;
  *) for s in $SKILLS; do
       case "$s" in modulos-backend|frontend-modules|mobile-modules|code-analyze)
         SKILLS="clean-code $SKILLS"; echo "Adding clean-code: $s links to it." >&2; break;;
       esac
     done;;
esac
AGENTS="$(expand_agents "$AGENT")"
AGENTS="${AGENTS# }"
if [ $USER_MODE -eq 0 ]; then
  [ -n "$PROJECT" ] && [ -d "$PROJECT" ] || die "Project folder not found: ${PROJECT:-<none>}"
  PROJECT="$(cd "$PROJECT" && pwd)"
  [ "$PROJECT" != "$KIT" ] || die "The target is the kit itself. Pass your repository."
fi
for s in $SKILLS; do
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
ROOTS=""      # newline separated: root<TAB>agents(space separated)
for a in $AGENTS; do
  if [ $USER_MODE -eq 1 ]; then r="$(agent_dir_user "$a")"; else r="$PROJECT/$(agent_dir_project "$a")"; fi
  if printf '%s\n' "$ROOTS" | grep -q "^$r	"; then
    ROOTS="$(printf '%s\n' "$ROOTS" | awk -F'\t' -v r="$r" -v a="$a" 'BEGIN{OFS="\t"} $1==r {$2=$2" "a} NF')"
  else
    ROOTS="$(printf '%s\n%s\t%s' "$ROOTS" "$r" "$a" | sed '/^$/d')"
  fi
done

TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
CONFLICTS=""
PLAN="$TMP/plan.txt"; : > "$PLAN"   # root<TAB>skill<TAB>action
while IFS="$(printf '\t')" read -r root agents_here; do
  [ -n "$root" ] || continue
  manifest="$root/$MANIFEST"
  manifest_entries "$manifest" > "$TMP/m.txt"
  for s in $SKILLS; do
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
    for s in $SKILLS; do
      hashes_of "$SOURCE/$s" > "$TMP/src.txt"; hashes_of "$root/$s" > "$TMP/inst.txt"
      awk -F'\t' -v s="$s" '$1==s {print $2 "\t" $3}' "$TMP/m.txt" | LC_ALL=C sort > "$TMP/rec.txt"
      if [ ! -d "$root/$s" ]; then echo "DRIFT: $root/$s is not installed" >&2; bad=1
      elif ! cmp -s "$TMP/src.txt" "$TMP/inst.txt"; then echo "DRIFT: $root/$s differs from the kit (edited, missing or stale files)" >&2; bad=1
      elif ! cmp -s "$TMP/rec.txt" "$TMP/inst.txt"; then echo "DRIFT: manifest of $root does not match $s" >&2; bad=1; fi
    done
  done <<EOF
$ROOTS
EOF
  [ $bad -eq 0 ] && echo "OK: $SKILLS match the kit ($AGENTS)."
  exit $bad
fi

if [ $DRY -eq 1 ]; then
  while IFS="$(printf '\t')" read -r root s action; do printf '%s: %s -> %s\n' "$root" "$s" "$action"; done < "$PLAN"
  exit 0
fi

if grep -q "	conflict$" "$PLAN" && [ $FORCE -eq 0 ]; then
  echo "Conflict: these skills differ from what the kit installed (edited, or no manifest). Nothing was written. Review them, or run again with --force:" >&2
  awk -F'\t' '$3=="conflict" {print "  " $1 "/" $2}' "$PLAN" >&2
  exit 1
fi

# ---------------------------------------------------------------- apply (all targets or none)
STAMP="$$-$(date +%s)"
APPLIED=""   # roots already applied, for rollback
rollback() {
  local r
  for r in $APPLIED; do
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
fail() { echo "Install failed and was rolled back: $*" >&2; rollback; exit 1; }

while IFS="$(printf '\t')" read -r root agents_here; do
  [ -n "$root" ] || continue
  stage="$root/$(printf '.sdd-stage-%s' "$STAMP")"; backup="$root/.sdd-backup-$STAMP"
  mkdir -p "$stage" "$backup" || fail "cannot create $root"
  APPLIED="$APPLIED $root"
  [ -f "$root/$MANIFEST" ] && cp "$root/$MANIFEST" "$backup/.manifest"
  : > "$TMP/entries.txt"
  manifest_entries "$root/$MANIFEST" | awk -F'\t' -v skills=" $SKILLS " 'index(skills, " " $1 " ") == 0' >> "$TMP/entries.txt"
  for s in $SKILLS; do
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
    echo "$(printf '%s' "$agents_here" | awk '{print $1}'): $s $action"
  done
  write_manifest "$root/$MANIFEST" "$(printf '%s' "$agents_here" | awk '{print $1}')" "$agents_here" "$COMMIT" "$DIRTY" "$TMP/entries.txt" || fail "manifest at $root"
done <<EOF
$ROOTS
EOF
while IFS="$(printf '\t')" read -r root agents_here; do [ -n "$root" ] && rm -rf "$root/.sdd-stage-$STAMP" "$root/.sdd-backup-$STAMP"; done <<EOF
$ROOTS
EOF
echo "Done. Manifest(s) written with sourceCommit $COMMIT. Start a new session in your agent to load the skills."
