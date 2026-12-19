<?php
require __DIR__ . '/lib.php';
start_session();
require_login();

$a = $_GET['a'] ?? '';
$kinds = ['news' => 'Tin tức', 'faq' => 'Câu hỏi cho trợ lý'];

function new_id() { return date('ymd') . '-' . bin2hex(random_bytes(3)); }

if (preg_match('/^(news|faq)_(list|save|delete)$/', $a, $m)) {
    $kind = $m[1]; $op = $m[2];
    $items = read_json($kind, []);
    if ($op === 'list') send_json(['ok' => true, 'items' => $items]);
    require_post_csrf();
    $b = body();
    if ($op === 'delete') {
        $id = (string)($b['id'] ?? '');
        $items = array_values(array_filter($items, function ($x) use ($id) { return $x['id'] !== $id; }));
        write_json($kind, $items);
        log_event('Xoá ' . mb_strtolower($kinds[$kind]));
        send_json(['ok' => true, 'items' => $items]);
    }
    if ($kind === 'news') {
        $rec = ['title' => clean_text($b['title'] ?? '', 200), 'date' => clean_text($b['date'] ?? '', 10),
            'body' => clean_text($b['body'] ?? '', 5000), 'source' => clean_text($b['source'] ?? '', 300),
            'source_url' => clean_text($b['source_url'] ?? '', 500), 'published' => !empty($b['published'])];
        if ($rec['title'] === '' || $rec['body'] === '') fail('Cần nhập tiêu đề và nội dung.');
        if ($rec['source_url'] !== '' && !preg_match('#^https://#i', $rec['source_url'])) fail('Đường dẫn nguồn phải bắt đầu bằng https://');
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $rec['date'])) $rec['date'] = date('Y-m-d');
    } else {
        $rec = ['q' => clean_text($b['q'] ?? '', 300), 'a' => clean_text($b['a'] ?? '', 3000),
            'keywords' => clean_text($b['keywords'] ?? '', 300), 'published' => !empty($b['published'])];
        if ($rec['q'] === '' || $rec['a'] === '') fail('Cần nhập câu hỏi và câu trả lời.');
    }
    $id = (string)($b['id'] ?? '');
    $found = false;
    foreach ($items as $i => $x) if ($id !== '' && $x['id'] === $id) { $items[$i] = array_merge($x, $rec, ['updated' => date('c')]); $found = true; }
    if (!$found) array_unshift($items, array_merge(['id' => new_id(), 'created' => date('c')], $rec));
    write_json($kind, $items);
    log_event(($found ? 'Sửa ' : 'Thêm ') . mb_strtolower($kinds[$kind]));
    send_json(['ok' => true, 'items' => $items]);
}
fail('Không rõ yêu cầu.', 404);
