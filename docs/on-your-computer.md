# What the Windows app keeps on your computer

Everything here stays on your PC. None of it is uploaded unless you turn on sync, and synced chats are encrypted before they leave (see [encryption.md](encryption.md)).

"Encrypted" below means AES-256-GCM under the key in `%LOCALAPPDATA%\Tutte\keys\chats.key`, which Windows DPAPI locks to your Windows account on that machine ([`chat-crypto.js`](../chat-crypto.js)). Copied to another PC, or opened by another Windows user, these files can't be read.

| What | Where | Encrypted |
| --- | --- | --- |
| Your chats | `%LOCALAPPDATA%\Aurinth\workspace\chats\` | Yes |
| A task that's still running | `...\chats\running\*.run`, deleted when the task ends ([`run-journal.js`](../run-journal.js)) | Yes |
| What Tutte remembers about you, if you turn memory on | `%LOCALAPPDATA%\Aurinth\memory.json` | Yes |
| Your GitHub token, if you connect GitHub | `%LOCALAPPDATA%\Aurinth\github-auth.json` | Yes |
| Your project list | `%LOCALAPPDATA%\Aurinth\workspace\projects.json` | Yes |
| Plugin (MCP) server settings, which can hold their own keys | `%LOCALAPPDATA%\Aurinth\mcp-servers.json` | Yes |
| Findings, pins and media you save | `%LOCALAPPDATA%\Aurinth\private.json` | Yes |
| The encryption key itself | `%LOCALAPPDATA%\Tutte\keys\chats.key` | Wrapped by Windows DPAPI |
| Tools Tutte sets up (Ghidra, Java, x64dbg) | `%LOCALAPPDATA%\Aurinth\tools\` | No: they're public downloads, checked against each project's published SHA-256 |
| Files the agent writes in your project folders | Wherever you pointed it | No: they're your files, saved as normal files you can open |

Files from older versions that were saved as plain text are encrypted the next time Tutte starts.

## A task survives a restart

While Tutte works on something, it saves the task every few seconds to an encrypted file next to your chats: what it said, the steps and the work so far. If Tutte, Windows or the power goes off mid-task, the next start puts it back in its chat so you can say "continue". When a task finishes, its file is deleted. [`run-journal.js`](../run-journal.js) is the code; `node test/run-journal.test.js` checks the file on disk is ciphertext and that a cut-off task comes back once.

## Removing everything

1. Uninstall Tutte from Settings > Apps.
2. Delete `%LOCALAPPDATA%\Aurinth` and `%LOCALAPPDATA%\Tutte`.

Deleting the key alone makes every encrypted file above unreadable, by anyone, for good.

## Where this stops

Encryption at rest protects your data if the disk, a backup or the folder is copied somewhere. It doesn't protect against malware already running as you: that can ask Windows to unlock the key just as Tutte does. Keep your PC's own protections on.
