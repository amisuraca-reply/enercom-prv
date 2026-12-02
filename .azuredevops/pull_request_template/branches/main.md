<!-- Release release/X.Y.Z -> main, or hotfix/* -> main. Title: chore(release): vX.Y.Z or fix(<scope>): ... for a hotfix. Complete with a merge commit (no squash). -->

## Version

<!-- vX.Y.Z (patch bump for a hotfix) -->

## Included work branches

<!-- One line per work branch merged into the release, with its ticket and its PR into test -->

## Checklist

- [ ] Source branch is `release/*` (created from `main`) or `hotfix/*`
- [ ] Every included work branch was validated on the test environment
- [ ] Merge type: **Merge (no fast-forward)**
- [ ] After completion: tag the merge commit `vX.Y.Z`, push the tag, delete the released work branches
- [ ] Sync PRs `main` -> `test` and `main` -> `dev`
