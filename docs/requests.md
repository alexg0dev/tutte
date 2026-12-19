# What happens to a request

From pressing Enter to reading the answer.

1. Your message goes to the model service over HTTPS, along with the rest of the conversation and any files or screenshots you attached.
2. Tutte adds its own instructions (how to use the tools, how to answer) and settings like context size and reasoning depth.
3. The request is sent to the model. Nothing identifying you is attached: no account ID, name or email.
4. The answer streams back to you.

## Retention and training

Every call Tutte makes to the model is routed only to endpoints with a zero-data-retention policy, with prompt logging and training switched off. That covers everything, not just your visible replies: sub-agents, conversation summaries and chat titles go out the same way, so your content never takes a side path.

We don't train any model on what you send. We don't sell it, and nobody gets it except the provider processing the request.

Tutte's service doesn't write your messages to its logs. If the model returns an error, the first 300 characters of that error message are logged so we can fix it.

## Models we don't host

Not every model in the picker runs on our servers. Grok is run by xAI, Meta's model by Meta's providers, and a few others the same way. When you pick one of those, your request goes to that company to be answered.

We don't attach anything that says who you are: no account ID, name, email or IP address, so to them it's just a request from Tutte. The message itself goes as you wrote it, so if you type your name or paste something personal, that's in there. They've committed to not keeping your prompts, not reading them and not training on them.

That's their promise, though, not something we can check from the outside. Tunny and Sprat can run on outside providers too, on the same terms, so picking them doesn't mean your prompts stay only with us.

## Where chats are kept

- **Desktop app.** The service runs on your computer and saves your chat history there, encrypted. See [encryption.md](encryption.md).
- **Signed in.** Chats are encrypted on your device before they sync. We store ciphertext.

## Not in this repository

The model service itself and its keys. This repository is the code that handles your data: what's saved on your computer, how it's encrypted, and how sync works.
