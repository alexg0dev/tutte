# Tutte: how your data is handled

Tutte is a workspace for reverse engineering and building software. This repository is the part of it that touches your data, published so you can check what we say against the code.

It's source-available, not open source. See [License](#license).

## A note from Sandro

Hey, it's Sandro, I'm the main dev at Tutte. I know it's a big ask to install something from a small team you've never heard of, and I'd be careful too, so I've put the bits that deal with your data here where you can read them yourself. Your chats are encrypted on your own machine before anything gets synced, which means we only ever store stuff we can't read, and we don't use anything you send to train models. The installer isn't signed yet because we're still waiting on the certificate, so Windows will moan at you, and if you want to hold off until that's sorted I get it. If you spot anything in here that doesn't match what we say, open an issue and I'll sort it.

## The short version

- Requests to the model carry your conversation and files, never your account ID, name or email.
- Every request is routed only to endpoints with a zero-data-retention policy, with logging and training off.
- We don't train any model on what you send.
- Chat history on your computer is encrypted with AES-256-GCM, under a key tied to your Windows account.
- Synced chats are encrypted on your device before upload. We store ciphertext.
- Everything the Windows app saves on your computer is encrypted: chats, tasks in progress, memory, your GitHub token, plugin settings, saved findings. Here's [the full list](docs/on-your-computer.md).
- A task Tutte is working on is saved encrypted as it goes, so a restart doesn't lose it.
- Replies are filtered so the model can't recite its instructions or name the systems behind it.
- Every installer is on GitHub with its hash, and you can [check yours in one command](docs/verify-your-download.md).

The details, including where each of these stops, are in [docs/requests.md](docs/requests.md), [docs/encryption.md](docs/encryption.md) and [docs/on-your-computer.md](docs/on-your-computer.md).

## What's here

| File | |
| --- | --- |
| [`chat-crypto.js`](chat-crypto.js) | Encrypts chat history saved on your computer (desktop app). |
| [`cloud-chats.js`](cloud-chats.js) | Encrypts chats on your device before they sync, and handles the key. |
| [`run-journal.js`](run-journal.js) | Saves a task in progress, encrypted, so it survives a restart (desktop app). |
| [`redact.js`](redact.js) | Filters the model's output before it's shown to you. |
| [`verify-download.ps1`](verify-download.ps1) | Checks your installer is byte for byte the one we published. |
| [`test/`](test) | Tests you can run with Node 20 or newer. |

## Check your download

The installer isn't code-signed yet (our certificate is still being processed), so Windows will warn you before it runs. If you'd rather not trust it until then, we don't blame you. [docs/verify-your-download.md](docs/verify-your-download.md) shows how to confirm your copy is exactly the one we published, with its hash and VirusTotal scan.

## What isn't

The model service, its configuration, prompts and keys. Tunny and Sprat may run on our own servers or on third-party inference providers, and we don't publish which providers or base models are involved. [docs/requests.md](docs/requests.md) covers what that means for your data. In short, nothing above changes.

## Found a problem?

See [SECURITY.md](SECURITY.md).

## License

Published so you can read and verify it, nothing more. You may not copy, modify, redistribute or use this code, commercially or otherwise. All rights reserved, see [LICENSE](LICENSE).

© 2026 Prismwell
