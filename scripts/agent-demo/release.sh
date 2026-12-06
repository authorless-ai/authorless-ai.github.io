#!/usr/bin/env bash
# Share the compiled pop-over with Pages without checking the app or its bundles into the site.
set -euo pipefail
project=$(cd "$(dirname "$0")/../.." && pwd)
assets="$project/themes/my-saas/assets/agent-demo"
manifest="$project/scripts/agent-demo/assets.sha256"
repo=${GITHUB_REPOSITORY:-authorless-ai/authorless-ai.github.io}
tag=agent-demo-assets
scratch=$(mktemp -d)
trap 'rm -rf "$scratch"' EXIT

case "${1:-}" in
  fetch)
    if (cd "$assets" && shasum -a 256 -c "$manifest") 2>/dev/null; then
      exit 0
    fi
    while read -r digest name; do
      gh release download "$tag" -R "$repo" --pattern "$digest-$name" --output "$scratch/$name"
    done < "$manifest"
    (cd "$scratch" && shasum -a 256 -c "$manifest")
    cp "$scratch/popover.js" "$scratch/popover.css" "$assets/"
    ;;
  upload)
    (cd "$assets" && shasum -a 256 popover.js popover.css) > "$scratch/assets.sha256"
    if ! gh release view "$tag" -R "$repo" --json assets --jq '.assets[].name' > "$scratch/published"; then
      gh release create "$tag" -R "$repo" --title 'Agent demo assets' --notes 'Compiled pop-over bundles for the Bazam homepage.' --prerelease --latest=false
    fi
    while read -r digest name; do
      asset="$digest-$name"
      if ! grep -Fxq "$asset" "$scratch/published"; then
        cp "$assets/$name" "$scratch/$asset"
        gh release upload "$tag" -R "$repo" "$scratch/$asset"
      fi
    done < "$scratch/assets.sha256"
    cp "$scratch/assets.sha256" "$manifest"
    ;;
  *) echo "Usage: $0 fetch|upload" >&2; exit 2 ;;
esac
