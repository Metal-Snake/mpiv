# Own build of MPIV

This repository is an own copy of [tophf/mpiv](https://github.com/tophf/mpiv). It lives in
`userscripts/forks/mpiv` (ignored by the userscripts repository) and publishes its build to
the own update server as `userscripts/scripts/mpiv/mpiv.user.js`.

Own files, kept apart from upstream's so merges stay free of conflicts: `FORK.md`,
`FORK-CHECK.md`, `TODO.md`, `scripts/publish.sh`, `scripts/check-private-values.sh`,
`scripts/fork-check.*`. Change upstream
files (`src/`, `README.md`, ...) only for real changes to the script.

## Own changes to the script

Each lives in files of its own where possible; lines changed in upstream files carry an
`// own:` comment, so they are easy to find when a merge conflicts.

- Configurable hotkeys in the popup (settings dialog, "Hotkeys in the popup..."):
  `src/keys.js` (logic, no imports), `src/keys-view.js` (dialog section),
  `tests/keys.test.cjs`. Upstream files touched: `src/events.js` (one line in `onKeyDown`
  translates the pressed key, so upstream's `switch` stays as it is), `src/config.js`
  (`keys` default), `src/setup.js` (render and collect), `src/setup-view.js` (adds the
  section), `types.d.ts`. Stored in `cfg.keys`, only the actions the user changed.
  The action "Open popup" (no default key) is handled in `src/events.js` before upstream's
  `switch`, by `openPopupByKey()`, the way a right-click starts the popup. When the mouse
  rests on the target after a popup was closed by a key, no mouseover comes, so
  `hoverAgain()` takes the innermost `:hover` element and the last position `trackMouse()`
  saw; a popup that `activate()` already force-started (Ctrl held) is not started twice.
- Generic size rule for all sites (`addGenericSizeRule()` in `src/own-rules.js`, logic in
  `src/size-guess.js`, tests in `tests/size-guess.test.cjs`): WordPress `-300x200`, name
  suffixes like `_thumb`, cloudimg, Cloudinary, size parameters, size folders like `/16x7/`
  (tried as `/original/`, then removed). Inserted after all site rules, before upstream's
  last rule `{r: RX_MEDIA_URL}`; patterns after maxurl, code written anew.
- Look through overlays: when the hovered element yields nothing, `src/overlay.js` checks the
  pictures under the cursor (`elementsFromPoint`) and takes the first one MPIV can show; the
  hovered layer may be at most 1.5 times the picture's area. One hook in
  `onMouseOverThrottled()` in `src/events.js`.
- Smaller guess falls back: when a rule gives several URLs and the first one loads with fewer
  pixels than the hovered picture, the next URL is used as if the first had failed
  (`isSmallerThanNode()` checked first in `canCommit()` in `src/app.js`).
- "Keep opened popup" option (`keepOpen`): a popup opened on purpose (`ai.force`: right-click,
  Ctrl, "Open popup" hotkey) closes only on a click or a key, like upstream's
  "Keep playing video" does for videos. One condition added to `canClose()` in `src/app.js`,
  plus `src/config.js`, `src/setup-view.js` (checkbox) and `types.d.ts`.
- "Style & custom CSS..." in the settings dialog (background, border, shadow, padding,
  margin and custom CSS) is collapsible and collapsed by default: `src/setup-view.js`
  (`details` around both rows, the style row is a `div` now, so `.options`/`.stretch` rules
  no longer require an `li`; `cssSectionOnToggle()` sizes the CSS field when opened).
- Albums without a site rule: `src/auto-gallery.js`. A hovered link straight to an image or
  video file becomes an album of (1) the links of its lightbox group (`rel="lightbox[x]"`,
  `rel="gallery-x"`, `data-lightbox`, `data-fancybox`, `data-gallery`, ...) or, with the
  option "Albums from nearby links" (`galleryNearby`, on by default), (2) the image links of
  the nearest ancestor that has more than one. Hooked in at the `return` of `adaptiveFind()`
  in `src/rule-matcher.js`; only links whose found URL is the link target itself (no rule
  rewrote it) are changed. Option in `src/config.js`, `src/setup-view.js`, `types.d.ts`.
- Own built-in site rules in `src/own-rules.js`, added by one call in `src/ruler.js` after
  upstream's site rules (custom host rules still win): mactechnews.de gallery links
  (`/gallery/picture/`) show the original from `data.mactechnews.de`; golem.de article
  galleries (`div.go-gallery`) open as an album of the originals (`thumbNNN/` folder dropped).
- Settings dialog scrolls when the window is too low (upstream let it spill out of the
  dialog): CSS in `src/setup-view.js` (`ul` gets `overflow-y` and no `min-height`; nothing
  inside shrinks or scrolls on its own). The option rows do not wrap either (`li.row` had
  `flex-wrap: wrap`, so a scrollbar moved the third checkbox column below the others): fields
  shrink and labels wrap instead.
- "Custom host rules..." is collapsible and collapsed by default, without a scrollbar of its
  own: `src/setup-view.js` (`details#_rulesSection` around header, rules and `#_rules2`);
  `src/setup.js` opens it in `installRule()` and `setupRuleInstaller()` ("Find rule...").
- "Search" of the host rules also filters the wiki rules of "Find rule...": `src/rule-search.js`.
  `extractRules()` in `src/setup.js` keeps the rules of other sites too (upstream drops
  them); with an empty search only the rules that can apply to the site are shown, as before,
  with text all rules are searched (name and rule). One `RuleSearch.attach()` call in
  `setupRuleInstaller()`.

## Branches and remotes

- `main`: the own version (upstream plus own changes).
- `origin`: the own fork on GitHub, https://github.com/Metal-Snake/mpiv. Its only branch
  and default is `main`; it has no `master` (upstream comes from the `upstream` remote).

## No private values on GitHub

The address of the own server and similar values must never reach GitHub. They are kept in
`setup/forks.conf` of the userscripts repository (`server_base_url`, `push_blocklist`), never
in this repository. `.githooks/pre-push` runs `scripts/check-private-values.sh`, which refuses
a push whose new commits contain them in changed lines or commit messages. Without
`setup/forks.conf` (another clone) every push is refused; `SKIP_PRIVATE_CHECK=1 git push`
overrides that. The hook also runs upstream's lint and tests, as upstream intended; it was not
executable before, so it never ran.
- `upstream`: https://github.com/tophf/mpiv, branch `master`.

## Setup after cloning

```sh
pnpm install              # also installs the pre-commit hook that rebuilds script.user.js
git config core.fileMode false   # the hook installer makes .githooks/pre-commit executable
```

## Taking upstream changes

```sh
git fetch upstream
git log --oneline main..upstream/master   # what is new
git merge upstream/master                  # script.user.js conflicts: run pnpm run build, add it
pnpm test
scripts/publish.sh
```

Then commit the published file in the userscripts repository.

## Publishing

`scripts/publish.sh` builds and writes `../../scripts/mpiv/mpiv.user.js` with an own header:
name "Mouseover Popup Image Viewer (own build)", namespace of the own server (so it does not
replace the Greasy Fork install of the original), download/update URLs of the own server,
and version `<upstream version>.<commit count>`, so every commit raises the version.
The server address is not in this repository (it would end up on GitHub): the script reads
`server_base_url` from `setup/forks.conf` of the userscripts repository, or from the
environment variable `MPIV_SERVER_BASE_URL`.
It publishes committed work only. `scripts/publish.sh --check` prints the version.

## Fork check

Once a month upstream and all its forks are checked for work worth taking: see
`FORK-CHECK.md`.
