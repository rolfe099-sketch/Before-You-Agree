# Release notes

## 0.7.0 · Development preview

- Flag old wording, partial matches and removed clauses when comparing a policy with an update email.
- Use a neutral AI label for language model improvement without a stated training method. Includes the original [contribution in #15](https://github.com/rolfe099-sketch/Before-You-Agree/pull/15).

- Browse 25 services on the [community dashboard](https://rolfe099-sketch.github.io/Before-You-Agree/) or in the extension. Check sources, propose corrections, translate findings, request coverage or volunteer to maintain a service.
- Six initial excerpts await independent review. Only current, reviewed findings matching the service and region can supplement page analysis. New alert preferences and on-page personalization start off. No added permissions or background requests.
- Policy Memory pairs changes to separate prices and percentages when the surrounding wording and units uniquely identify each charge. Ambiguous changes stay together.
- Includes the unreleased 0.6.1 work below.

## 0.6.1 · Unreleased

- Distinguish necessary, selected and all cookies. Explain supported Accept and Reject statements together and flag signup confirmations that use “I have read and agree”.
- Recognize more unmarked consent banners and visible controls in open shadow roots. When a visible frame title identifies cookie settings, explain that the choices inside are unread.
- Keep signup or policy information alongside cookie choices. Prioritize a billing detail on terms pages with a banner when one is available.
- Add English and Norwegian Bokmål guidance and browser regression checks. Permissions and the top-frame boundary are unchanged.

## [0.6.0](https://github.com/rolfe099-sketch/Before-You-Agree/releases/tag/v0.6.0) · December 18, 2026

Available on [Firefox Add-ons](https://addons.mozilla.org/en-US/firefox/addon/before-you-agree-eriksen-labs/) and the [Chrome Web Store](https://chromewebstore.google.com/detail/before-you-agree/cladbppeohoogdcaongdncmeogofbgfj). Both stores listed 0.6.0 on December 18. [Source and checksums](https://github.com/rolfe099-sketch/Before-You-Agree/releases/tag/v0.6.0) · [Changes since 0.5.0](https://github.com/rolfe099-sketch/Before-You-Agree/compare/d39161ed0b6fa750f9cfb3a8f07839715c571eaa...v0.6.0)

### What changed

- Explain optional cookie purposes before the user opens a policy. When a supported policy dialog appears, show its own highlights above the banner, with separate evidence for each. [Try the fictional example](docs/TESTING.md#try-the-demo-without-a-private-account).
- Rank concrete policy terms above generic mentions. Preserve the actor, exceptions and deadlines. Show [plain-language explanations](docs/PLAIN-LANGUAGE.md) for supported clauses with access to their original wording.
- Keep adjacent qualifications and cancellation deadlines with the source wording in the first summary. Detect more partner-use and backup clauses, including selected Bokmål expressions.
- Pair multiple duration edits when every surrounding clause matches uniquely. Flag a matching number in different email wording as uncertain.
- No new permissions, network access or account requirements.

### Verification

The [253 synthetic checks](docs/ACCURACY.md) passed on 0.6.0, up from 156 on the [0.5.0 source](https://github.com/rolfe099-sketch/Before-You-Agree/tree/d39161ed0b6fa750f9cfb3a8f07839715c571eaa). These examples helped tune the rules. The results measure regression behavior on those inputs only. See the [public policy comparisons](docs/POLICY-COMPARISON.md) and [summary acceptance criterion](docs/TESTING.md#summary-acceptance-criterion) for limitations and browser checks.

## 0.5.0 · Confirmed on December 17, 2026

English and Norwegian Bokmål interface catalogs, contributor checks and safer validation for website scopes and linked reviews. See the [submitted source revision](https://github.com/rolfe099-sketch/Before-You-Agree/tree/d39161ed0b6fa750f9cfb3a8f07839715c571eaa) and [reviewer instructions](docs/STORE.md).

| Store | Evidence on December 17, 2026 |
| --- | --- |
| [Firefox Add-ons](https://addons.mozilla.org/en-US/firefox/addon/before-you-agree-eriksen-labs/) | Mozilla’s public catalog lists 0.5.0 as public |
| [Chrome Web Store](https://chromewebstore.google.com/detail/before-you-agree/cladbppeohoogdcaongdncmeogofbgfj) | Public listing shows 0.5.0 and Add to Chrome |

See the [release decisions](docs/DECISIONS.md) for the publication history.
