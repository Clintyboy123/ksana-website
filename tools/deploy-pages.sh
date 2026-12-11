#!/bin/zsh
# Publish the preview to GitHub Pages: https://clintyboy123.github.io/ksana-website/
# Builds out-pages/ (tools/build-pages.sh) and replaces the gh-pages branch with it in one commit.
# Netlify is no longer used (Clint, 2026-12-11).
set -e
cd "${0:A:h}/.."
./tools/build-pages.sh
TMP=$(mktemp -d)
rsync -a out-pages/ "$TMP/"
cd "$TMP"
git init -q -b gh-pages
git config user.name "Clint Flemmer"
git config user.email "clintflemmer@gmail.com"
git add -A
git -c commit.gpgsign=false commit -q -m "K-SANA preview build for GitHub Pages"
git push -q -f https://github.com/Clintyboy123/ksana-website.git gh-pages
echo "Pushed. Live in about a minute at https://clintyboy123.github.io/ksana-website/"
