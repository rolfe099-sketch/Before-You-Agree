# Community coverage

[Browse the directory](https://rolfe099-sketch.github.io/Before-You-Agree/) · [Open the Netflix example](https://rolfe099-sketch.github.io/Before-You-Agree/services/netflix/) · [Project privacy notice](../PRIVACY.md)

## Help without writing code

[Pick one question](https://rolfe099-sketch.github.io/Before-You-Agree/review/). You can report a missing exception by email without a GitHub account. The page keeps your draft in the tab until you copy and send it yourself. A comment or email can lead to a correction. Only a verified independent GitHub review can enable a finding.

1. Choose a service marked **Needs review**. Open its public source in a signed-out window. Check the excerpt and the paragraphs around it. Watch for plan, age, location and cancellation exceptions.
2. For an [open review task](https://github.com/rolfe099-sketch/Before-You-Agree/issues?q=is%3Aissue+is%3Aopen+label%3A%22policy+review%22), select **Review proposed wording**. Check the full file on GitHub, including unchanged fields. If it all matches, choose **Review changes → Approve** and describe the section, language and region you checked. Otherwise leave a comment on the issue or PR. If a bundled link leads to a closed task, check the live directory for updates.
3. For other contributions, choose **Suggest correction**, **Translate** or **Contribute a finding**. Preview your draft and remove personal information, private URLs, screenshots, correspondence and account details. Copy it and open GitHub. The link includes the title. Paste the body, review it and post it yourself.
4. To help regularly, choose **Adopt this service**. Describe the documents and languages you can check. Maintainers confirm scope and permission to display your handle before adding it. Volunteers can request removal at any time. Adoption gives no merge or approval rights.

GitHub posts and the public approval register identify reviewers. Directory credit is a separate choice. Include **Credit me** in your approving review to appear in the directory after promotion. Authors can leave `credit` empty. To remove a directory credit, contact support@eriksenlabs.com. Never post a private document. [Report security concerns privately](../SECURITY.md).

## Submit a pull request

Use the directory's **New finding** form to generate JSON. Fork this repository, create `community/findings/<service>-<short-topic>.json` and paste only the JSON object. Use [the Netflix record](findings/netflix-billing.json) as an example. A filename identifies one finding. Preserve it when correcting the record. Use a new file for a distinct policy, jurisdiction or finding.

- Match an ID and domain in [services.json](services.json). A new service needs a stable ID, public name, host without a path, category and a null maintainer unless someone opts in. Check who controls the domain and where its public policy lives. Request a scope change if the policy uses a different domain.
- Record the source language, capture date and policy version if shown. Use a two-letter country code for region-specific wording. `Unspecified` means the excerpt has no confirmed country scope. Never infer worldwide applicability.
- Choose a topic. Leave `effect` empty unless the cited passage explicitly supports renewal, training, sale, reuse or personalized ads. A sentence saying the service does **not** sell personal data cannot justify a sale alert.
- Quote exactly and preserve qualifications. Use plain text. Keep source URLs free of credentials, parameters and fragments. Use the public site, never a personal account page. Run `python scripts/community.py` and `python scripts/build.py` from the repository root.
- New findings enter the queue. If you edit an approved record, remove its old entry from [reviews.json](reviews.json) in the same change. The build rejects a mismatched digest.

## Review and promotion

For a pending finding, add its filename stem and numeric GitHub `pr` and `issue` IDs to [tasks.json](tasks.json). Each PR should contain one meaningful revision. Keep its issue open until the outcome is recorded. These links confer no approval. Remove the task when it closes or when recording approval. If the draft changes, ask for another review of the final revision. Link the result on the issue and refresh Pages. Existing extension installs have an offline snapshot.

Set `showCredit` to `true` on a review only with the reviewer’s explicit opt-in. Omit it by default. Removing this field removes the additional directory credit without altering the finding.

A maintainer checks the public link, exact quote, nearby exceptions, dates, author, permission to show credit, effect, region and action. A second person who did not author the finding must leave an approving GitHub pull request review of the exact text. Check the identities against the PR history and verify the link is an approval on the relevant revision. An issue comment, adoption, another username alone or passing CI cannot establish an independent review.

In a follow-up PR, a maintainer records the finding filename without its extension as the key in reviews.json. Use the fields `author`, `reviewer` (GitHub usernames), `date` (YYYY-MM-DD), `link` (the public pull request review permalink) and `digest`. Calculate the digest for the approved file with

```sh
python -c "from scripts.community import SOURCE,read,fingerprint; print(fingerprint(read(SOURCE/'findings/netflix-billing.json')))"
```

The validator checks the shape, names, dates, link format and content digest offline. A human must confirm the review on GitHub and check the PR diff for unauthorized changes to the approval register, ownership or compiler. Never promote a finding on the strength of an automated check alone.

After 90 days from capture the finding becomes **Recheck due**. A new check requires a fresh capture and review. The extension suppresses unreviewed, expired and future-dated records. A country-specific finding requires a matching country selection. An unspecified region is shown as such. An alert requires a matching explicit effect. On-page preferences start off. A service with one reviewed clause has no guarantee of wider coverage.

## Build and publish

The review pages use proposed records in [reviews.json](../website/reviews.json) under `website`. The extension's [approval register](reviews.json) under `community` is separate. For a new review page, use the task key, PR number, full head commit ID, one question, guidance on what to check and the JSON record at that revision. When a PR changes, recheck the question and replace the snapshot. Remove the snapshot with the task when closing it.

Before publishing, fetch current public PR heads, then compare the full records. This checks the text on the site against GitHub. It cannot verify the source or count as an approval.

```sh
git fetch --no-tags origin 'refs/pull/*/head:refs/remotes/origin/review-pages/*'
python scripts/check_review_pages.py
```

Build from a fresh checkout so retired pages are absent. Confirm that every linked PR is still open and the public source is appropriate. Check the generated links and review pages with `python tests/directory.py` after compiling the site.

The [no-install comparison demo](https://rolfe099-sketch.github.io/Before-You-Agree/demo/) is generated under `build/pages/demo/`. It uses the extension’s comparison code and English messages with three fictional examples. Test the retention, billing and AI cases and the copy button with `python tests/directory.py`. Capture the default example at 1200 × 590 in Chromium to refresh `website/demo/preview.png` if the presentation changes. The extension packages exclude this site-only demo.

The [compiler](../scripts/community.py) uses Python 3.10+ and the standard library. A fresh checkout avoids stale files. Run `python scripts/community.py` and serve only the generated site with `python -m http.server --bind 127.0.0.1 --directory build/pages`. Open [the local directory](http://127.0.0.1:8000/). Use `--preview` on the compiler before the issue form is available on main. With Playwright and Chromium installed, `python tests/directory.py` exercises search, navigation and contribution drafts locally.

Pages publishes the root of the dedicated `gh-pages` branch over HTTPS with no custom domain. To update it after a reviewed merge, use a clean main checkout, run the compiler without the preview flag, and clone the existing gh-pages branch separately. Copy only the generated site including .nojekyll into that checkout, remove obsolete service pages, inspect the staged diff and push a normal commit. Never copy the rest of build, test captures, local profiles, credentials or extension archives. Deployment is manual. The offline directory changes with a new extension build and store update.

The public site's optional GitHub activity button reads current stars, forks and coverage requests among up to 100 recent open items. Reactions help prioritize work. They have no effect on the evidence shown in the extension.
