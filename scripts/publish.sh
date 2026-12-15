#!/bin/bash
# Builds the userscript and copies it to the own update server
# (userscripts/scripts/mpiv/mpiv.user.js), with a header of its own:
#
#   @name, @namespace  differ from upstream, so Violentmonkey keeps this build apart
#                      from the Greasy Fork install of the original
#   @version           upstream version + "." + number of commits on this branch, e.g.
#                      1.4.22.761: every commit (own change or upstream merge) counts up,
#                      so Violentmonkey always sees a newer version
#   @downloadURL,      point at the own server
#   @updateURL
#
# Publishes only committed work: the version is taken from the commit count.
#
#   scripts/publish.sh            build and copy
#   scripts/publish.sh --check    only print the version that would be published
set -euo pipefail

fork_root=$(git -C "$(dirname "$0")" rev-parse --show-toplevel)
cd "$fork_root"

# The fork lives in userscripts/forks/mpiv; the server folder is userscripts/scripts.
server_folder=${MPIV_SERVER_FOLDER:-"$fork_root/../../scripts/mpiv"}
# The server address is kept out of this repository (it would end up on GitHub): it comes
# from setup/forks.conf of the userscripts repository, or from MPIV_SERVER_BASE_URL.
forks_config=${MPIV_FORKS_CONFIG:-"$fork_root/../../setup/forks.conf"}
server_base_url=${MPIV_SERVER_BASE_URL:-}
if [ -z "$server_base_url" ] && [ -f "$forks_config" ]; then
    server_base_url=$(sed -n 's|^server_base_url=||p' "$forks_config" | head -n 1)
fi
if [ -z "$server_base_url" ]; then
    echo "No server address: set server_base_url in $forks_config or MPIV_SERVER_BASE_URL." >&2
    exit 1
fi
server_url="$server_base_url/mpiv/mpiv.user.js"
own_name='Mouseover Popup Image Viewer (own build)'
own_namespace=$server_base_url

upstream_version=$(sed -n 's|^// @version[[:space:]]*\([^[:space:]]*\).*|\1|p' src/metadata.js | head -n 1)
commit_count=$(git rev-list --count HEAD)
version="$upstream_version.$commit_count"

if [ "${1:-}" = --check ]; then
    echo "$version"
    exit 0
fi

if [ -n "$(git status --porcelain)" ]; then
    echo "Uncommitted changes: commit first, the version counts commits." >&2
    exit 1
fi

pnpm run --silent build

mkdir -p "$server_folder"
target="$server_folder/mpiv.user.js"
# Rewrite only the metadata block (up to ==/UserScript==), never the code below it.
awk -v name="$own_name" -v namespace="$own_namespace" -v version="$version" -v url="$server_url" '
    !header_done && /^\/\/ @name[[:space:]]/      { print "// @name        " name; next }
    !header_done && /^\/\/ @namespace[[:space:]]/ { print "// @namespace   " namespace; next }
    !header_done && /^\/\/ @version[[:space:]]/ {
        print "// @version     " version
        print "// @downloadURL " url
        print "// @updateURL   " url
        next
    }
    /^\/\/ ==\/UserScript==/ { header_done = 1 }
    { print }
' script.user.js > "$target.tmp"
# Replace in one step, so nginx never serves half a file.
mv "$target.tmp" "$target"
echo "Published $version to $target"
