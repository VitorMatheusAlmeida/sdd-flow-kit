# sdd-flow-kit installer for Windows. Linux and macOS use install.sh.
# Needs nothing but PowerShell, which ships with Windows: no Node, no Python.
#
#   .\install.ps1                         interactive: the whole kit or only skills; where, which agents, which skills
#   .\install.ps1 -Template -Project <dir> -Agent <integration> [-ModuleSkills backend,frontend,mobile] [-ProjectModules ci,commit-message,pre-commit,pre-push,github-issues,github-pr,adr,boundaries] [-InstallNode | -SkipNode] [-DryRun] [-Force]
#   .\install.ps1 -Agent cursor,gemini [-ModuleSkills backend,frontend,mobile | -Skills <custom,...>] [-Project <dir> | -User] [-DryRun] [-Force] [-Check]
#
# If scripts are blocked:  powershell -ExecutionPolicy Bypass -File .\install.ps1
#
# Agents: claude (.claude\skills), kiro (.kiro\skills), codex and agents (.agents\skills), cursor (.cursor\skills),
#         copilot (.github\skills), gemini (.gemini\skills); both = claude + kiro; all = every agent.
# User folders (-User): ~\.claude, $env:KIRO_HOME or ~\.kiro, ~\.agents, ~\.cursor, ~\.copilot, ~\.gemini (all under skills\).
# -Template installs the Spec Kit core for one or more agents without overwriting existing files unless -Force.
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
    [ValidateSet('powershell','bash','node')][string]$ScriptFamily = 'powershell',
    [switch]$Json,
    [switch]$ListIntegrations,
    [switch]$InstallNode,
    [switch]$SkipNode,
    [string[]]$ModuleSkills = @(),
    [string[]]$ProjectModules = @(),
    [string[]]$Only = @()
)

$ErrorActionPreference = 'Stop'
$Kit = Split-Path -Parent $MyInvocation.MyCommand.Path
$Source = Join-Path $Kit 'template/common/skills'
$RegistryPath = Join-Path $Kit 'template/integrations/registry.json'
$Registry = Get-Content -LiteralPath $RegistryPath -Raw -Encoding UTF8 | ConvertFrom-Json
$ManifestName = '.sdd-flow-kit-manifest.json'
$AllAgents = @('claude', 'kiro', 'codex', 'cursor', 'copilot', 'gemini')
$Utf8 = New-Object System.Text.UTF8Encoding($false)

function Write-KitResult([string]$Status, [int]$Code, [object[]]$Operations = @(), [object[]]$Conflicts = @(), [object]$Rollback = $null, [string[]]$NextSteps = @()) {
    if ($Json) {
        [ordered]@{ status = $Status; resultClass = $Code; operations = @($Operations); conflicts = @($Conflicts); rollback = $Rollback; nextSteps = @($NextSteps) } |
            ConvertTo-Json -Depth 8 -Compress | Write-Output
    }
}
function Stop-Kit([string]$Message, [int]$Code = 2) {
    try { [Console]::CursorVisible = $true } catch {}
    if ($Json) { Write-KitResult 'error' $Code @() @() $null @($Message) }
    else { [Console]::Error.WriteLine($Message) }
    exit $Code
}

function Get-AgentRoot([string]$Name, [string]$Base, [bool]$ForUser) {
    $home1 = [Environment]::GetFolderPath('UserProfile')
    if ($ForUser) {
        switch ($Name) {
            'claude'  { return (Join-Path $home1 '.claude/skills') }
            'kiro'    { $k = $env:KIRO_HOME; if (-not $k) { $k = Join-Path $home1 '.kiro' }; return (Join-Path $k 'skills') }
            'codex'   { return (Join-Path $home1 '.agents/skills') }
            'agents'  { return (Join-Path $home1 '.agents/skills') }
            'cursor'  { return (Join-Path $home1 '.cursor/skills') }
            'copilot' { return (Join-Path $home1 '.copilot/skills') }
            'gemini'  { return (Join-Path $home1 '.gemini/skills') }
        }
    } else {
        switch ($Name) {
            'claude'  { return (Join-Path $Base '.claude/skills') }
            'kiro'    { return (Join-Path $Base '.kiro/skills') }
            'codex'   { return (Join-Path $Base '.agents/skills') }
            'agents'  { return (Join-Path $Base '.agents/skills') }
            'cursor'  { return (Join-Path $Base '.cursor/skills') }
            'copilot' { return (Join-Path $Base '.github/skills') }
            'gemini'  { return (Join-Path $Base '.gemini/skills') }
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
    return $out.ToArray()
}

# ---------------------------------------------------------------- hashes and manifest
function Get-Sha256([string]$Path) {
    $bytes = [IO.File]::ReadAllBytes($Path)
    # Git may check text files out with CRLF. Hash their canonical LF form so
    # an otherwise intact installation does not look edited across systems.
    if ([Array]::IndexOf($bytes, [byte]0) -lt 0) {
        $text = [Text.Encoding]::UTF8.GetString($bytes).Replace("`r`n", "`n")
        $bytes = [Text.Encoding]::UTF8.GetBytes($text)
    }
    $sha = [Security.Cryptography.SHA256]::Create()
    try { return ([BitConverter]::ToString($sha.ComputeHash($bytes))).Replace('-', '').ToLowerInvariant() }
    finally { $sha.Dispose() }
}
function Get-Hashes([string]$Dir) {
    # returns an ordered list of "relative/path<TAB>hash"; paths are relative to $Dir (short 8.3 and long path forms both work)
    if (-not (Test-Path -LiteralPath $Dir -PathType Container)) { return @() }
    Push-Location -LiteralPath $Dir
    try {
        $lines = foreach ($f in (Get-ChildItem -LiteralPath . -Recurse -File -Force)) {
            $rel = (Resolve-Path -LiteralPath $f.FullName -Relative).Substring(2).Replace('\', '/')
            $h = Get-Sha256 $f.FullName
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
function Test-Interactive { return ((-not [Console]::IsInputRedirected) -or $env:SDD_ALLOW_STDIN -eq '1') }

function Read-SelectionKey {
    Complete-SelectionFrame
    if (-not [Console]::IsInputRedirected) { return ([Console]::ReadKey($true).Key.ToString()) }
    $value = [Console]::In.Read()
    if ($value -lt 0) { Stop-Kit 'Input ended before selection was confirmed.' 1 }
    $char = [char]$value
    if ($char -eq [char]27) {
        if ([Console]::In.Peek() -eq [int][char]'[') {
            [void][Console]::In.Read()
            $direction = [Console]::In.Read()
            if ($direction -eq [int][char]'A') { return 'UpArrow' }
            if ($direction -eq [int][char]'B') { return 'DownArrow' }
        }
        return 'Escape'
    }
    if ($char -eq "`r" -or $char -eq "`n") { return 'Enter' }
    if ($char -eq ' ') { return 'Spacebar' }
    return $char.ToString().ToUpperInvariant()
}

$script:SelectionTop = $null
$script:FrameLines = 0
$script:PrevFrameLines = 0

function Restore-SelectionCursor { try { [Console]::CursorVisible = $true } catch {}; $script:SelectionTop = $null; $script:PrevFrameLines = 0 }

# Starts a frame. In a real terminal it moves back to the frame origin and overwrites in place (no clearing).
function Clear-SelectionScreen {
    $script:FrameLines = 0
    if ([Console]::IsOutputRedirected) {
        $escape = [char]27
        [Console]::Out.Write("${escape}[H${escape}[J")
        return
    }
    try {
        [Console]::CursorVisible = $false
        if ($null -eq $script:SelectionTop) { $script:SelectionTop = [Console]::CursorTop }
        else { [Console]::SetCursorPosition(0, $script:SelectionTop) }
    } catch { Clear-Host; $script:SelectionTop = 0 }
}

# Writes one frame line, padded to the terminal width so it overwrites the previous content without a clear.
function Write-SelLine([string]$Text = '', $ForegroundColor = $null) {
    $script:FrameLines++
    if (-not [Console]::IsOutputRedirected) {
        try {
            $width = [Math]::Max(1, [Console]::WindowWidth - 1)
            if ($Text.Length -gt $width) { $Text = $Text.Substring(0, $width) }
            $Text = $Text.PadRight($width)
        } catch {}
    }
    if ($null -ne $ForegroundColor) { Write-Host $Text -ForegroundColor $ForegroundColor } else { Write-Host $Text }
}

# Ends a frame: blanks rows left from a taller previous frame and remembers the origin (survives scrolling).
function Complete-SelectionFrame {
    if ([Console]::IsOutputRedirected) { return }
    try {
        $current = $script:FrameLines
        $script:SelectionTop = [Console]::CursorTop - $current
        if ($script:SelectionTop -lt 0) { $script:SelectionTop = 0 }
        $extra = $script:PrevFrameLines - $current
        if ($extra -gt 0) {
            $blank = ' ' * [Math]::Max(1, [Console]::WindowWidth - 1)
            for ($i = 0; $i -lt $extra; $i++) { [Console]::Write($blank + "`n") }
            [Console]::SetCursorPosition(0, $script:SelectionTop + $current)
        }
        $script:PrevFrameLines = $current
    } catch {}
}
function Select-Multi([string]$Title, [string[]]$Items, [string[]]$Preselected) {
    $selected = @($Items | ForEach-Object { $Preselected -contains $_ })
    $cursor = 0
    $confirmIndex = $Items.Count
    while ($true) {
        Clear-SelectionScreen
        Write-SelLine $Title -ForegroundColor Cyan
        Write-SelLine 'Up/Down or J/K: move  |  Enter/Space: select or deselect  |  A: toggle all  |  Q/Escape: cancel' -ForegroundColor DarkGray
        Write-SelLine 'Move to "Continue and confirm" and press Enter when ready.' -ForegroundColor DarkGray
        Write-SelLine ''
        for ($i = 0; $i -lt $Items.Count; $i++) {
            $mark = if ($selected[$i]) { '[x]' } else { '[ ]' }
            $pointer = if ($i -eq $cursor) { '>' } else { ' ' }
            Write-SelLine "$pointer $mark $($Items[$i])"
        }
        Write-SelLine ''
        $pointer = if ($cursor -eq $confirmIndex) { '>' } else { ' ' }
        Write-SelLine "$pointer [ Continue and confirm ]" -ForegroundColor $(if ($cursor -eq $confirmIndex) { 'Green' } else { 'DarkGreen' })
        $key = Read-SelectionKey
        switch ($key) {
            'UpArrow' { $cursor = ($cursor + $Items.Count) % ($Items.Count + 1) }
            'DownArrow' { $cursor = ($cursor + 1) % ($Items.Count + 1) }
            'K' { $cursor = ($cursor + $Items.Count) % ($Items.Count + 1) }
            'J' { $cursor = ($cursor + 1) % ($Items.Count + 1) }
            'Spacebar' { if ($cursor -lt $Items.Count) { $selected[$cursor] = -not $selected[$cursor] } }
            'A' { $selectAll = $selected -contains $false; for ($i = 0; $i -lt $selected.Count; $i++) { $selected[$i] = $selectAll } }
            'Q' { Stop-Kit 'Cancelled.' 1 }
            'Escape' { Stop-Kit 'Cancelled.' 1 }
            'Enter' {
                if ($cursor -eq $confirmIndex) { Restore-SelectionCursor; return @(for ($i = 0; $i -lt $Items.Count; $i++) { if ($selected[$i]) { $Items[$i] } }) }
                $selected[$cursor] = -not $selected[$cursor]
            }
        }
    }
}
function Select-One([string]$Title, [string[]]$Items) {
    $cursor = 0
    while ($true) {
        Clear-SelectionScreen
        Write-SelLine $Title -ForegroundColor Cyan
        Write-SelLine 'Up/Down or J/K: move  |  Enter: confirm  |  Q/Escape: cancel' -ForegroundColor DarkGray
        Write-SelLine ''
        for ($i = 0; $i -lt $Items.Count; $i++) {
            $mark = if ($i -eq $cursor) { '[x]' } else { '[ ]' }
            $pointer = if ($i -eq $cursor) { '>' } else { ' ' }
            Write-SelLine "$pointer $mark $($Items[$i])"
        }
        $key = Read-SelectionKey
        switch ($key) {
            'UpArrow' { $cursor = ($cursor + $Items.Count - 1) % $Items.Count }
            'DownArrow' { $cursor = ($cursor + 1) % $Items.Count }
            'K' { $cursor = ($cursor + $Items.Count - 1) % $Items.Count }
            'J' { $cursor = ($cursor + 1) % $Items.Count }
            'Q' { Stop-Kit 'Cancelled.' 1 }
            'Escape' { Stop-Kit 'Cancelled.' 1 }
            'Enter' { Restore-SelectionCursor; return $cursor }
        }
    }
}
function Get-ProjectModuleDocument([string]$Name) {
    $catalog = Join-Path $Kit 'template/optional/catalog.md'
    $text = [IO.File]::ReadAllText($catalog)
    $pattern = "(?ms)^## $([regex]::Escape($Name))\r?\n(.*?)(?=^## |\z)"
    $match = [regex]::Match($text, $pattern)
    if (-not $match.Success) { Stop-Kit "Project module documentation not found: $Name" }
    return $match.Groups[1].Value.Trim()
}

function Write-WrappedModuleLine([string]$Text, [string]$Prefix = '  ', [ConsoleColor]$Color = [ConsoleColor]::Gray) {
    $width = 96
    if ($env:SDD_TERMINAL_WIDTH -match '^\d+$') { $width = [int]$env:SDD_TERMINAL_WIDTH }
    else { try { if ([Console]::WindowWidth -gt 0) { $width = [Console]::WindowWidth - 2 } } catch {} }
    $available = [Math]::Max(12, $width - $Prefix.Length - 1)
    $rawWords = @($Text -split '\s+' | Where-Object { $_ })
    $words = New-Object System.Collections.Generic.List[string]
    foreach ($rawWord in $rawWords) {
        $remaining = $rawWord
        while ($remaining.Length -gt $available) {
            $words.Add($remaining.Substring(0, $available))
            $remaining = $remaining.Substring($available)
        }
        if ($remaining) { $words.Add($remaining) }
    }
    if ($words.Count -eq 0) { Write-SelLine ''; return }
    $line = ''
    foreach ($word in $words) {
        if ($line -and ($line.Length + 1 + $word.Length) -gt $available) {
            Write-SelLine "$Prefix$line" -ForegroundColor $Color
            $line = $word
        } else { $line = if ($line) { "$line $word" } else { $word } }
    }
    if ($line) { Write-SelLine "$Prefix$line" -ForegroundColor $Color }
}

function Write-ProjectModuleDetails([string]$Name) {
    Write-SelLine "Module: $Name" -ForegroundColor Cyan
    foreach ($line in (Get-ProjectModuleDocument $Name) -split '\r?\n') {
        $trimmed = $line.Trim()
        if (-not $trimmed) { Write-SelLine ''; continue }
        if ($trimmed.StartsWith('### ')) {
            Write-SelLine ($trimmed.Substring(4) + ':') -ForegroundColor Yellow
        } elseif ($trimmed.StartsWith('- ')) {
            Write-WrappedModuleLine $trimmed.Substring(2) '  - ' DarkGray
        } else {
            Write-WrappedModuleLine $trimmed '  ' Gray
        }
    }
}

function Select-ProjectModules([string[]]$Preselected) {
    $items = @($ProjectModuleNames)
    $selected = @($items | ForEach-Object { $Preselected -contains $_ })
    $cursor = 0
    $confirmIndex = $items.Count

    while ($true) {
        Clear-SelectionScreen
        Write-SelLine 'Optional project modules' -ForegroundColor Cyan
        Write-SelLine 'Up/Down or J/K: move  |  Enter/Space: select or deselect' -ForegroundColor DarkGray
        Write-SelLine 'Move to "Continue and confirm" and press Enter when ready.  A: toggle all  |  Q: cancel' -ForegroundColor DarkGray
        Write-SelLine ''

        for ($i = 0; $i -lt $items.Count; $i++) {
            $pointer = if ($i -eq $cursor) { '>' } else { ' ' }
            $mark = if ($selected[$i]) { '[x]' } else { '[ ]' }
            $color = if ($i -eq $cursor) { [ConsoleColor]::White } else { [ConsoleColor]::Gray }
            Write-SelLine "$pointer $mark $($items[$i])" -ForegroundColor $color
        }
        $confirmPointer = if ($cursor -eq $confirmIndex) { '>' } else { ' ' }
        $confirmColor = if ($cursor -eq $confirmIndex) { [ConsoleColor]::Green } else { [ConsoleColor]::DarkGreen }
        Write-SelLine ''
        Write-SelLine "$confirmPointer [ Continue and confirm ]" -ForegroundColor $confirmColor
        Write-SelLine ''
        Write-SelLine ('-' * 72) -ForegroundColor DarkGray
        if ($cursor -eq $confirmIndex) {
            $chosen = @(for ($i = 0; $i -lt $items.Count; $i++) { if ($selected[$i]) { $items[$i] } })
            Write-SelLine 'Review selection' -ForegroundColor Cyan
            if ($chosen.Count) { Write-WrappedModuleLine ($chosen -join ', ') '  ' White }
            else { Write-WrappedModuleLine 'No optional modules. The installer will apply only the core and selected agent integration.' '  ' Yellow }
            Write-SelLine ''
            Write-WrappedModuleLine 'Press Enter to continue, or move back to change the selection.' '  ' Gray
        } else {
            Write-ProjectModuleDetails $items[$cursor]
        }

        $key = Read-SelectionKey
        switch ($key) {
            'UpArrow' { $cursor = ($cursor + $items.Count) % ($items.Count + 1) }
            'DownArrow' { $cursor = ($cursor + 1) % ($items.Count + 1) }
            'K' { $cursor = ($cursor + $items.Count) % ($items.Count + 1) }
            'J' { $cursor = ($cursor + 1) % ($items.Count + 1) }
            'A' {
                $selectAll = $selected -contains $false
                for ($i = 0; $i -lt $selected.Count; $i++) { $selected[$i] = $selectAll }
            }
            'Spacebar' { if ($cursor -lt $items.Count) { $selected[$cursor] = -not $selected[$cursor] } }
            'Enter' {
                if ($cursor -eq $confirmIndex) {
                    Restore-SelectionCursor; return @(for ($i = 0; $i -lt $items.Count; $i++) { if ($selected[$i]) { $items[$i] } })
                }
                $selected[$cursor] = -not $selected[$cursor]
            }
            'Q' { Stop-Kit 'Cancelled.' 1 }
            'Escape' { Stop-Kit 'Cancelled.' 1 }
        }
    }
}

function Get-ArchitectureSkillDocument([string]$Name) {
    $catalog = Join-Path $Kit 'template/module-skills.md'
    $text = [IO.File]::ReadAllText($catalog)
    $pattern = "(?ms)^## $([regex]::Escape($Name))\r?\n(.*?)(?=^## |\z)"
    $match = [regex]::Match($text, $pattern)
    if (-not $match.Success) { Stop-Kit "Architecture skill documentation not found: $Name" }
    return $match.Groups[1].Value.Trim()
}

function Write-ArchitectureSkillDetails([string]$Name) {
    Write-SelLine "Architecture skill: $Name" -ForegroundColor Cyan
    foreach ($line in (Get-ArchitectureSkillDocument $Name) -split '\r?\n') {
        $trimmed = $line.Trim()
        if (-not $trimmed) { Write-SelLine ''; continue }
        if ($trimmed.StartsWith('### ')) { Write-SelLine ($trimmed.Substring(4) + ':') -ForegroundColor Yellow }
        elseif ($trimmed.StartsWith('- ')) { Write-WrappedModuleLine $trimmed.Substring(2) '  - ' DarkGray }
        else { Write-WrappedModuleLine $trimmed '  ' Gray }
    }
}

function Select-ArchitectureSkills([string[]]$Preselected) {
    $items = @('backend', 'frontend', 'mobile')
    $selected = @($items | ForEach-Object { $Preselected -contains $_ })
    $cursor = 0
    $confirmIndex = $items.Count

    while ($true) {
        Clear-SelectionScreen
        Write-SelLine 'Architecture module skills' -ForegroundColor Cyan
        Write-SelLine 'clean-code is always installed and is not part of this selection.' -ForegroundColor Yellow
        Write-SelLine 'Up/Down or J/K: move  |  Enter/Space: select or deselect' -ForegroundColor DarkGray
        Write-SelLine 'Move to "Continue and confirm" and press Enter when ready.  A: toggle all  |  Q: cancel' -ForegroundColor DarkGray
        Write-SelLine ''
        for ($i = 0; $i -lt $items.Count; $i++) {
            $pointer = if ($i -eq $cursor) { '>' } else { ' ' }
            $mark = if ($selected[$i]) { '[x]' } else { '[ ]' }
            $color = if ($i -eq $cursor) { [ConsoleColor]::White } else { [ConsoleColor]::Gray }
            Write-SelLine "$pointer $mark $($items[$i])" -ForegroundColor $color
        }
        Write-SelLine ''
        $confirmPointer = if ($cursor -eq $confirmIndex) { '>' } else { ' ' }
        $confirmColor = if ($cursor -eq $confirmIndex) { [ConsoleColor]::Green } else { [ConsoleColor]::DarkGreen }
        Write-SelLine "$confirmPointer [ Continue and confirm ]" -ForegroundColor $confirmColor
        Write-SelLine ''
        Write-SelLine ('-' * 72) -ForegroundColor DarkGray
        if ($cursor -eq $confirmIndex) {
            $chosen = @(for ($i = 0; $i -lt $items.Count; $i++) { if ($selected[$i]) { $items[$i] } })
            Write-SelLine 'Review selection' -ForegroundColor Cyan
            if ($chosen.Count) { Write-WrappedModuleLine ($chosen -join ', ') '  ' White }
            else { Write-WrappedModuleLine 'No architecture module skill. clean-code and the Spec Kit workflow skills remain installed.' '  ' Yellow }
            Write-SelLine ''
            Write-WrappedModuleLine 'Press Enter to continue, or move back to change the selection.' '  ' Gray
        } else { Write-ArchitectureSkillDetails $items[$cursor] }

        $key = Read-SelectionKey
        switch ($key) {
            'UpArrow' { $cursor = ($cursor + $items.Count) % ($items.Count + 1) }
            'DownArrow' { $cursor = ($cursor + 1) % ($items.Count + 1) }
            'K' { $cursor = ($cursor + $items.Count) % ($items.Count + 1) }
            'J' { $cursor = ($cursor + 1) % ($items.Count + 1) }
            'A' { $selectAll = $selected -contains $false; for ($i = 0; $i -lt $selected.Count; $i++) { $selected[$i] = $selectAll } }
            'Spacebar' { if ($cursor -lt $items.Count) { $selected[$cursor] = -not $selected[$cursor] } }
            'Enter' {
                if ($cursor -eq $confirmIndex) { Restore-SelectionCursor; return @(for ($i = 0; $i -lt $items.Count; $i++) { if ($selected[$i]) { $items[$i] } }) }
                $selected[$cursor] = -not $selected[$cursor]
            }
            'Q' { Stop-Kit 'Cancelled.' 1 }
            'Escape' { Stop-Kit 'Cancelled.' 1 }
        }
    }
}

function Get-NodeMajorVersion {
    $node = Get-Command node -ErrorAction SilentlyContinue
    if (-not $node) { return 0 }
    try {
        $version = (& node --version 2>$null).Trim().TrimStart('v')
        return [int]($version.Split('.')[0])
    } catch { return 0 }
}

function Install-LatestNodeLts {
    if ((Get-NodeMajorVersion) -ge 22) {
        if (-not $Json) { Write-Host "Node.js $(& node --version) already satisfies the required version." }
        return
    }
    if ($DryRun) {
        if (-not $Json) { Write-Host 'Would install the latest Node.js LTS with the available trusted package manager.' }
        return
    }

    if ($IsWindows -or $env:OS -eq 'Windows_NT') {
        if (-not (Get-Command winget -ErrorAction SilentlyContinue)) {
            Stop-Kit 'Cannot install Node.js automatically: winget is unavailable. Install the latest LTS from https://nodejs.org/ and run the installer again.'
        }
        & winget upgrade --id OpenJS.NodeJS.LTS --exact --accept-package-agreements --accept-source-agreements
        if ($LASTEXITCODE -ne 0) {
            & winget install --id OpenJS.NodeJS.LTS --exact --accept-package-agreements --accept-source-agreements
        }
        if ($LASTEXITCODE -ne 0) { Stop-Kit 'winget could not install or update Node.js. No project files were written.' 5 }
        $nodeDir = Join-Path $env:ProgramFiles 'nodejs'
        if (Test-Path -LiteralPath $nodeDir) { $env:Path = "$nodeDir;$env:Path" }
    } elseif (Get-Command brew -ErrorAction SilentlyContinue) {
        & brew install node
        if ($LASTEXITCODE -ne 0) { Stop-Kit 'Homebrew could not install Node.js. No project files were written.' 5 }
    } else {
        Stop-Kit 'Cannot install Node.js automatically on this system without a supported trusted package manager. Install the latest LTS from https://nodejs.org/.'
    }

    if ((Get-NodeMajorVersion) -lt 22) {
        Stop-Kit 'Node.js was installed but is not visible as version 22 or newer. Restart the terminal and verify with node --version.' 5
    }
    if (-not $Json) { Write-Host "Installed Node.js $(& node --version)." }
}

function Confirm-NodeForFullInstall([bool]$MayPrompt) {
    if ($InstallNode -and $SkipNode) { Stop-Kit 'Use either -InstallNode or -SkipNode, not both.' }
    if ((Get-NodeMajorVersion) -ge 22 -or $SkipNode) { return }
    if ($InstallNode) { Install-LatestNodeLts; return }
    if (-not $MayPrompt) { return }

    $choice = Select-One 'Node.js 22+ runs walkthrough, diagram, table, and quality scripts. Install the latest Node.js LTS now?' @('yes', 'no, continue without Node.js')
    if ($choice -eq 0) { Install-LatestNodeLts }
    else { Write-Host 'Continuing without Node.js. The native installer and Markdown skills still work.' }
}

$ArchitectureSkillNames = @('backend', 'frontend', 'mobile')
$ArchitectureSkillMap = @{ backend = 'backend-modules'; frontend = 'frontend-modules'; mobile = 'mobile-modules' }
$ModuleSkillsExplicit = $PSBoundParameters.ContainsKey('ModuleSkills')

function Write-ArchitectureSkillBrief([string]$Name) {
    $document = Get-ArchitectureSkillDocument $Name
    $purpose = [regex]::Match($document, '(?ms)^### Purpose\r?\n(.*?)(?=^### |\z)').Groups[1].Value.Trim() -replace '\s+', ' '
    $requirements = [regex]::Match($document, '(?ms)^### Requirements\r?\n(.*?)(?=^### |\z)').Groups[1].Value.Trim()
    $requirementText = (($requirements -split '\r?\n' | ForEach-Object { $_.Trim() -replace '^-\s*', '' } | Where-Object { $_ }) -join '; ')
    Write-Host "  $Name -> $($ArchitectureSkillMap[$Name])" -ForegroundColor Cyan
    Write-WrappedModuleLine $purpose '    ' Gray
    Write-WrappedModuleLine ("Needs: $requirementText") '    ' DarkGray
}

function Resolve-ArchitectureSkills([bool]$MayPrompt) {
    if ($MayPrompt -and -not $ModuleSkillsExplicit) {
        $script:ModuleSkills = @(Select-ArchitectureSkills $ArchitectureSkillNames)
    } elseif (-not $MayPrompt -and -not $ModuleSkillsExplicit) {
        $script:ModuleSkills = @($ArchitectureSkillNames)
    }

    $flat = @($ModuleSkills | ForEach-Object { $_ -split ',' } | ForEach-Object { $_.Trim().ToLowerInvariant() } | Where-Object { $_ })
    if ($flat -contains 'none') {
        if ($flat.Count -ne 1) { Stop-Kit 'Architecture skill `none` cannot be combined with another skill.' }
        $script:ModuleSkills = @()
        if (-not $Json) { Write-Host 'Selected architecture skills: none (clean-code remains installed).' }
        return
    }

    $resolved = New-Object System.Collections.Generic.List[string]
    foreach ($name in $flat) {
        $canonical = switch ($name) {
            'backend-modules' { 'backend' }
            'frontend-modules' { 'frontend' }
            'mobile-modules' { 'mobile' }
            { $ArchitectureSkillNames -contains $_ } { $name }
            default { Stop-Kit "Unknown architecture skill `"$name`". Use: backend, frontend, mobile, none." }
        }
        if (-not $resolved.Contains($canonical)) { $resolved.Add($canonical) }
    }
    $script:ModuleSkills = @($resolved.ToArray())

    if (-not $Json) {
        if ($script:ModuleSkills.Count -eq 0) { Write-Host 'Selected architecture skills: none (clean-code remains installed).' }
        else {
            Write-Host 'Selected architecture skills:'
            foreach ($name in $script:ModuleSkills) { Write-ArchitectureSkillBrief $name }
        }
    }
}

$ProjectModuleNames = @('ci', 'commit-message', 'pre-commit', 'pre-push', 'github-issues', 'github-pr', 'adr', 'boundaries')
$ProjectModulesExplicit = $PSBoundParameters.ContainsKey('ProjectModules')

function Write-ProjectModuleBrief([string]$Name) {
    $document = Get-ProjectModuleDocument $Name
    $purpose = [regex]::Match($document, '(?ms)^### Purpose\r?\n(.*?)(?=^### |\z)').Groups[1].Value.Trim() -replace '\s+', ' '
    $requirements = [regex]::Match($document, '(?ms)^### Requirements\r?\n(.*?)(?=^### |\z)').Groups[1].Value.Trim()
    $requirementText = (($requirements -split '\r?\n' | ForEach-Object { $_.Trim() -replace '^-\s*', '' } | Where-Object { $_ }) -join '; ')
    Write-Host "  $Name" -ForegroundColor Cyan
    Write-WrappedModuleLine $purpose '    ' Gray
    Write-WrappedModuleLine ("Needs: $requirementText") '    ' DarkGray
}
function Resolve-ProjectModules([bool]$MayPrompt) {
    if ($MayPrompt -and -not $ProjectModulesExplicit) {
        $picked = Select-ProjectModules @('commit-message', 'pre-commit', 'pre-push', 'github-issues', 'github-pr', 'adr', 'boundaries')
        $script:ProjectModules = @($picked)
    } elseif (-not $MayPrompt -and -not $ProjectModulesExplicit) {
        # Preserve the modules installed by automated full-install commands before modular selection existed.
        $script:ProjectModules = @('commit-message', 'pre-commit', 'pre-push', 'github-issues', 'github-pr', 'adr', 'boundaries')
    }

    $flat = @($ProjectModules | ForEach-Object { $_ -split ',' } | ForEach-Object { $_.Trim().ToLowerInvariant() } | Where-Object { $_ })
    if ($flat -contains 'none') {
        if ($flat.Count -ne 1) { Stop-Kit 'Project module `none` cannot be combined with another module.' }
        $script:ProjectModules = @()
        if (-not $Json) { Write-Host 'Selected optional project modules: none (core and selected agent integration only).' }
        return
    }

    $expanded = New-Object System.Collections.Generic.List[string]
    foreach ($name in $flat) {
        $names = switch ($name) {
            'husky' { @('commit-message', 'pre-commit', 'pre-push') }
            'github-templates' { @('github-issues', 'github-pr') }
            { $ProjectModuleNames -contains $_ } { @($name) }
            default { Stop-Kit "Unknown project module `"$name`". Use: $($ProjectModuleNames -join ', '), husky, github-templates, none." }
        }
        foreach ($resolvedName in $names) { if (-not $expanded.Contains($resolvedName)) { $expanded.Add($resolvedName) } }
    }
    $script:ProjectModules = @($expanded.ToArray())

    if (-not $Json -and $script:ProjectModules.Count -gt 0) {
        Write-Host 'Selected optional modules:'
        foreach ($module in $script:ProjectModules) { Write-ProjectModuleBrief $module }
    }
}
# ---------------------------------------------------------------- whole kit (template\) into a project
# Copies the Spec Kit core, selected integration skills, and selected optional project modules as one transaction.
# Existing files are conflicts unless -Force is explicit.
function Resolve-Integration([string]$Name) {
    foreach ($i in $Registry.integrations) { if ($i.id -eq $Name -or $i.aliases -contains $Name) { return $i } }
    return $null
}
function Copy-TreePlan([string]$From,[string]$Target,[string]$Prefix,[System.Collections.Generic.List[object]]$Ops) {
    $base=(Resolve-Path -LiteralPath $From).Path.TrimEnd('\')
    foreach($file in Get-ChildItem -LiteralPath $base -Recurse -File -Force){$rel=$file.FullName.Substring($base.Length+1).Replace('\','/');$destRel=if($Prefix){"$Prefix/$rel"}else{$rel};$Ops.Add([pscustomobject]@{Source=$file.FullName;Relative=$destRel;Destination=(Join-Path $Target $destRel)})}
}
function Install-Template([string]$Target) {
    if (-not $Target -or -not (Test-Path -LiteralPath $Target -PathType Container)) { Stop-Kit "Project folder not found: $Target" }
    $resolvedAgentNames = @(Expand-Agents $Agent)
    if ($resolvedAgentNames.Count -eq 0) { Stop-Kit 'Full installation requires at least one -Agent integration.' }
    $integrations = New-Object System.Collections.Generic.List[object]
    $integrationIds = New-Object System.Collections.Generic.HashSet[string]
    foreach ($agentName in $resolvedAgentNames) {
        $integration = Resolve-Integration $agentName
        if (-not $integration -or -not $integration.full) { Stop-Kit "Unsupported full integration: $agentName. Valid: $((@($Registry.integrations|Where-Object full|ForEach-Object id)-join ', '))" }
        if ($integrationIds.Add([string]$integration.id)) { $integrations.Add($integration) }
    }

    $Target=(Resolve-Path -LiteralPath $Target).Path.TrimEnd('\'); if($Target -eq $Kit.TrimEnd('\')){Stop-Kit 'The target is the kit itself. Pass your repository.'}
    $ops=New-Object 'System.Collections.Generic.List[object]'
    Copy-TreePlan (Join-Path $Kit 'template/common/project') $Target '' $ops
    $selectedArchitectureDirs = @($ModuleSkills | ForEach-Object { $ArchitectureSkillMap[$_] })
    foreach ($integration in $integrations) {
        foreach ($skillDir in Get-ChildItem -LiteralPath $Source -Directory) {
            if ($ArchitectureSkillMap.Values -contains $skillDir.Name -and $selectedArchitectureDirs -notcontains $skillDir.Name) { continue }
            Copy-TreePlan $skillDir.FullName $Target "$($integration.projectSkillsDir)/$($skillDir.Name)" $ops
        }
        $overlay = Join-Path $Kit "template/integrations/$($integration.id)"
        $instructionSource = Get-ChildItem $overlay -File | Where-Object { $_.Name -ne '.manifest.json' } | Select-Object -First 1
        if (-not $instructionSource) { Stop-Kit "Instruction overlay missing for integration $($integration.id)." }
        $ops.Add([pscustomobject]@{Source=$instructionSource.FullName;Relative=$integration.instructionFile;Destination=(Join-Path $Target $integration.instructionFile)})
    }
    foreach ($module in $ProjectModules) {
        if ($module -eq 'ci') {
            $ciSource = Join-Path $Kit 'template/optional/ci/.github/workflows/ci.yml'
            $ciRelative = '.github/workflows/ci.yml'
            $ops.Add([pscustomobject]@{Source=$ciSource;Relative=$ciRelative;Destination=(Join-Path $Target $ciRelative)})
        } else { Copy-TreePlan (Join-Path $Kit "template/optional/$module") $Target '' $ops }
    }

    $integrationRecords = @($integrations | ForEach-Object { [ordered]@{id=$_.id;skillsDir=$_.projectSkillsDir;instructionFile=$_.instructionFile;invocation=$_.invocation} })
    $primary = $integrations[0]
    $specKitScript = switch ($ScriptFamily) { 'powershell' { 'ps' } 'bash' { 'sh' } default { $ScriptFamily } }
    $baseIntegration = Get-Content -LiteralPath (Join-Path $Kit 'template/common/project/.specify/integration.json') -Raw -Encoding UTF8 | ConvertFrom-Json
    $baseInit = Get-Content -LiteralPath (Join-Path $Kit 'template/common/project/.specify/init-options.json') -Raw -Encoding UTF8 | ConvertFrom-Json
    $integrationSettings = [ordered]@{}
    foreach ($integration in $integrations) { $integrationSettings[$integration.id] = [ordered]@{script=$specKitScript;invoke_separator='-'} }
    $meta = [ordered]@{
        version = $baseIntegration.version
        integration_state_schema = $baseIntegration.integration_state_schema
        installed_integrations = @($integrations | ForEach-Object { $_.id })
        integration_settings = $integrationSettings
        integration = $primary.id
        default_integration = $primary.id
        sdd_flow_kit = [ordered]@{scriptFamily=$ScriptFamily;integrations=$integrationRecords}
    } | ConvertTo-Json -Depth 10
    $initOptions = [ordered]@{
        ai = $primary.id
        ai_skills = [bool]$baseInit.ai_skills
        feature_numbering = $baseInit.feature_numbering
        here = [bool]$baseInit.here
        integration = $primary.id
        integrations = @($integrations | ForEach-Object { $_.id })
        script = $specKitScript
        speckit_version = $baseInit.speckit_version
    } | ConvertTo-Json -Depth 5
    $generated=@(@{Relative='.specify/integration.json';Text=$meta},@{Relative='.specify/init-options.json';Text=$initOptions})
    $conflicts=@($ops|Where-Object{Test-Path -LiteralPath $_.Destination});$conflicts+=@($generated|Where-Object{Test-Path -LiteralPath (Join-Path $Target $_.Relative)})
    if($conflicts.Count -and -not $Force){
        if ($Json) { Write-KitResult 'conflict' 3 @() @($conflicts | ForEach-Object { $_.Relative }) $null @('Run again with -Force to replace managed content.') }
        else { [Console]::Error.WriteLine('Managed-content conflict; nothing was written. Use -Force to replace.') }
        exit 3
    }
    $planned = @($ops | ForEach-Object { [ordered]@{ action='copy'; path=$_.Relative } }) + @($generated | ForEach-Object { [ordered]@{ action='generate'; path=$_.Relative } })
    $nextSteps = @($integrations | ForEach-Object { "Run $($_.invocation) for $($_.id)." })
    if($DryRun){
        if ($Json) { Write-KitResult 'ok' 0 $planned @() $null $nextSteps }
        else { $ops|ForEach-Object{Write-Host "copy $($_.Relative)"};$generated|ForEach-Object{Write-Host "generate $($_.Relative)"} }
        exit 0
    }
    $stage=Join-Path ([IO.Path]::GetTempPath()) "sdd-stage-$PID-$([guid]::NewGuid())"
    $backup=Join-Path ([IO.Path]::GetTempPath()) "sdd-backup-$PID-$([guid]::NewGuid())"
    $appliedFiles = New-Object System.Collections.Generic.List[object]
    $createdDirs = New-Object System.Collections.Generic.List[string]
    New-Item -ItemType Directory $stage,$backup | Out-Null
    try {
        foreach($o in $ops){$s=Join-Path $stage $o.Relative;New-Item -ItemType Directory -Force (Split-Path $s)|Out-Null;Copy-Item -LiteralPath $o.Source -Destination $s}
        foreach($g in $generated){$s=Join-Path $stage $g.Relative;New-Item -ItemType Directory -Force (Split-Path $s)|Out-Null;[IO.File]::WriteAllText($s,$g.Text+"`n",$Utf8)}
        foreach($f in Get-ChildItem $stage -Recurse -File | Sort-Object FullName){
            $rel=$f.FullName.Substring($stage.Length+1);$to=Join-Path $Target $rel
            $existed=Test-Path -LiteralPath $to -PathType Leaf
            if($existed){$saved=Join-Path $backup $rel;New-Item -ItemType Directory -Force (Split-Path $saved)|Out-Null;Copy-Item -LiteralPath $to -Destination $saved}
            $appliedFiles.Add([pscustomobject]@{Destination=$to;Relative=$rel;Existed=$existed})
            $parent=Split-Path $to; $missing=@()
            while($parent -and $parent.StartsWith($Target,[StringComparison]::OrdinalIgnoreCase) -and -not (Test-Path -LiteralPath $parent)){ $missing=@($parent)+$missing; $parent=Split-Path $parent }
            foreach($dir in $missing){New-Item -ItemType Directory -Path $dir|Out-Null;$createdDirs.Add($dir)}
            Copy-Item -LiteralPath $f.FullName -Destination $to -Force
            $normalizedRel = $rel.Replace('\', '/')
            if($env:SDD_INSTALL_FAIL_ON_PATH_PREFIX -and $normalizedRel.StartsWith($env:SDD_INSTALL_FAIL_ON_PATH_PREFIX,[StringComparison]::Ordinal)){throw "simulated full-template failure at $normalizedRel"}
            if($env:SDD_INSTALL_FAIL_AFTER -and $appliedFiles.Count -ge [int]$env:SDD_INSTALL_FAIL_AFTER){throw 'simulated full-template failure'}
        }
    } catch {
        $rollbackErrors=@()
        for($i=$appliedFiles.Count-1;$i -ge 0;$i--){$a=$appliedFiles[$i];try{if($a.Existed){Copy-Item -LiteralPath (Join-Path $backup $a.Relative) -Destination $a.Destination -Force}else{Remove-Item -LiteralPath $a.Destination -Force -ErrorAction SilentlyContinue}}catch{$rollbackErrors+=$_.Exception.Message}}
        for($i=$createdDirs.Count-1;$i -ge 0;$i--){try{if((Test-Path -LiteralPath $createdDirs[$i]) -and -not (Get-ChildItem -LiteralPath $createdDirs[$i] -Force)){Remove-Item -LiteralPath $createdDirs[$i] -Force}}catch{$rollbackErrors+=$_.Exception.Message}}
        $rb=[ordered]@{attempted=$true;succeeded=($rollbackErrors.Count -eq 0);errors=$rollbackErrors}
        if($Json){Write-KitResult 'error' 5 $planned @() $rb @()}else{[Console]::Error.WriteLine("Application failure: $($_.Exception.Message). Rollback succeeded: $($rollbackErrors.Count -eq 0)")}
        exit 5
    } finally { Remove-Item $stage,$backup -Recurse -Force -ErrorAction SilentlyContinue }
    if($Json){Write-KitResult 'ok' 0 $planned @() ([ordered]@{attempted=$false;succeeded=$true;errors=@()}) $nextSteps}
    else { Write-Host "Installed full kit for $((@($integrations | ForEach-Object id)) -join ', ') at $Target."; $nextSteps | ForEach-Object { Write-Host $_ } }
    exit 0
}
# ---------------------------------------------------------------- inputs
if ($ListIntegrations) { $Registry.integrations | ForEach-Object { Write-Host "$($_.id): full=$($_.full) skills=$($_.skills)" }; exit 0 }
if ($Template) { Confirm-NodeForFullInstall $false; Resolve-ArchitectureSkills $false; Resolve-ProjectModules $false; Install-Template $Project }
if (-not (Test-Path -LiteralPath $Source -PathType Container)) { Stop-Kit "Skills not found at $Source. Run this script from a full copy of the kit." }
$needAsk = ($Agent.Count -eq 0) -or ((-not $User) -and (-not $Project))
$onlySkillsInteractive = $false
if ($needAsk) {
    if (-not (Test-Interactive)) { Stop-Kit 'Not a terminal: pass -Agent and -Project <dir> (or -User). Use -ModuleSkills for the standard selection or -Skills for a custom list.' }
    Write-Host 'sdd-flow-kit: install into your own repository'
    if ((-not $User) -and $Agent.Count -eq 0 -and $Skills.Count -eq 0) {
        $what = Select-One 'What do you want to install?' @('only skills', 'the whole kit (spec-kit, skills, hooks, config)')
        if ($what -eq 0) { $onlySkillsInteractive = $true }
        if ($what -eq 1) {
            if (-not $Project) {
                $here = (Get-Location).Path
                $where = Select-One 'Into which repository?' @("this folder ($here)", 'another folder')
                $Project = if ($where -eq 0) { $here } else { Read-Host 'Folder of the repository' }
            }
            if ($Agent.Count -eq 0) {
                $pickedAgents = Select-Multi 'Which agents should the full kit configure?' $AllAgents @('claude')
                if ($pickedAgents.Count -eq 0) { Stop-Kit 'No agent selected.' 1 }
                $Agent = @($pickedAgents)
            }
            Confirm-NodeForFullInstall $true
            Resolve-ArchitectureSkills $true
            Resolve-ProjectModules $true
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
        Resolve-ArchitectureSkills $onlySkillsInteractive
        $Skills = @('clean-code', 'code-analyze', 'flow-walkthrough') + @($ModuleSkills | ForEach-Object { $ArchitectureSkillMap[$_] })
    }
}

if ($Agent.Count -eq 0) { $Agent = @('claude') }
if ($Skills.Count -eq 0) {
    Resolve-ArchitectureSkills $false
    $Skills = @('clean-code', 'code-analyze', 'flow-walkthrough') + @($ModuleSkills | ForEach-Object { $ArchitectureSkillMap[$_] })
}
$Skills = @($Skills | ForEach-Object { $_ -split ',' } | Where-Object { $_.Trim() } | ForEach-Object { if ($_.Trim() -eq 'modulos-backend') { 'backend-modules' } else { $_.Trim() } })
# Module skills and code-analyze use clean-code as their only skill baseline.
$linksToCleanCode = @($Skills | Where-Object { @('backend-modules', 'frontend-modules', 'mobile-modules', 'code-analyze') -contains $_ })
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
    if ($bad) {
        if ($Json) { Write-KitResult 'drift' 4 @() @() $null @('Reinstall managed skills to repair drift.') }
        exit 4
    }
    if ($Json) { Write-KitResult 'ok' 0 @() @() $null @('Managed content matches the kit.') }
    else { Write-Host "OK: $($Skills -join ', ') match the kit ($($Agents -join ', '))." }
    exit 0
}

if ($DryRun) {
    $dryOps=@(foreach ($t in $targets) { foreach ($s in $Skills) { [ordered]@{ target=$t.Root; skill=$s; action=$t.Plan[$s].Action } } })
    if ($Json) { Write-KitResult 'ok' 0 $dryOps @() $null @('Run without -DryRun to apply the plan.') }
    else { foreach ($op in $dryOps) { Write-Host "$($op.target): $($op.skill) -> $($op.action)" } }
    exit 0
}

$conflicts = @(foreach ($t in $targets) { foreach ($s in $Skills) { if ($t.Plan[$s].Action -eq 'conflict') { Join-Path $t.Root $s } } })
if ($conflicts.Count -gt 0 -and -not $Force) {
    if ($Json) { Write-KitResult 'conflict' 3 @() $conflicts $null @('Review local edits or run again with -Force.') }
    else {
        [Console]::Error.WriteLine('Conflict: these skills differ from what the kit installed (edited, or no manifest). Nothing was written. Review them, or run again with -Force:')
        $conflicts | ForEach-Object { [Console]::Error.WriteLine("  $_") }
    }
    exit 3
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
            if (-not $Json) { Write-Host "$($t.Agents[0]): $s $($p.Action)" }
        }
        Write-Manifest $mp $t.Agents[0] $t.Agents $Commit $Dirty $entries
    }
} catch {
    $rollbackErrors=@()
    try { Undo-All } catch { $rollbackErrors += $_.Exception.Message }
    $rb=[ordered]@{attempted=$true;succeeded=($rollbackErrors.Count -eq 0);errors=$rollbackErrors}
    if($Json){Write-KitResult 'error' 5 @() @() $rb @()}else{[Console]::Error.WriteLine("Install failed and was rolled back: $($_.Exception.Message)")}
    exit 5
}
foreach ($t in $targets) { foreach ($d in @((Join-Path $t.Root ".sdd-stage-$stamp"), (Join-Path $t.Root ".sdd-backup-$stamp"))) { if (Test-Path -LiteralPath $d) { Remove-Item -LiteralPath $d -Recurse -Force } } }
if($Json){
    $doneOps=@(foreach($t in $targets){foreach($s in $Skills){[ordered]@{target=$t.Root;skill=$s;action=$t.Plan[$s].Action}}})
    Write-KitResult 'ok' 0 $doneOps @() ([ordered]@{attempted=$false;succeeded=$true;errors=@()}) @('Start a new agent session to load the skills.')
}else{Write-Host "Done. Manifest(s) written with sourceCommit $Commit. Start a new session in your agent to load the skills."}
