[CmdletBinding()]
param([Parameter(Mandatory)][string]$Solution)

$ErrorActionPreference = 'Stop'
$file = Get-Item -LiteralPath $Solution
$root = $file.DirectoryName
$product = $file.BaseName
if ($file.Extension -cne '.slnx' -or !(Test-Path -LiteralPath (Join-Path $root '.git'))) {
    throw 'Choose the .slnx file at the repository root.'
}

# Use Git's exact spelling even when the filesystem ignores case.
$paths = @(git -C $root ls-files --cached --others --exclude-standard -- '*.csproj' '*.slnx' 'global.json' 'Directory.Build.props')
if ($LASTEXITCODE) { throw "Cannot read the project list in $root." }
foreach ($required in $file.Name, 'global.json', 'Directory.Build.props') {
    if ($required -cnotin $paths -or !(Test-Path -LiteralPath (Join-Path $root $required) -PathType Leaf)) {
        throw "Missing $required at the repository root."
    }
}

[xml]$xml = Get-Content -Raw -LiteralPath $file.FullName
$projects = @($xml.SelectNodes('/Solution//Project'))
if (!$projects.Count) { throw "No projects in $Solution." }
$listed = [Collections.Generic.HashSet[string]]::new([StringComparer]::Ordinal)
foreach ($node in $projects) {
    $path = $node.GetAttribute('Path').Replace('\', '/')
    $name = [IO.Path]::GetFileNameWithoutExtension($path)
    if (!$listed.Add($path)) { throw "Duplicate project entry $path." }
    if ($path -cne "$name/$name.csproj" -or !$name.StartsWith("$product.", [StringComparison]::Ordinal)) {
        throw "Expected $product.<Role>/$product.<Role>.csproj at the repository root. Found $path."
    }
    if ($path -cnotin $paths -or !(Test-Path -LiteralPath (Join-Path $root $path) -PathType Leaf)) {
        throw "Missing project or inconsistent capitalization in $path."
    }
    $role = $name.Substring($product.Length + 1)
    if ($role -cnotmatch '^[A-Z][A-Za-z0-9]*(\.[A-Z][A-Za-z0-9]*)*$' -or
        $role -match '(^|\.)Core(\.|$)' -or $role -cmatch '(^|\.)Ai(\.|$)' -or
        $role -match '^(Web|Desktop|Components)(\.|$)' -or
        ($role -match '^Ui\.' -and $role -cnotmatch '^Ui\.(Web|Desktop|Components)(\.Tests)?$')) {
        throw "Review $name against the .NET naming guide. Use Domain, AI and Ui.<Host>."
    }
    $isTest = $role -cmatch '(^|\.)Tests$'
    $inTests = $node.ParentNode.LocalName -ceq 'Folder' -and $node.ParentNode.GetAttribute('Name') -ceq '/Tests/'
    if ($isTest -ne $inTests) { throw "Only .Tests projects belong in the virtual /Tests/ folder. Check $path." }
}
foreach ($path in $paths) {
    if ($path -like '*.csproj' -and !$listed.Contains($path) -and (Test-Path -LiteralPath (Join-Path $root $path) -PathType Leaf)) {
        throw "Project $path is missing from $Solution."
    }
}
Write-Host "$product layout verified for $($projects.Count) projects."
