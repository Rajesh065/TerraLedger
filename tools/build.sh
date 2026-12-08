#!/usr/bin/env bash
# Regenerates seed data + module configs and writes index.html
set -euo pipefail
OUT="${1:-/home/claude/terraledger}"
SCALE="${2:-1.3}"
node "$(dirname "$0")/gen.js" "$OUT" "$SCALE"
SCRIPTS="$(cat "$OUT/modules/_scripts.html.txt")"
rm -f "$OUT/modules/_scripts.html.txt"
cat > "$OUT/index.html" <<EOF
<!DOCTYPE html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>TerraLedger - Smart Farm Operations</title>
<meta name="description" content="TerraLedger: farm, crop, supply chain, sales, compliance, finance and livestock management in one place.">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ctext y='.9em' font-size='90'%3E%F0%9F%8C%BE%3C/text%3E%3C/svg%3E">
<link rel="stylesheet" href="assets/css/theme.css">
</head>
<body>
<div id="app"><div class="loading"><div class="spin"></div><p>Starting TerraLedger&hellip;</p></div></div>
<noscript><p style="padding:20px">TerraLedger needs JavaScript enabled.</p></noscript>
<script src="core/utils.js"></script>
<script src="modules/_groups.js"></script>
<script src="core/store.js"></script>
<script src="core/charts.js"></script>
<script src="core/ui.js"></script>
$SCRIPTS
<script src="core/app.js"></script>
</body>
</html>
EOF
echo "built $OUT"
