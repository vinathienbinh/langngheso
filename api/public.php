<?php
require __DIR__ . '/lib.php';
$r = $_GET['r'] ?? '';
header('Access-Control-Allow-Origin: ' . site_origin());
if ($r === 'news' || $r === 'faq') {
    $items = array_values(array_filter(read_json($r, []), function ($x) { return !empty($x['published']); }));
    if ($r === 'news') usort($items, function ($x, $y) { return strcmp($y['date'], $x['date']); });
    $items = array_map(function ($x) { unset($x['published'], $x['created'], $x['updated']); return $x; }, $items);
    send_json(['ok' => true, 'items' => array_slice($items, 0, 50)]);
}
fail('Không rõ yêu cầu.', 404);
