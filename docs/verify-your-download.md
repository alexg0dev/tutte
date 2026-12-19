# Checking your download

## Why Windows warns you

Tutte's installer isn't code-signed yet. Our signing certificate is still being processed. Until it arrives, Windows SmartScreen shows "Windows protected your PC" and "Unknown publisher" for the installer. That message means the file isn't signed. It doesn't mean Windows found anything in it.

If you'd rather wait for the signed version, that's completely reasonable. Tutte updates itself, so if you install now you'll move to the signed build without reinstalling.

## Check the file is ours

Every installer is published as a release on [github.com/alexg0dev/tutte-releases](https://github.com/alexg0dev/tutte-releases/releases). Each release includes `latest.yml`, which holds the installer's SHA-512. It's the same file the app's updater checks before installing an update.

**The quick way.** Download [`verify-download.ps1`](../verify-download.ps1) and run it in PowerShell:

```powershell
powershell -ExecutionPolicy Bypass -File verify-download.ps1
```

It finds the newest `Tutte-Setup-*.exe` in your Downloads folder, fetches that version's `latest.yml` from GitHub and compares the hashes. It prints `MATCH` or `NO MATCH`. It doesn't run or change anything. Read it first; it's about 30 lines.

**By hand.**

```powershell
Get-FileHash "$env:USERPROFILE\Downloads\Tutte-Setup-0.3.11.exe"
```

Compare the result with the SHA-256 on the download page and on the GitHub release page, where GitHub shows its own digest of the uploaded file.

| Version | SHA-256 |
| --- | --- |
| 0.3.11 | `3aedbe27fecf98679f88d051d087ef3ee0aa23a53f28e1339f169f8036161296` |

## Antivirus scans

The 0.3.11 download link was scanned by [VirusTotal](https://www.virustotal.com/gui/url/f0ba03ca7d17ea85e09fca676f2a43933ec0a759ec7c0881a3fe5a3de354e411/detection) on 19 December 2026: 0 of 93 security vendors flagged it. That scan checks the link. A scan of the installer file itself will be linked here once it's done.

## Updates

The app checks the newest GitHub release in the background. Before installing an update, it checks the downloaded file against the SHA-512 in that release's `latest.yml`, and refuses it if they differ. Until the installer is signed, that check is what protects updates. Once it's signed, the updater will also refuse any update not signed by us.
