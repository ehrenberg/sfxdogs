<?php

declare(strict_types=1);

$file = $argv[1] ?? '';
$threshold = (float) ($argv[2] ?? '80');

if (!is_file($file)) {
    fwrite(STDERR, sprintf("Abdeckung: Datei %s fehlt.\n", $file));
    exit(1);
}

$report = simplexml_load_file($file);
$metrics = false === $report ? null : $report->xpath('/coverage/project/metrics');
$attributes = is_array($metrics) && isset($metrics[0]) ? $metrics[0]->attributes() : null;

if (null === $attributes) {
    fwrite(STDERR, sprintf("Abdeckung: Datei %s ist kein Clover Bericht.\n", $file));
    exit(1);
}

$statements = (int) $attributes['statements'];
$covered = (int) $attributes['coveredstatements'];
$percent = 0 === $statements ? 100.0 : $covered / $statements * 100;
$summary = sprintf(
    'Abdeckung: %.2f %% der Zeilen (%d von %d), Schwelle %.2f %%.',
    $percent,
    $covered,
    $statements,
    $threshold,
);

if ($percent < $threshold) {
    fwrite(STDERR, $summary . " Das ist zu wenig.\n");
    exit(1);
}

fwrite(STDOUT, $summary . "\n");
