#!/usr/bin/env bash
# Usage: ./scripts/bump-version.sh 0.2.0
# Sets the version everywhere, commits, tags v0.2.0. Then: git push && git push --tags
set -euo pipefail
V="${1:?usage: bump-version.sh X.Y.Z}"
[[ "$V" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo "Version must look like 1.2.3"; exit 1; }
cd "$(dirname "$0")/.."
sed -i -E "0,/\"version\": \"[^\"]+\"/s//\"version\": \"$V\"/" package.json
sed -i -E "0,/^version = \"[^\"]+\"/s//version = \"$V\"/" backend/Cargo.toml
grep -q "^## \[$V\]" CHANGELOG.md || sed -i "0,/^## \[/s//## [$V] - $(date +%F)\n\n- \n\n## [/" CHANGELOG.md
echo "Edit CHANGELOG.md for $V if needed, then press Enter"; read -r
git add package.json backend/Cargo.toml CHANGELOG.md
git commit -m "Release v$V"
git tag "v$V"
echo "Done. Publish with: git push && git push --tags"
