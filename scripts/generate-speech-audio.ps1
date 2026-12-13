param(
  [string]$QueuePath = (Join-Path $env:TEMP 'nusakata-speech-generation-queue.json'),
  [string]$OutputDirectory = (Join-Path $PSScriptRoot '..\public\audio'),
  [string]$VoiceName = 'Microsoft Andika',
  [int]$SpeechRate = -1
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech

$ffmpeg = Get-Command ffmpeg -ErrorAction Stop
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
$voice = $synth.GetInstalledVoices() |
  Where-Object { $_.VoiceInfo.Name -eq $VoiceName -and $_.VoiceInfo.Culture.Name -like 'id-*' } |
  Select-Object -First 1

if (-not $voice) {
  $available = ($synth.GetInstalledVoices() | ForEach-Object { "$($_.VoiceInfo.Name) ($($_.VoiceInfo.Culture.Name))" }) -join ', '
  throw "Suara Bahasa Indonesia '$VoiceName' tidak ditemukan. Suara tersedia: $available"
}

$synth.SelectVoice($voice.VoiceInfo.Name)
$synth.Rate = [Math]::Clamp($SpeechRate, -10, 10)
$synth.Volume = 100
$items = Get-Content -LiteralPath $QueuePath -Raw | ConvertFrom-Json
$tempDirectory = Join-Path $env:TEMP 'nusakata-speech-wav'
New-Item -ItemType Directory -Force -Path $OutputDirectory, $tempDirectory | Out-Null
$letterNames = @{
  A = 'a'; B = 'be'; C = 'ce'; D = 'de'; E = 'e'; F = 'ef'; G = 'ge'; H = 'ha';
  I = 'i'; J = 'je'; K = 'ka'; L = 'el'; M = 'em'; N = 'en'; O = 'o'; P = 'pe';
  Q = 'ki'; R = 'er'; S = 'es'; T = 'te'; U = 'u'; V = 've'; W = 'we'; X = 'eks'; Y = 'ye'; Z = 'zet'
}
$numberNames = @('nol','satu','dua','tiga','empat','lima','enam','tujuh','delapan','sembilan','sepuluh','sebelas','dua belas','tiga belas','empat belas','lima belas','enam belas','tujuh belas','delapan belas','sembilan belas','dua puluh')
function Convert-AnswerPronunciation([string]$Text) {
  $result = [regex]::Replace($Text, '\b[A-Z]\b', { param($m) $letterNames[$m.Value] })
  if ($result -match '^\d+$') {
    $number = [int]$result
    if ($number -lt $numberNames.Count) { return $numberNames[$number] }
    if ($number -lt 100) {
      $tens = [int][Math]::Floor($number / 10)
      $units = $number % 10
      if ($units -eq 0) { return "$($numberNames[$tens]) puluh" }
      return "$($numberNames[$tens]) puluh $($numberNames[$units])"
    }
  }
  return $result
}

try {
  $total = $items.Count
  for ($i = 0; $i -lt $total; $i++) {
    $item = $items[$i]
    $target = Join-Path $OutputDirectory $item.file
    if (Test-Path -LiteralPath $target) { continue }

    $spoken = Convert-AnswerPronunciation ([string]$item.phrase)
    $wav = Join-Path $tempDirectory "$($item.file).wav"
    $synth.SetOutputToWaveFile($wav)
    $synth.Speak($spoken)
    $synth.SetOutputToNull()

    $process = [System.Diagnostics.Process]::new()
    $process.StartInfo = [System.Diagnostics.ProcessStartInfo]::new()
    $process.StartInfo.FileName = $ffmpeg.Source
    $process.StartInfo.UseShellExecute = $false
    $process.StartInfo.CreateNoWindow = $true
    foreach ($argument in @('-y','-v','error','-i',$wav,'-codec:a','libmp3lame','-b:a','40k','-ac','1','-ar','22050',$target)) {
      [void]$process.StartInfo.ArgumentList.Add($argument)
    }
    [void]$process.Start()
    $process.WaitForExit()
    Remove-Item -LiteralPath $wav -Force
    if ($process.ExitCode -ne 0) { throw "ffmpeg gagal membuat audio untuk: $($item.phrase)" }

    if (($i + 1) % 25 -eq 0 -or $i + 1 -eq $total) {
      Write-Progress -Activity 'Membuat suara Bahasa Indonesia' -Status "$($i + 1) dari $total" -PercentComplete ((100 * ($i + 1)) / [Math]::Max($total, 1))
      Write-Host "Audio siap: $($i + 1)/$total"
    }
  }
} finally {
  $synth.Dispose()
}

$totalBytes = (Get-ChildItem -LiteralPath $OutputDirectory -Filter '*.mp3' | Measure-Object -Property Length -Sum).Sum
Write-Host "Selesai. Ukuran seluruh audio: $([Math]::Round($totalBytes / 1MB, 2)) MB"
