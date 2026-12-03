# sdd-flow-kit installer for Windows (also runs on PowerShell 7 everywhere).
# Needs nothing but PowerShell, which ships with Windows: no Node, no Python.
#
#   .\install.ps1                         interactive: the whole kit or only skills; where, which agents, which skills
#   .\install.ps1 -Template -Project <dir> [-Only <prefix,...>] [-DryRun] [-Force]   the whole template\ into a project
#   .\install.ps1 -Agent cursor,gemini -Skills mobile-modules [-Project <dir> | -User] [-DryRun] [-Force] [-Check]
#
# If scripts are blocked:  powershell -ExecutionPolicy Bypass -File .\install.ps1
#
# Agents: claude (.claude\skills), kiro (.kiro\skills), codex and agents (.agents\skills), cursor (.cursor\skills),
#         copilot (.github\skills), gemini (.gemini\skills); both = claude + kiro; all = every agent.
# User folders (-User): ~\.claude, $env:KIRO_HOME or ~\.kiro, ~\.agents, ~\.cursor, ~\.copilot, ~\.gemini (all under skills\).
# -Template copies template\ without overwriting existing files (listed instead) unless -Force.
# Each skill is installed as a unit, with a manifest of hashes (.sdd-flow-kit-manifest.json, the same format as install.sh).
# A skill you edited, or installed without a manifest, is a conflict and is kept unless -Force.
# Exit codes: 0 ok / conforming, 1 conflict, drift or failure, 2 invalid usage.
[CmdletBinding()]
param(
    [string]$Project = '',
    [string[]]$Agent = @(),
    [string[]]$Skills = @(),
    [switch]$User,
    [switch]$DryRun,
    [switch]$Force,
    [switch]$Check,
    [switch]$Template,
    [string[]]$Only = @()
)

$ErrorActionPreference = 'Stop'
$Kit = Split-Path -Parent $MyInvocation.MyCommand.Path
$Source = Join-Path $Kit 'template\.claude\skills'
$ManifestName = '.sdd-flow-kit-manifest.json'
$AllAgents = @('claude', 'kiro', 'codex', 'cursor', 'copilot', 'gemini')
$DefaultSkills = @('clean-code', 'modulos-backend', 'frontend-modules', 'mobile-modules', 'code-analyze', 'flow-walkthrough')
$Utf8 = New-Object System.Text.UTF8Encoding($false)

function Stop-Kit([string]$Message, [int]$Code = 2) {
    [Console]::Error.WriteLine($Message)
    exit $Code
}

function Get-AgentRoot([string]$Name, [string]$Base, [bool]$ForUser) {
    $home1 = [Environment]::GetFolderPath('UserProfile')
    if ($ForUser) {
        switch ($Name) {
            'claude'  { return (Join-Path $home1 '.claude\skills') }
            'kiro'    { $k = $env:KIRO_HOME; if (-not $k) { $k = Join-Path $home1 '.kiro' }; return (Join-Path $k 'skills') }
            'codex'   { return (Join-Path $home1 '.agents\skills') }
            'agents'  { return (Join-Path $home1 '.agents\skills') }
            'cursor'  { return (Join-Path $home1 '.cursor\skills') }
            'copilot' { return (Join-Path $home1 '.copilot\skills') }
            'gemini'  { return (Join-Path $home1 '.gemini\skills') }
        }
    } else {
        switch ($Name) {
            'claude'  { return (Join-Path $Base '.claude\skills') }
            'kiro'    { return (Join-Path $Base '.kiro\skills') }
            'codex'   { return (Join-Path $Base '.agents\skills') }
            'agents'  { return (Join-Path $Base '.agents\skills') }
            'cursor'  { return (Join-Path $Base '.cursor\skills') }
            'copilot' { return (Join-Path $Base '.github\skills') }
            'gemini'  { return (Join-Path $Base '.gemini\skills') }
        }
    }
}

function Expand-Agents([string[]]$Values) {
    $out = New-Object System.Collections.Generic.List[string]
    foreach ($raw in ($Values | ForEach-Object { $_ -split ',' } | Where-Object { $_.Trim() })) {
        $a = $raw.Trim().ToLowerInvariant()
        $names = switch ($a) {
            'both' { @('claude', 'kiro') }
            'all' { $AllAgents }
            { $_ -in @('claude', 'kiro', 'codex', 'cursor', 'copilot', 'gemini', 'agents') } { @($a) }
            default { Stop-Kit "Unknown agent `"$a`". Use: claude, kiro, codex, cursor, copilot, gemini, agents, both, all (comma separated)." }
        }
        foreach ($n in $names) { if (-not $out.Contains($n)) { $out.Add($n) } }
    }
    return , $out.ToArray()
}

# ---------------------------------------------------------------- hashes and manifest
function Get-Hashes([string]$Dir) {
    # returns an ordered list of "relative/path<TAB>hash"; paths are relative to $Dir (short 8.3 and long path forms both work)
    if (-not (Test-Path -LiteralPath $Dir -PathType Container)) { return @() }
    Push-Location -LiteralPath $Dir
    try {
        $lines = foreach ($f in (Get-ChildItem -LiteralPath . -Recurse -File -Force)) {
            $rel = (Resolve-Path -LiteralPath $f.FullName -Relative).Substring(2).Replace('\', '/')
            $h = (Get-FileHash -LiteralPath $f.FullName -Algorithm SHA256).Hash.ToLowerInvariant()
            "$rel`t$h"
        }
    } finally { Pop-Location }
    return @($lines | Sort-Object { $_.Split("`t")[0] } -CaseSensitive)
}
function Read-ManifestEntries([string]$Path) {
    # returns a hashtable: skill -> ordered "rel`thash" lines
    $result = @{}
    if (-not (Test-Path -LiteralPath $Path -PathType Leaf)) { return $result }
    try { $json = Get-Content -LiteralPath $Path -Raw -Encoding UTF8 | ConvertFrom-Json } catch { return $result }
    if (-not $json.skills) { return $result }
    foreach ($s in $json.skills.PSObject.Properties) {
        $lines = foreach ($f in $s.Value.files.PSObject.Properties) { "$($f.Name)`t$($f.Value)" }
        $result[$s.Name] = @($lines | Sort-Object { $_.Split("`t")[0] } -CaseSensitive)
    }
    return $result
}

function Write-Manifest([string]$Path, [string]$AgentLabel, [string[]]$AgentsHere, [string]$Commit, [string]$Dirty, $Entries) {
    $sb = New-Object System.Text.StringBuilder
    [void]$sb.Append("{`n  `"kit`": `"sdd-flow-kit`",`n  `"agent`": `"$AgentLabel`",`n")
    $quoted = ($AgentsHere | ForEach-Object { "`"$_`"" }) -join ', '
    [void]$sb.Append("  `"agents`": [$quoted],`n  `"sourceCommit`": `"$Commit`",`n  `"sourceDirty`": $Dirty,`n  `"skills`": {`n")
    $names = @($Entries.Keys | Sort-Object { $_ } -CaseSensitive)
    for ($i = 0; $i -lt $names.Count; $i++) {
        $n = $names[$i]
        [void]$sb.Append("    `"$n`": {`n      `"files`": {`n")
        $rows = @($Entries[$n])
        for ($j = 0; $j -lt $rows.Count; $j++) {
            $p = $rows[$j].Split("`t")
            $comma = if ($j -lt $rows.Count - 1) { ',' } else { '' }
            [void]$sb.Append("        `"$($p[0])`": `"$($p[1])`"$comma`n")
        }
        $comma2 = if ($i -lt $names.Count - 1) { ',' } else { '' }
        [void]$sb.Append("      }`n    }$comma2`n")
    }
    [void]$sb.Append("  }`n}`n")
    $dir = Split-Path -Parent $Path
    if (-not (Test-Path -LiteralPath $dir)) { New-Item -ItemType Directory -Path $dir -Force | Out-Null }
    $tmp = "$Path.tmp"
    [IO.File]::WriteAllText($tmp, $sb.ToString(), $Utf8)
    Move-Item -LiteralPath $tmp -Destination $Path -Force
}

# ---------------------------------------------------------------- interactive checkbox
function Test-Interactive { return (-not [Console]::IsInputRedirected) }

function Select-Multi([string]$Title, [string[]]$Items, [string[]]$Preselected) {
    $sel = @($Items | ForEach-Object { $Preselected -contains $_ })
    $cur = 0
    Write-Host ""
    Write-Host $Title
    Write-Host "  (up/down move, space select, a all, enter confirm, q quit)"
    $top = [Console]::CursorTop
    while ($true) {
        [Console]::SetCursorPosition(0, $top)
        for ($i = 0; $i -lt $Items.Count; $i++) {
            $mark = if ($sel[$i]) { '[x]' } else { '[ ]' }
            $ptr = if ($i -eq $cur) { '>' } else { ' ' }
            $line = "$ptr $mark $($Items[$i])"
            Write-Host ($line + (' ' * [Math]::Max(0, [Console]::WindowWidth - $line.Length - 1)))
        }
        $key = [Console]::ReadKey($true)
        switch ($key.Key) {
            'UpArrow'   { $cur = ($cur + $Items.Count - 1) % $Items.Count }
            'DownArrow' { $cur = ($cur + 1) % $Items.Count }
            'K'         { $cur = ($cur + $Items.Count - 1) % $Items.Count }
            'J'         { $cur = ($cur + 1) % $Items.Count }
            'Spacebar'  { $sel[$cur] = -not $sel[$cur] }
            'A'         { $any = $sel -contains $false; for ($i = 0; $i -lt $sel.Count; $i++) { $sel[$i] = $any } }
            'Q'         { Stop-Kit 'Cancelled.' 1 }
            'Escape'    { Stop-Kit 'Cancelled.' 1 }
            'Enter'     { return , @(for ($i = 0; $i -lt $Items.Count; $i++) { if ($sel[$i]) { $Items[$i] } }) }
        }
    }
}

function Select-One([string]$Title, [string[]]$Items) {
    $cur = 0
    Write-Host ""
    Write-Host $Title
    Write-Host "  (up/down move, enter confirm, q quit)"
    $top = [Console]::CursorTop
    while ($true) {
        [Console]::SetCursorPosition(0, $top)
        for ($i = 0; $i -lt $Items.Count; $i++) {
            $mark = if ($i -eq $cur) { '(*)' } else { '( )' }
            $line = "$mark $($Items[$i])"
            Write-Host ($line + (' ' * [Math]::Max(0, [Console]::WindowWidth - $line.Length - 1)))
        }
        $key = [Console]::ReadKey($true)
        switch ($key.Key) {
            'UpArrow'   { $cur = ($cur + $Items.Count - 1) % $Items.Count }
            'DownArrow' { $cur = ($cur + 1) % $Items.Count }
            'Q'         { Stop-Kit 'Cancelled.' 1 }
            'Escape'    { Stop-Kit 'Cancelled.' 1 }
            'Enter'     { return $cur }
        }
    }
}

# ---------------------------------------------------------------- whole kit (template\) into a project
# Copies every file of template\ that does not exist yet in the project; an existing file is kept and listed
# (merge it by hand), unless -Force. -Only limits the copy to paths starting with the given prefixes.
function Install-Template([string]$Target) {
    $src = Join-Path $Kit 'template'
    if (-not (Test-Path -LiteralPath $src -PathType Container)) { Stop-Kit "template\ not found at $src. Run this script from a full copy of the kit." }
    if (-not $Target -or -not (Test-Path -LiteralPath $Target -PathType Container)) { Stop-Kit "Project folder not found: $Target" }
    $Target = (Resolve-Path -LiteralPath $Target).Path.TrimEnd('\')
    if ($Target -eq $Kit.TrimEnd('\')) { Stop-Kit 'The target is the kit itself. Pass your repository.' }
    $prefixes = @($Only | ForEach-Object { $_ -split ',' } | Where-Object { $_.Trim() } | ForEach-Object { $_.Trim().TrimEnd('/', '\').Replace('\', '/') })
    $srcFull = (Resolve-Path -LiteralPath $src).Path.TrimEnd('\')
    $copied = 0; $over = 0; $kept = @()
    foreach ($file in (Get-ChildItem -LiteralPath $srcFull -Recurse -File -Force | Sort-Object FullName)) {
        $rel = $file.FullName.Substring($srcFull.Length + 1).Replace('\', '/')
        if ($prefixes.Count -gt 0 -and -not ($prefixes | Where-Object { $rel -eq $_ -or $rel.StartsWith("$_/") })) { continue }
        $to = Join-Path $Target $rel
        if (Test-Path -LiteralPath $to) {
            if (-not $Force) { $kept += $rel; continue }
            $over++
        }
        $copied++
        if (-not $DryRun) {
            New-Item -ItemType Directory -Force -Path (Split-Path -Parent $to) | Out-Null
            Copy-Item -LiteralPath $file.FullName -Destination $to -Force
        }
    }
    $verb = if ($DryRun) { 'to copy' } else { 'copied' }
    $line = "$copied file(s) $verb"
    if ($over -gt 0) { $line += " ($over overwritten)" }
    Write-Host "$line."
    if ($kept.Count -gt 0) {
        Write-Host ''
        Write-Host 'These files already exist and were kept (merge by hand, or use -Force):'
        $kept | ForEach-Object { Write-Host "  - $_" }
    }
    Write-Host ''
    Write-Host 'Next steps (README > Configure):'
    Write-Host "  1. Fill in $(Join-Path $Target 'sdd.config.json')"
    Write-Host '  2. Write the project principles with the speckit-constitution skill'
    exit 0
}

# ---------------------------------------------------------------- inputs
if ($Template) { Install-Template $Project }
if (-not (Test-Path -LiteralPath $Source -PathType Container)) { Stop-Kit "Skills not found at $Source. Run this script from a full copy of the kit." }
$Available = @(Get-ChildItem -LiteralPath $Source -Directory | Where-Object { Test-Path -LiteralPath (Join-Path $_.FullName 'SKILL.md') } | Sort-Object Name | ForEach-Object Name)

$needAsk = ($Agent.Count -eq 0) -or ($Skills.Count -eq 0) -or ((-not $User) -and (-not $Project))
if ($needAsk) {
    if (-not (Test-Interactive)) { Stop-Kit 'Not a terminal: pass -Agent, -Skills and -Project <dir> (or -User). See the header of this script.' }
    Write-Host 'sdd-flow-kit: install into your own repository'
    if ((-not $User) -and $Agent.Count -eq 0 -and $Skills.Count -eq 0) {
        $what = Select-One 'What do you want to install?' @('only skills', 'the whole kit (spec-kit, skills, hooks, config)')
        if ($what -eq 1) {
            if (-not $Project) {
                $here = (Get-Location).Path
                $where = Select-One 'Into which repository?' @("this folder ($here)", 'another folder')
                $Project = if ($where -eq 0) { $here } else { Read-Host 'Folder of the repository' }
            }
            Install-Template $Project
        }
    }
    if ((-not $User) -and (-not $Project)) {
        $here = (Get-Location).Path
        $choice = Select-One 'Where do you want the skills?' @("this folder ($here)", 'another folder', 'my user account (every project)')
        switch ($choice) {
            0 { $Project = $here }
            1 { $Project = Read-Host 'Folder of the repository' }
            2 { $User = [switch]::new($true) }
        }
    }
    if ($Agent.Count -eq 0) {
        $picked = Select-Multi 'Which agents do you use?' ($AllAgents + @('agents')) @('claude')
        if ($picked.Count -eq 0) { Stop-Kit 'No agent selected.' 1 }
        $Agent = @($picked)
    }
    if ($Skills.Count -eq 0) {
        $picked = Select-Multi 'Which skills?' $Available ($DefaultSkills | Where-Object { $Available -contains $_ })
        if ($picked.Count -eq 0) { Stop-Kit 'No skill selected.' 1 }
        $Skills = @($picked)
    }
}

if ($Agent.Count -eq 0) { $Agent = @('claude') }
if ($Skills.Count -eq 0) { $Skills = $DefaultSkills }
$Skills = @($Skills | ForEach-Object { $_ -split ',' } | Where-Object { $_.Trim() } | ForEach-Object { $_.Trim() })
# The module skills and code-analyze link to clean-code: it always goes with them.
$linksToCleanCode = @($Skills | Where-Object { @('modulos-backend', 'frontend-modules', 'mobile-modules', 'code-analyze') -contains $_ })
if ($linksToCleanCode.Count -gt 0 -and $Skills -notcontains 'clean-code') {
    $Skills = @('clean-code') + $Skills
    Write-Host "Adding clean-code: $($linksToCleanCode[0]) links to it."
}
$Agents = Expand-Agents $Agent

$Base = ''
if (-not $User) {
    if (-not $Project -or -not (Test-Path -LiteralPath $Project -PathType Container)) { Stop-Kit "Project folder not found: $Project" }
    $Base = (Resolve-Path -LiteralPath $Project).Path.TrimEnd('\')
    if ($Base -eq $Kit.TrimEnd('\')) { Stop-Kit 'The target is the kit itself. Pass your repository.' }
}

foreach ($s in $Skills) {
    if ($s -notmatch '^[a-z0-9][a-z0-9-]*$') { Stop-Kit "Invalid skill name: $s" }
    $entry = Join-Path (Join-Path $Source $s) 'SKILL.md'
    if (-not (Test-Path -LiteralPath $entry)) { Stop-Kit "Skill not found in the kit: $s" }
    $text = [IO.File]::ReadAllText($entry)
    $m = [regex]::Match($text, '(?m)^name:\s*(.+?)\s*$')
    $name = $m.Groups[1].Value.Trim("'", '"')
    if ($name -ne $s) { Stop-Kit "Invalid skill source: $s has frontmatter name `"$name`"." }
    if ($text -notmatch '(?m)^description:') { Stop-Kit "Invalid skill source: $s has no description." }
}

$Commit = 'unknown'; $Dirty = 'false'
if (Get-Command git -ErrorAction SilentlyContinue) {
    $head = & git -C $Kit rev-parse HEAD 2>$null
    if ($LASTEXITCODE -eq 0 -and $head) {
        $Commit = "$head".Trim()
        $st = & git -C $Kit status --porcelain -- template 2>$null
        if ($st) { $Dirty = 'true' }
    }
}

# ---------------------------------------------------------------- plan
$targets = New-Object System.Collections.Generic.List[object]
foreach ($a in $Agents) {
    $root = Get-AgentRoot $a $Base ([bool]$User)
    $existing = $targets | Where-Object { $_.Root -eq $root }
    if ($existing) { $existing.Agents += $a } else { $targets.Add([pscustomobject]@{ Root = $root; Agents = @($a); Plan = @{}; Manifest = $null }) }
}

foreach ($t in $targets) {
    $t.Manifest = Read-ManifestEntries (Join-Path $t.Root $ManifestName)
    foreach ($s in $Skills) {
        $src = @(Get-Hashes (Join-Path $Source $s))
        $dest = Join-Path $t.Root $s
        $inst = @(Get-Hashes $dest)
        $rec = @(); if ($t.Manifest.ContainsKey($s)) { $rec = @($t.Manifest[$s]) }
        if (-not (Test-Path -LiteralPath $dest -PathType Container)) { $action = 'create' }
        elseif (($src -join "`n") -ceq ($inst -join "`n")) { $action = 'unchanged' }
        elseif ($rec.Count -gt 0 -and (($rec -join "`n") -ceq ($inst -join "`n"))) { $action = 'update' }
        else { $action = 'conflict' }
        $t.Plan[$s] = [pscustomobject]@{ Action = $action; Src = $src; Inst = $inst; Rec = $rec }
    }
}

# ---------------------------------------------------------------- check
if ($Check) {
    $bad = $false
    foreach ($t in $targets) {
        $mp = Join-Path $t.Root $ManifestName
        if (-not (Test-Path -LiteralPath $mp)) { [Console]::Error.WriteLine("DRIFT: manifest missing at $mp"); $bad = $true }
        foreach ($s in $Skills) {
            $p = $t.Plan[$s]
            $dest = Join-Path $t.Root $s
            if (-not (Test-Path -LiteralPath $dest)) { [Console]::Error.WriteLine("DRIFT: $dest is not installed"); $bad = $true }
            elseif (($p.Src -join "`n") -cne ($p.Inst -join "`n")) { [Console]::Error.WriteLine("DRIFT: $dest differs from the kit (edited, missing or stale files)"); $bad = $true }
            elseif (($p.Rec -join "`n") -cne ($p.Inst -join "`n")) { [Console]::Error.WriteLine("DRIFT: manifest of $($t.Root) does not match $s"); $bad = $true }
        }
    }
    if ($bad) { exit 1 }
    Write-Host "OK: $($Skills -join ', ') match the kit ($($Agents -join ', '))."
    exit 0
}

if ($DryRun) {
    foreach ($t in $targets) { foreach ($s in $Skills) { Write-Host "$($t.Root): $s -> $($t.Plan[$s].Action)" } }
    exit 0
}

$conflicts = @(foreach ($t in $targets) { foreach ($s in $Skills) { if ($t.Plan[$s].Action -eq 'conflict') { Join-Path $t.Root $s } } })
if ($conflicts.Count -gt 0 -and -not $Force) {
    [Console]::Error.WriteLine('Conflict: these skills differ from what the kit installed (edited, or no manifest). Nothing was written. Review them, or run again with -Force:')
    $conflicts | ForEach-Object { [Console]::Error.WriteLine("  $_") }
    exit 1
}

# ---------------------------------------------------------------- apply: all targets or none
$stamp = "$PID-$([DateTimeOffset]::UtcNow.ToUnixTimeSeconds())"
$applied = New-Object System.Collections.Generic.List[object]

function Undo-All {
    foreach ($t in $applied) {
        $backup = Join-Path $t.Root ".sdd-backup-$stamp"
        foreach ($s in $Skills) {
            $act = $t.Plan[$s].Action
            if ($act -in @('create', 'update', 'conflict')) {
                $dest = Join-Path $t.Root $s
                if (Test-Path -LiteralPath $dest) { Remove-Item -LiteralPath $dest -Recurse -Force }
                $b = Join-Path $backup $s
                if (Test-Path -LiteralPath $b) { Move-Item -LiteralPath $b -Destination $dest }
            }
        }
        $mp = Join-Path $t.Root $ManifestName
        $mb = Join-Path $backup '.manifest'
        if (Test-Path -LiteralPath $mb) { Move-Item -LiteralPath $mb -Destination $mp -Force } elseif (Test-Path -LiteralPath $mp) { Remove-Item -LiteralPath $mp -Force }
        foreach ($d in @((Join-Path $t.Root ".sdd-stage-$stamp"), $backup)) { if (Test-Path -LiteralPath $d) { Remove-Item -LiteralPath $d -Recurse -Force } }
        if ((Test-Path -LiteralPath $t.Root) -and -not (Get-ChildItem -LiteralPath $t.Root -Force)) { Remove-Item -LiteralPath $t.Root -Force }
    }
}

try {
    foreach ($t in $targets) {
        $stage = Join-Path $t.Root ".sdd-stage-$stamp"
        $backup = Join-Path $t.Root ".sdd-backup-$stamp"
        New-Item -ItemType Directory -Path $stage, $backup -Force | Out-Null
        $applied.Add($t)
        $mp = Join-Path $t.Root $ManifestName
        if (Test-Path -LiteralPath $mp) { Copy-Item -LiteralPath $mp -Destination (Join-Path $backup '.manifest') }
        $entries = @{}
        foreach ($k in $t.Manifest.Keys) { if ($Skills -notcontains $k) { $entries[$k] = $t.Manifest[$k] } }
        foreach ($s in $Skills) {
            $p = $t.Plan[$s]
            $dest = Join-Path $t.Root $s
            if ($p.Action -in @('create', 'update', 'conflict')) {
                Copy-Item -LiteralPath (Join-Path $Source $s) -Destination (Join-Path $stage $s) -Recurse
                if ((@(Get-Hashes (Join-Path $stage $s)) -join "`n") -cne ($p.Src -join "`n")) { throw "hash mismatch while staging $s" }
                if (Test-Path -LiteralPath $dest) { Move-Item -LiteralPath $dest -Destination (Join-Path $backup $s) }
                Move-Item -LiteralPath (Join-Path $stage $s) -Destination $dest
            }
            if ($env:SDD_INSTALL_FAIL_ON -and $env:SDD_INSTALL_FAIL_ON -eq $t.Agents[0]) { throw 'simulated failure' }
            if ((@(Get-Hashes $dest) -join "`n") -cne ($p.Src -join "`n")) { throw "post-condition failed for $s" }
            $entries[$s] = $p.Src
            Write-Host "$($t.Agents[0]): $s $($p.Action)"
        }
        Write-Manifest $mp $t.Agents[0] $t.Agents $Commit $Dirty $entries
    }
} catch {
    [Console]::Error.WriteLine("Install failed and was rolled back: $($_.Exception.Message)")
    Undo-All
    exit 1
}
foreach ($t in $targets) { foreach ($d in @((Join-Path $t.Root ".sdd-stage-$stamp"), (Join-Path $t.Root ".sdd-backup-$stamp"))) { if (Test-Path -LiteralPath $d) { Remove-Item -LiteralPath $d -Recurse -Force } } }
Write-Host "Done. Manifest(s) written with sourceCommit $Commit. Start a new session in your agent to load the skills."
