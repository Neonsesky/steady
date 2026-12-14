#!/bin/sh
# Bundles brand/sheet.tsx for the static brand sheet. Headless only.
cd "$(dirname "$0")/.." && npx esbuild brand/sheet.tsx --bundle --outfile=brand/sheet.bundle.js --jsx=automatic --jsx-import-source=preact --loader:.woff2=dataurl --log-level=warning
