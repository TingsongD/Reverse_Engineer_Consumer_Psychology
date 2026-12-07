# Reverse Engineer Consumer Psychology

Copy-and-paste prompts that use an AI agent inside **your own accounts** to find the deals companies don't advertise: retention offers, loyalty discounts, expired promotions, unused add-ons, competitor prices. Behavioral commerce, turned around in the customer's favor.

Paste a prompt into your AI agent (ChatGPT agent or a similar browser-controlling assistant), answer its questions, and it works inside your logged-in account - reading, comparing and negotiating - while you watch. It never changes, buys or cancels anything without you typing yes. See [the safety rules](guardrails/core.md), which are part of every prompt.

## The prompts

**Phone bills**

| Prompt | Provider | Tested |
| --- | --- | --- |
| [Lower your Verizon wireless bill](prompts/phone-bills/verizon-lower-bill.md) | Verizon | not yet |

More carriers, internet providers, insurance and subscriptions follow as each prompt is tested. The machine-readable list is `dist/index.json`, rebuilt on every merge.

## Using a prompt

1. Open the prompt file and copy everything in the **The prompt** section, including the safety rules at the end.
2. Paste it into a new ChatGPT agent conversation.
3. When the agent asks, sign in to your own account yourself, in its browser. Never type a password or one-time code into the chat.
4. Read every offer before saying yes to anything.

## Contributing

Prompts get out of date as providers change their sites, so this repo lives on pull requests: new prompts, test reports, fixes. Read [CONTRIBUTING.md](CONTRIBUTING.md) first. Every pull request is checked automatically and reviewed by a maintainer, because a prompt here steers an AI agent inside someone's logged-in account. Malicious or careless prompts are a real danger, and the review exists for that reason.

## What this repo is not

- It is not for accessing anyone else's accounts or data.
- It contains no affiliate or referral links, ever. Nobody earns commission from what these prompts find.
- The prompts help you ask for deals that already exist. They do not misrepresent you, threaten a provider or automate abuse.
