#!/bin/bash
# pre-push check: refuses a push whose new commits contain private values of the own
# setup (server address and the like), in changed lines or in commit messages.
#
# The values themselves are not in this repository (that is the point): they come from
# setup/forks.conf of the userscripts repository, which has no GitHub remote:
#   server_base_url=...   its host name is always blocked
#   push_blocklist=...    optional extended regular expression with more values
# Without that file (another clone), the push is refused too, so nothing slips through;
# override once with SKIP_PRIVATE_CHECK=1 git push.
#
# Called by .githooks/pre-push with the remote name as $1 and git's ref lines on stdin.
set -euo pipefail

if [ "${SKIP_PRIVATE_CHECK:-}" = 1 ]; then
    echo "check-private-values: skipped (SKIP_PRIVATE_CHECK=1)." >&2
    exit 0
fi

fork_root=$(git rev-parse --show-toplevel)
forks_config=${MPIV_FORKS_CONFIG:-"$fork_root/../../setup/forks.conf"}
if [ ! -f "$forks_config" ]; then
    echo "check-private-values: $forks_config not found, cannot check the push." >&2
    echo "Push refused. Override with SKIP_PRIVATE_CHECK=1 if this clone has no private values." >&2
    exit 1
fi

server_base_url=$(sed -n 's|^server_base_url=||p' "$forks_config" | head -n 1)
push_blocklist=$(sed -n 's|^push_blocklist=||p' "$forks_config" | head -n 1)
# Host name of the server, dots escaped for the regular expression.
server_host=$(printf '%s' "$server_base_url" | sed -E 's|^[a-z]+://||; s|[/:].*$||; s|\.|\\.|g')
pattern=$(printf '%s\n%s\n' "$server_host" "$push_blocklist" | grep -v '^$' | paste -sd '|' -)
if [ -z "$pattern" ]; then
    echo "check-private-values: no values in $forks_config, push refused." >&2
    exit 1
fi

zero_sha=0000000000000000000000000000000000000000
found=0
while read -r local_ref local_sha remote_ref remote_sha; do
    [ "$local_sha" = "$zero_sha" ] && continue   # deleting a branch pushes no content
    if [ "$remote_sha" = "$zero_sha" ]; then
        # New branch: every commit no remote knows yet (upstream's history is excluded).
        range=("$local_sha" --not --remotes)
    else
        range=("$remote_sha..$local_sha")
    fi
    # Commit messages and changed lines of all commits about to be pushed.
    if matches=$(git log -p --format='commit %H%n%B' "${range[@]}" | grep -n -i -E "$pattern"); then
        echo "check-private-values: $local_ref contains private values:" >&2
        echo "$matches" | head -n 20 >&2
        found=1
    fi
done

if [ "$found" = 1 ]; then
    echo "Push refused: remove these values from the commits first." >&2
    exit 1
fi
