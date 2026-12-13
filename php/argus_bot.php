<?php
declare(strict_types=1);
namespace ArgusBot;

final class Detector
{
    public static function assess(array $fp, array $behavior, int $suspicious = 30, int $bot = 70): array
    {
        $score = 0; $codes = [];
        $add = function (string $c, int $w) use (&$score, &$codes) { $score += $w; $codes[] = $c; };

        if (($fp['webdriver'] ?? null) === true) $add('WEBDRIVER', 50);
        if (($fp['plugins'] ?? null) === 0) $add('NO_PLUGINS', 10);
        $ua = $fp['ua'] ?? '';
        if ($ua === '') $add('NO_UA', 15);
        if ($ua !== '' && preg_match('/HeadlessChrome|PhantomJS|puppeteer|playwright|selenium/i', $ua)) $add('HEADLESS_UA', 45);
        $mobile = $ua !== '' && (bool)preg_match('/Mobile|Android|iPhone|iPad/i', $ua);
        if ($mobile && (($fp['touchSupport'] ?? null) === false)) $add('UA_TOUCH_MISMATCH', 20);
        if (!$mobile && (($fp['touchSupport'] ?? null) === true)) $add('DESKTOP_TOUCH_ODD', 5);
        if (array_key_exists('languages', $fp) && count($fp['languages'] ?? []) === 0) $add('NO_LANGUAGES', 10);
        if (($fp['hardwareConcurrency'] ?? null) === 0) $add('NO_CORES', 10);

        $fim = $behavior['firstInteractionMs'] ?? null;
        if ($fim !== null) {
            if ($fim < 50) $add('INSTANT_INTERACTION', 25);
            elseif ($fim > 180000) $add('NO_INTERACTION', 15);
        }
        $pm = $behavior['pointerMoves'] ?? null;
        if ($pm !== null && $pm < 3) $add('FEW_POINTER_MOVES', 20);
        if (array_key_exists('dtVariance', $behavior) && $behavior['dtVariance'] === 0) $add('UNIFORM_TIMING', 25);
        if (($behavior['reversals'] ?? null) !== null && $behavior['reversals'] > 8) $add('TOO_MANY_REVERSALS', 15);
        if (($behavior['durationMs'] ?? null) !== null && $behavior['durationMs'] < 100) $add('TOO_FAST', 20);
        if (($behavior['keyEvents'] ?? null) === 0 && $pm !== null && $pm > 10) $add('NO_KEYS', 5);

        $score = max(0, min(100, $score));
        $verdict = $score >= $bot ? 'bot' : ($score >= $suspicious ? 'suspicious' : 'human');
        return ['score' => $score, 'verdict' => $verdict, 'codes' => $codes];
    }
}
