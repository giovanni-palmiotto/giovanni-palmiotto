[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$Command,
    [Parameter(ValueFromRemainingArguments)][string[]]$Arguments
)
$ErrorActionPreference = 'Stop'
$directory = & (Join-Path $PSScriptRoot 'Get-FFmpeg.ps1')
$originalPath = $env:PATH
try {
    $env:PATH = $directory + [IO.Path]::PathSeparator + $originalPath
    & $Command @Arguments
    if ($LASTEXITCODE) { exit $LASTEXITCODE }
}
finally { $env:PATH = $originalPath }
