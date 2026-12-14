<#
  Pubblica una nuova versione di IronLog (come per l'app Finanza).

  Uso (dalla cartella del progetto, dopo aver fatto commit delle modifiche):
    .\rilascia.ps1 -Versione 1.1 -Novita "Nuova scheda di gennaio. Timer piu' preciso."

  Cosa fa:
    1. crea il tag v<Versione> con le novita' come messaggio e lo invia a GitHub insieme a main;
    2. GitHub compila l'APK firmato e crea la Release "IronLog <Versione>" con IronLog.apk e le novita';
    3. il sito viene ripubblicato e mostra il nuovo numero in Impostazioni > Novita' e versioni;
    4. l'APK viene copiato in APK\IronLog.apk (cartella su Google Drive).
#>
param(
  [Parameter(Mandatory = $true)][string]$Versione,
  [Parameter(Mandatory = $true)][string]$Novita
)
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot

if ($Versione -notmatch '^\d+\.\d+(\.\d+)?$') { throw "Versione non valida: usa il formato 1.1 o 1.1.2" }
$tag = "v$Versione"

if (git status --porcelain) { throw "Ci sono modifiche non salvate: fai prima commit (git add -A; git commit -m '...')." }
if (git tag -l $tag) { throw "Il tag $tag esiste gia'." }
$branch = git rev-parse --abbrev-ref HEAD
if ($branch -ne 'main') { throw "Sei sul branch '$branch': i rilasci partono da main." }

# Messaggio del tag in UTF-8 (accenti compresi) = testo delle novita' nella Release
$msgFile = Join-Path $env:TEMP "ironlog-tag-$Versione.txt"
[IO.File]::WriteAllText($msgFile, $Novita, (New-Object Text.UTF8Encoding($false)))
git tag -a $tag -F $msgFile
Remove-Item $msgFile
git push --atomic origin main $tag
if ($LASTEXITCODE -ne 0) { git tag -d $tag | Out-Null; throw "Push non riuscito: tag $tag rimosso in locale." }

Write-Host "Attendo la compilazione dell'APK su GitHub..."
$runId = $null
for ($i = 0; $i -lt 30 -and -not $runId; $i++) {
  Start-Sleep -Seconds 5
  $runId = gh run list --workflow android.yml --branch $tag --limit 1 --json databaseId --jq '.[0].databaseId'
}
if (-not $runId) { throw "Compilazione non trovata: controlla la scheda Actions su GitHub." }
gh run watch $runId --exit-status --interval 15 | Out-Null
if ($LASTEXITCODE -ne 0) { throw "Compilazione fallita: gh run view $runId --log-failed" }

New-Item -ItemType Directory -Force -Path (Join-Path $PSScriptRoot 'APK') | Out-Null
gh release download $tag --pattern IronLog.apk --dir (Join-Path $PSScriptRoot 'APK') --clobber
Write-Host ""
Write-Host "IronLog $Versione pubblicata:"
Write-Host "  Release: https://github.com/raffanav2-del/ironlog/releases/tag/$tag"
Write-Host "  APK su Drive: $(Join-Path $PSScriptRoot 'APK\IronLog.apk')"
