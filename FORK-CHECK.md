# Fork check

Last check: 2026-12-15

Once a month, [tophf/mpiv](https://github.com/tophf/mpiv) and all its forks - forks of
forks too - are checked for work worth taking. The root is watched as well, so a moved
upstream `master` shows up in `changed` (then merge it, see `FORK.md`). What is watched
is set in `scripts/fork-check.conf`; `scripts/fork-check.sh` is generic and comes from the
`fork-check` skill (replace it with a newer copy from there, keep the conf). A SessionStart
hook in Claude Code (`scripts/fork-check.sh hook`, in `~/.claude/settings.json`, active for
sessions anywhere in the userscripts folder) reminds when the date above is more than a
month old.

## How to check

1. `scripts/fork-check.sh changed` lists every branch that is new or moved since
   `scripts/fork-heads.tsv` (repository, branch, old head or `new`).
2. `scripts/fork-check.sh upstream` lists upstream's pull requests and issues opened or
   updated since the last check.
3. For each new or moved branch, read the new commits:
   `gh api repos/<owner>/<repo>/compare/<old>...<new>`, or, for a new branch,
   `gh api repos/tophf/mpiv/compare/master...<owner>:<repo>:<branch>`. Never build or run
   fork code without asking.
4. Worth taking: bug fixes, new or fixed site rules, popup features (gallery, keys, video
   handling, sites where MPIV fails). Not: forks that only rename, re-version, change
   defaults or packaging; dependabot bumps.
5. Licence: upstream and all forks are MIT; code may be taken with the source named
   (cherry-pick with `-x`, or name repository and commit in the message).
6. Write the findings into `TODO.md` (naming the source) or into "Decided", update
   "State" below, set "Last check", run `scripts/fork-check.sh snapshot`, and commit
   these files together.

`scripts/fork-check.sh ahead` lists all branches with commits upstream lacks, newest first.

## State

As of 2026-12-15 (first full review): 31 repositories, 37 branch heads in
`scripts/fork-heads.tsv`. Candidates are in `TODO.md`. Open upstream issues of interest:
tophf/mpiv#140 (Ctrl for videos on Reels; PR #141, see `TODO.md`), #139 (Instagram
gallery), #136 (limit preview size).

Skipped as old or already upstream: mrtnmtth m4v (2022), Fawkes-Allen Flickr api_key
(2021), jeffreychuuu c/i keys (upstream has them), gxmobile Minus/Equal zoom (upstream
has it), darkred Instagram rule (2022, rewritten upstream), Frestein (default change only),
necaran github.com rule (2024, identical in upstream `src/ruler.js`).

## Decided

- No pull requests to upstream: own changes stay in this fork only (2026-12-15).
- kuozher/mpiv `fix-safari-compat` (tophf/mpiv#137, closed by its author on 2026-10-01):
  not taken. The commit (cf6f5a7) patches only the generated `script.user.js`, so the next
  build would drop it. tophf found that the errors are bugs of the Safari "Userscripts"
  extension (it lacks the nested IIFE that Violentmonkey and Tampermonkey add, and a
  top-level `this`), and the `typeof GM_*` guards only hide that the extension cannot store
  settings. Irrelevant with Violentmonkey; take up again only if Safari is ever needed,
  and then in `src/`.
