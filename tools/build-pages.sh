#!/bin/zsh
# Build the GitHub Pages preview (https://clintyboy123.github.io/ksana-website/) into out-pages/.
# The normal `npm run build` (domain root) is untouched; this one sets the base path, prefixes
# the CSS texture urls, and adds .nojekyll so Pages serves the _next folder.
set -e
cd "${0:A:h}/.."
NEXT_PUBLIC_BASE_PATH=/ksana-website npx next build
rm -rf out-pages && cp -R out out-pages
find out-pages/_next -name '*.css' -exec sed -i '' 's#url(/texture/#url(/ksana-website/texture/#g; s#url("/texture/#url("/ksana-website/texture/#g' {} +
touch out-pages/.nojekyll
cp out-pages/404.html out-pages/404.html 2>/dev/null || true
npx next build >/dev/null   # put the normal root build back in out/
echo "Pages build ready in out-pages/"
