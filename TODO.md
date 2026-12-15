# TODO

Candidates from the fork check of 2026-12-15 (see `FORK-CHECK.md`); review the code
before taking any of it.

- [ ] prwhite/mpiv `master` (never sent upstream): fix `Gallery.next` crash and key/wheel
      leakage on non-gallery images (707c80a), config Apply corrupting custom host rules
      (226f5de), Reddit carousel galleries (85fba1f, 2ff9871).
- [ ] Lark8037/mpiv `improve-video-detection` (tophf/mpiv#141, open, fixes #140): video
      detection for `videoCtrl` (Reels, `/reel/` and `/tv/` links, embeds, direct and
      async-resolved video URLs; also `ctrl` start mode and context activation) and a
      `disableVideos` option (4a0b2c6). tophf wants to review it but doubts
      `disableVideos` (would rather have another or a configurable confirmation key); the
      author has no more time, so upstream may take only the detection part, rewrite it or
      close it. Large: 11 files in `src/`, mostly `src/app.js`. Applies cleanly to
      upstream of 2026-12-15. Take only if needed, and not as a cherry-pick of 4a0b2c6
      alone: it also adds `.eslintcache` and `package-lock.json` (removed in f937e55), so
      squash both or take only `src/`. Expect a conflict in `src/app.js` if upstream later
      merges its own version; then keep upstream's and re-add only what is missing.
- [ ] twio142/mpiv `main`: copy image/URL to clipboard (bbcbefa), Google Lens reverse
      search on G (4017431).
- [ ] Configurable hotkeys, follow-ups: the help table and the "Hotkey: ..." tooltips of
      the settings dialog still show the default keys; Shift and Ctrl (freeze, zoom,
      force-activate) are not configurable. tophf suggested a configurable video
      confirmation key in #141; upstream may build this itself.
