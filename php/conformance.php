<?php
declare(strict_types=1);
require __DIR__ . '/argus_bot.php';
use ArgusBot\Detector;
$v = json_decode(file_get_contents($argv[1]), true);
$fails = 0;
foreach ($v['cases'] as $c) {
    $r = Detector::assess($c['input']['fingerprint'] ?? [], $c['input']['behavior'] ?? []);
    if ($r['verdict'] !== $c['expectVerdict']) { echo "  FAIL verdict {$c['name']}\n"; $fails++; }
    if ($r['score'] !== $c['minScore']) { echo "  FAIL score {$c['name']}\n"; $fails++; }
    foreach ($c['codes'] as $code) {
        if (!in_array($code, $r['codes'], true)) { echo "  FAIL code {$c['name']} $code\n"; $fails++; }
    }
}
echo $fails === 0 ? "BOT-DETECTION (php): all cases passed\n" : "BOT-DETECTION (php): $fails failures\n";
exit($fails === 0 ? 0 : 1);
