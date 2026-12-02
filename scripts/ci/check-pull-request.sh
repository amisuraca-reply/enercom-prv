#!/usr/bin/env bash
# Checks a pull request against the branching strategy (see README, "Branching strategy"):
# per-feature promotion. Work branches start from main and are merged, each on its own,
# into dev, then test; a release/* branch built from main collects the validated ones for main.
#
# Usage: check-pull-request.sh <source-branch> <target-branch> <pr-title> [<source-commit>]
# Branches may be passed with or without the refs/heads/ prefix.
# With <source-commit> (the pipeline passes the PR source commit; locally use the branch name),
# the history check also runs: it needs origin/main, origin/dev and origin/test.
set -euo pipefail

source_branch="${1#refs/heads/}"
target_branch="${2#refs/heads/}"
title="${3:-}"
source_commit="${4:-}"

# Work branches can't use the dev/ or test/ prefixes: git can't have both `test` and `test/...` branches.
work_pattern='^(feature|fix|refactor|chore|docs|tests)/([A-Z]+-[0-9]+-)?[a-z0-9-]+$'
hotfix_pattern='^hotfix/([A-Z]+-[0-9]+-)?[a-z0-9-]+$'
release_pattern='^release/[A-Za-z0-9._-]+$'
# Temporary branch to resolve conflicts of a work branch with dev or test (created from that branch).
merge_pattern='^merge/([A-Z]+-[0-9]+-)?[a-z0-9-]+$'
title_pattern='^(feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)(\([a-z0-9-]+\))?!?: .+'

errors=0
fail() {
  echo "##vso[task.logissue type=error]$1"
  errors=$((errors + 1))
}

is_permanent() { [[ "$1" == "main" || "$1" == "test" || "$1" == "dev" ]]; }
is_work() { [[ "$1" =~ $work_pattern ]]; }
is_hotfix() { [[ "$1" =~ $hotfix_pattern ]]; }
is_release() { [[ "$1" =~ $release_pattern ]]; }
is_merge() { [[ "$1" =~ $merge_pattern ]]; }

echo "Source: $source_branch"
echo "Target: $target_branch"
echo "Title:  $title"

# Branch name: <type>/<TICKET-ID>-<short-description>, hotfix/..., or release/<version>
if ! is_permanent "$source_branch"; then
  if ! is_work "$source_branch" && ! is_hotfix "$source_branch" && ! is_release "$source_branch" && ! is_merge "$source_branch"; then
    fail "Branch name '$source_branch' doesn't follow <type>/<TICKET-ID>-<description> (e.g. feature/PRJ-123-login-sso), hotfix/..., merge/... or release/<version>."
  fi
  if (( ${#source_branch} > 50 )); then
    fail "Branch name '$source_branch' is longer than 50 characters."
  fi
fi

# Allowed source -> target. dev and test never merge into each other: each work branch is
# promoted on its own. main receives only release/* (built from main) and hotfix/*.
case "$target_branch" in
  main)
    is_release "$source_branch" || is_hotfix "$source_branch" ||
      fail "Pull requests into main must come from release/* (or hotfix/* for urgent fixes), not '$source_branch'. Create release/<version> from main and merge the validated work branches into it."
    ;;
  test | dev)
    is_work "$source_branch" || is_hotfix "$source_branch" || is_merge "$source_branch" || [[ "$source_branch" == "main" ]] ||
      fail "Pull requests into $target_branch must come from a work branch, hotfix/*, merge/* or main (sync), not '$source_branch'. Promote each work branch on its own: dev and test never merge into each other."
    ;;
esac

# History: the source must not contain the integration commits of dev or test (e.g. after
# `git merge dev` into a work branch), otherwise it would carry other people's work to test and main.
if [[ -n "$source_commit" ]]; then
  git fetch -q origin main dev test 2>/dev/null || true
  if git rev-parse -q --verify origin/main >/dev/null; then
    own=$(git rev-list "origin/main..$source_commit" | sort)
    for env in dev test; do
      # A merge/* branch is created from its target on purpose: only the other environment counts.
      if is_merge "$source_branch" && [[ "$env" == "$target_branch" ]]; then continue; fi
      git rev-parse -q --verify "origin/$env" >/dev/null || continue
      leaked=$(comm -12 <(echo "$own") <(git rev-list --first-parent "origin/main..origin/$env" | sort))
      if [[ -n "$leaked" ]]; then
        n=$(echo "$leaked" | wc -l)
        example=$(git log -1 --format='%h %s' "$(echo "$leaked" | head -1)")
        fail "'$source_branch' contains $n integration commit(s) of $env (e.g. $example). Don't merge $env into a work branch: start it from main and promote it on its own."
      fi
    done
  else
    echo "History check skipped: origin/main not available."
  fi
fi

# The PR title becomes the merge commit message
if [[ ! "$title" =~ $title_pattern ]]; then
  fail "Pull request title '$title' doesn't follow Conventional Commits: type(scope): description (e.g. feat(auth): login con SSO)."
fi

if (( errors > 0 )); then
  echo "$errors check(s) failed."
  exit 1
fi
echo "All pull request checks passed."
