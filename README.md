<p align="center"><img src="extension/icons/128.png" width="76" alt=""></p>

# Before You Agree

**An update email says the policy changed. Did it mention that 30 days became 365?**

Before You Agree explains cookie choices and signup terms in Firefox and Chrome. Save a policy and compare the next version with an update email. Analysis runs on your device. No account, tracking or remote AI.

**[Try the comparison in your browser](https://rolfe099-sketch.github.io/Before-You-Agree/demo/)** · [Check one public clause](https://rolfe099-sketch.github.io/Before-You-Agree/services/netflix/) · [Contribute](CONTRIBUTING.md)

In the [billing demo](https://rolfe099-sketch.github.io/Before-You-Agree/demo/#billing), the email mentions a price increase. Can you spot the fee change it leaves out? The demo uses fictional policies and the extension’s comparison code. No installation or personal text needed.

[![Install Before You Agree v0.7.0 from Firefox Add-ons](docs/install-firefox.svg)](https://addons.mozilla.org/en-US/firefox/addon/before-you-agree-eriksen-labs/) [![Install Before You Agree v0.6.0 from the Chrome Web Store](docs/install-chrome.svg)](https://chromewebstore.google.com/detail/before-you-agree/cladbppeohoogdcaongdncmeogofbgfj)

**[What’s new in v0.7.0](https://github.com/rolfe099-sketch/Before-You-Agree/releases/tag/v0.7.0)** · [First install](#first-install) · [Local tests](docs/TESTING.md) · [Development build](#install-a-development-build)

[![Checks](https://github.com/rolfe099-sketch/Before-You-Agree/actions/workflows/check.yml/badge.svg)](https://github.com/rolfe099-sketch/Before-You-Agree/actions/workflows/check.yml)
[![License MPL 2.0](https://img.shields.io/badge/license-MPL%202.0-146958)](LICENSE)
[![Privacy notice](https://img.shields.io/badge/privacy-local%20analysis-146958)](PRIVACY.md)
[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-FFDD00?logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/endoftheend)

[Permissions](docs/ARCHITECTURE.md#permissions) · [Privacy](PRIVACY.md) · [Security](SECURITY.md) · [Roadmap](docs/ROADMAP.md) · [Contribute](CONTRIBUTING.md)

## Help check a policy

[Browse the community dashboard](https://rolfe099-sketch.github.io/Before-You-Agree/) · [Check the Netflix example](https://rolfe099-sketch.github.io/Before-You-Agree/services/netflix/) · [How review works](community/README.md)

[Pick a no-code review](https://github.com/rolfe099-sketch/Before-You-Agree/issues?q=is%3Aissue+is%3Aopen+label%3A%22policy+review%22). Each task asks one question and links to a public policy and a proposed explanation. Read the surrounding paragraphs. If something is missing, tell us on the issue. If you independently checked the whole finding, use **Files changed → Review changes** on the linked pull request. GitHub posts are public. Keep personal information and saved agreements out of drafts.

Version 0.7.0 includes an offline directory of 25 services. The first six findings are awaiting independent review. Pending and expired findings stay out of automatic summaries. Reviewers can [opt in to directory credit](community/README.md#help-without-writing-code).

## See the summary where you decide

Our [acceptance criterion](docs/TESTING.md#summary-acceptance-criterion) asks whether the first view tells you what you would agree to, what else you can do and what remains unknown. Please [report a miss](docs/RESEARCH.md) if a summary only repeats the page.

Choose **Privacy → Selected websites** to enable a site, then reload its tab. A dismissible card appears beside supported signup forms and cookie banners, including dialogs that open after the page loads. Expand the wording to check the source. The site’s buttons remain yours to press.

![A fictional signup page with a local summary of age confirmation, linked agreements and a marketing opt-out](docs/inline.png)

The first card uses visible wording. **Review linked agreements** requests eligible public documents from that same origin, without sending credentials or following redirects. The site sees those requests. The card counts successful reads and flags skipped documents. Check the [combined results](docs/linked.png) before choosing whether to save anything.

## First install

Install from [Firefox Add-ons](https://addons.mozilla.org/en-US/firefox/addon/before-you-agree-eriksen-labs/) or the [Chrome Web Store](https://chromewebstore.google.com/detail/before-you-agree/cladbppeohoogdcaongdncmeogofbgfj) for automatic updates. On December 21, 2026, Firefox listed **v0.7.0** and Chrome listed **v0.6.0**. Chrome users can [browse the community directory online](https://rolfe099-sketch.github.io/Before-You-Agree/).

Start with the toolbar to review a page, or choose **Privacy → Selected websites** for automatic summaries.

A short welcome opens once on installation. **Skip setup** goes straight to Policy Memory and discards draft stars. Any website permission you already approved remains active. Existing users can reopen the guide from **Settings → Revisit setup**.

- All 15 topics are checked on each review. Stars move matching topics to the top. No topics are starred initially.
- **Star 4 suggested topics** adds AI training, data sharing, retention and deletion, and subscription renewal and cancellation. You can change or clear these priorities at any time.
- **On demand** is the default. Use the toolbar when you need a review. Pasting text needs no website access.
- **Selected websites** asks only for the protocol and hostname you confirm. For example, granting `https://example.org` covers every path and port there. It excludes HTTP and other subdomains.
- **Everywhere** requests access across HTTP and HTTPS websites. Enable it only if you want automatic checks across the web.

### Before you install

The three built-in permissions are **activeTab** to read the current tab when you invoke the extension, **scripting** to run the scanner and show the card, and **storage** to remember setup, priorities and saved copies. There are no required website permissions. Persistent website access can expose private page content and entered data. The scanner skips input values.

Open the [Privacy dashboard](docs/privacy.png) from the toolbar to check actual browser grants and saved data. Selecting a mode previews the scope. Use the separate request or removal button to apply a change. Site changes apply immediately, independently of setup. To switch from Everywhere to individual sites, revoke broad access first.

The interface follows your system appearance and bundles IBM Plex Sans locally. Dates use your browser locale. English and Norwegian Bokmål interface catalogs are included. Quoted text stays in its original language.

![The welcome guide with the three ways to review an agreement](docs/welcome.png)

[Access choices](docs/access.png) · [Cookie popup](docs/popup.png) · [Settings in light mode](docs/settings.png) · [Settings in dark mode](docs/settings-dark.png)

## The email says “We’ve updated our policy.” What changed?

Suppose a service says it updated its AI training policy. You saved its previous wording. The new version also changes how long it keeps your data after deletion.

| Previous wording | Updated wording | What the extension finds |
| --- | --- | --- |
| We retain account data for **30 days** after deletion. | We retain account data for **365 days** after deletion. | The time period changed. No retention keywords found in the pasted announcement. |
| No matching clause | We may use public posts to train our AI models. | New AI wording. Related keywords appear in the announcement. |

Try the [subscription example](https://rolfe099-sketch.github.io/Before-You-Agree/demo/#billing). The fictional email includes the monthly price and leaves out the processing fee increase. Select **Include exact policy wording** to see how the comparison changes.

[![Fictional policy comparison showing a change from 30 to 365 days](website/demo/preview.png)](https://rolfe099-sketch.github.io/Before-You-Agree/demo/)

<details>
<summary>See the comparison screen from the browser test</summary>

![Policy Memory showing the new retention period and AI training clause in the local demo](docs/comparison.png)

</details>

## How to use it

1. **At signup**, read the on-page card or open the toolbar. Check for a selected marketing box. Review eligible links together and open the rest separately.
2. **At a cookie banner**, review the visible accept, decline and settings wording. Missing explanations are flagged. The extension never clicks a choice or verifies whether tracking stopped.
3. **In a policy**, look for [plain-language summaries](docs/PLAIN-LANGUAGE.md) marked **In short**. A blue note explains a term alongside the original wording. Use **View source wording** to inspect the passage. Select **Review & compare** for the full extracted text. Star topics in Settings to bring them to the top. If detection fails, use **Paste text**.
4. **Before leaving**, inspect **Source text**, then **Save copy**. A save records the wording you reviewed. Use **Edit decision** on a saved copy to record your own acceptance, decline, date or choices. These notes are self-reported.
5. **When terms change**, review the new policy. Policy Memory suggests a previous copy matching site, type and source path fingerprint. For pasted and older copies, choose the baseline manually under **Changes**. Open **Check an update email** and paste the relevant announcement. The extension has no inbox access.

## Install a development build

The [v0.7.0 release](https://github.com/rolfe099-sketch/Before-You-Agree/releases/tag/v0.7.0) includes the source archive, unsigned browser ZIPs and SHA-256 checksums. To reproduce that release, extract `before-you-agree-0.7.0-source.zip` and run `python scripts/build.py` from the extracted directory. Compare the printed hashes with `SHA256SUMS.txt`. The commands below build the current development branch.

You need Git and Python 3.10 or newer. No package installation or API key is required. Downloading and extracting the [repository ZIP](https://github.com/rolfe099-sketch/Before-You-Agree/archive/refs/heads/main.zip) also works.

```sh
git clone https://github.com/rolfe099-sketch/Before-You-Agree.git
cd Before-You-Agree
python scripts/build.py
```

Use `python3` if that is your Python command. The script writes both unpacked folders and unsigned ZIPs under `build/` and prints the ZIPs’ SHA-256 digests.

| Desktop browser | Load locally |
| --- | --- |
| Chrome 120+ | Open `chrome://extensions`, enable **Developer mode**, choose **Load unpacked**, then select `build/chrome`. |
| Firefox 142+ | Open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on** and select `build/firefox/manifest.json`. A temporary installation ends on restart. |

Pin the icon for quick access. Use a test profile and fictional documents while evaluating the preview. Store backups separately if needed. Export files are plain JSON and importing them is not yet supported.

**Upgrading from a previous preview?** Rebuild in the same folder and use Reload on the existing extension in your browser’s extensions page. Keep the existing installation to preserve local copies. Existing all-site access remains active if previously granted and registered. Check **Privacy** and refresh open sites.

## What you can verify

- **Local analysis.** Inspect the [matching rules](extension/engine.js), [page scanner](extension/scan.js), [storage code](extension/reader.js) and [manifest](extension/manifest.json). The browser grants temporary access when you invoke the extension. Optional on-page summaries require broader website access.
- **User-controlled history.** Only an explicit save adds a policy to local storage. You can inspect, export or delete copies. Storage has no extra encryption. [Read the privacy notice](PRIVACY.md).
- **Reproducible packages.** Review the [build script](scripts/build.py), [automated checks](.github/workflows/check.yml) and [browser test scope](docs/TESTING.md). No independent audit or accuracy certification has been performed.

[Release notes](CHANGELOG.md) · [Synthetic checks](docs/ACCURACY.md) · [Public policy results](docs/POLICY-COMPARISON.md) · [Help test the extension](docs/RESEARCH.md) · [Decision log](docs/DECISIONS.md)

## Limitations

Local rules select passages for 15 topics and paraphrase a limited set of common statements. Some findings show only the source wording. It can miss an exception, a synonym, collapsed content or an embedded banner. English is the primary language and some Norwegian wording is recognized. Email checks compare wording, topic keywords and selected figures, so a match does not establish full disclosure. Read the original before making a decision. This tool cannot provide legal advice.

Automatic policy monitoring, inbox integrations, semantic questions and answers, verified opt-out links and verification of actual tracking are on the [roadmap](docs/ROADMAP.md).

## Help translate

[Translate in your browser](TRANSLATING.md) · [Language progress](docs/LANGUAGES.md) · [Contributors](CONTRIBUTORS.md) · [Community guidelines](CODE_OF_CONDUCT.md)

Contribute one phrase or a whole screen through a pull request. No local installation is required. Each contribution gets automated catalog and placeholder checks. We review policy analysis rules separately from interface translations.

## Contact Eriksen Labs

[Support](mailto:support@eriksenlabs.com) · [Privacy](mailto:privacy@eriksenlabs.com) · [Security](mailto:security@eriksenlabs.com) · [Report privately](https://github.com/rolfe099-sketch/Before-You-Agree/security/advisories/new) · [Discussions](https://github.com/rolfe099-sketch/Before-You-Agree/discussions)

Use [fictional examples](SUPPORT.md) when asking for help. Never post a real agreement, email, personal screenshot or Policy Memory export.

## Help make the fine print easier to read

[Report a detection problem](https://github.com/rolfe099-sketch/Before-You-Agree/issues/new/choose) using a fictional example, [contribute a rule](CONTRIBUTING.md) or [buy the maintainer a coffee](https://buymeacoffee.com/endoftheend). Donations are optional and unlock no features.

Extension code is licensed under the [Mozilla Public License 2.0](LICENSE). The extension bundles [IBM Plex Sans](https://www.ibm.com/plex/) under its [SIL Open Font License 1.1](extension/fonts/OFL.txt). The public and offline directories bundle [Source Sans 3](https://github.com/adobe-fonts/source-sans) under its [SIL Open Font License 1.1](website/OFL.txt).
