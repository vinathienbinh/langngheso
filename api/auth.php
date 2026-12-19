<?php
require __DIR__ . '/lib.php';
require __DIR__ . '/webauthn.php';
start_session();

$a = $_GET['a'] ?? '';
$cfg = read_json('config', null);

function public_status($cfg) {
    $keys = read_json('passkeys', []);
    return ['ok' => true,
        'setup_needed' => $cfg === null,
        'logged_in' => !empty($_SESSION['uid']),
        'user' => $_SESSION['uid'] ?? null,
        'csrf' => $_SESSION['csrf'],
        'has_passkeys' => count($keys) > 0];
}

function login_ok($user, $how) {
    session_regenerate_id(true);
    $_SESSION['uid'] = $user;
    $_SESSION['seen'] = time();
    $_SESSION['csrf'] = bin2hex(random_bytes(16));
    throttle_clear();
    log_event('Đăng nhập bằng ' . $how);
}

try {
switch ($a) {
case 'status':
    send_json(public_status($cfg));

case 'setup':
    require_post_csrf();
    if ($cfg !== null) fail('Tài khoản quản trị đã được tạo.');
    throttle_check();
    $setup = read_json('setup', null);
    $b = body();
    if (!$setup || time() > ($setup['expires'] ?? 0)) fail('Mã khởi tạo đã hết hạn. Hãy liên hệ người dựng web để cấp mã mới.');
    if (!password_verify((string)($b['code'] ?? ''), $setup['hash'])) { throttle_fail(); fail('Mã khởi tạo không đúng.'); }
    $user = clean_text($b['username'] ?? '', 40);
    $pass = (string)($b['password'] ?? '');
    if (!preg_match('/^[a-zA-Z0-9._-]{3,40}$/', $user)) fail('Tên đăng nhập dài 3 đến 40 ký tự, chỉ gồm chữ không dấu, số, dấu chấm, gạch.');
    if (mb_strlen($pass) < 10) fail('Mật khẩu cần ít nhất 10 ký tự.');
    write_json('config', ['user' => $user, 'hash' => password_hash($pass, PASSWORD_DEFAULT), 'created' => date('c')]);
    @unlink(data_dir() . '/setup.json');
    login_ok($user, 'mật khẩu (lần đầu)');
    send_json(public_status(read_json('config', null)));

case 'login':
    require_post_csrf();
    if ($cfg === null) fail('Chưa tạo tài khoản quản trị.');
    throttle_check();
    $b = body();
    $okUser = hash_equals($cfg['user'], (string)($b['username'] ?? ''));
    $okPass = password_verify((string)($b['password'] ?? ''), $cfg['hash']);
    if (!$okUser || !$okPass) { throttle_fail(); log_event('Đăng nhập sai'); fail('Tên đăng nhập hoặc mật khẩu không đúng.', 401); }
    login_ok($cfg['user'], 'mật khẩu');
    send_json(public_status($cfg));

case 'logout':
    require_post_csrf();
    $_SESSION = [];
    session_regenerate_id(true);
    $_SESSION['csrf'] = bin2hex(random_bytes(16));
    send_json(public_status($cfg));

case 'passkey_login_options':
    require_post_csrf();
    if ($cfg === null) fail('Chưa tạo tài khoản quản trị.');
    throttle_check();
    $_SESSION['wa_get'] = random_bytes(32);
    $allow = array_map(function ($k) { return ['type' => 'public-key', 'id' => $k['id']]; }, read_json('passkeys', []));
    if (!$allow) fail('Chưa có thiết bị nào được đăng ký đăng nhập bằng khuôn mặt.');
    send_json(['ok' => true, 'challenge' => b64u_enc($_SESSION['wa_get']), 'rpId' => host_name(), 'allow' => $allow]);

case 'passkey_login_verify':
    require_post_csrf();
    throttle_check();
    $ch = $_SESSION['wa_get'] ?? null; unset($_SESSION['wa_get']);
    $b = body();
    $keys = read_json('passkeys', []);
    $idx = null;
    foreach ($keys as $i => $k) if (hash_equals($k['id'], (string)($b['id'] ?? ''))) $idx = $i;
    if ($idx === null) { throttle_fail(); fail('Thiết bị này chưa được đăng ký.', 401); }
    try { $count = wa_verify_assertion($b, $ch, $keys[$idx]); }
    catch (Exception $e) { throttle_fail(); log_event('Đăng nhập khuôn mặt thất bại'); fail('Không xác minh được: ' . $e->getMessage(), 401); }
    $keys[$idx]['count'] = $count;
    $keys[$idx]['last'] = date('c');
    write_json('passkeys', $keys);
    login_ok($cfg['user'], 'khuôn mặt/vân tay (' . $keys[$idx]['name'] . ')');
    send_json(public_status($cfg));

case 'passkey_register_options':
    require_post_csrf(); require_login();
    $_SESSION['wa_create'] = random_bytes(32);
    $exclude = array_map(function ($k) { return ['type' => 'public-key', 'id' => $k['id']]; }, read_json('passkeys', []));
    send_json(['ok' => true, 'challenge' => b64u_enc($_SESSION['wa_create']), 'rpId' => host_name(),
        'userId' => b64u_enc(hash('sha256', 'lns|' . $cfg['user'], true)), 'user' => $cfg['user'], 'exclude' => $exclude]);

case 'passkey_register_verify':
    require_post_csrf(); require_login();
    $ch = $_SESSION['wa_create'] ?? null; unset($_SESSION['wa_create']);
    $b = body();
    try { $cred = wa_verify_registration($b, $ch); }
    catch (Exception $e) { fail('Không đăng ký được: ' . $e->getMessage()); }
    $keys = read_json('passkeys', []);
    foreach ($keys as $k) if ($k['id'] === $cred['id']) fail('Thiết bị này đã được đăng ký.');
    $cred['name'] = clean_text($b['name'] ?? '', 60) ?: 'Thiết bị';
    $cred['added'] = date('c');
    $keys[] = $cred;
    write_json('passkeys', $keys);
    log_event('Thêm thiết bị đăng nhập khuôn mặt: ' . $cred['name']);
    send_json(['ok' => true]);

case 'passkey_list':
    require_login();
    send_json(['ok' => true, 'items' => array_map(function ($k) {
        return ['id' => $k['id'], 'name' => $k['name'], 'added' => $k['added'], 'last' => $k['last'] ?? null];
    }, read_json('passkeys', []))]);

case 'passkey_delete':
    require_post_csrf(); require_login();
    $id = (string)(body()['id'] ?? '');
    $keys = read_json('passkeys', []);
    $left = array_values(array_filter($keys, function ($k) use ($id) { return $k['id'] !== $id; }));
    write_json('passkeys', $left);
    log_event('Xoá một thiết bị đăng nhập khuôn mặt');
    send_json(['ok' => true]);

case 'change_password':
    require_post_csrf(); require_login();
    $b = body();
    if (!password_verify((string)($b['old'] ?? ''), $cfg['hash'])) fail('Mật khẩu hiện tại không đúng.');
    if (mb_strlen((string)($b['new'] ?? '')) < 10) fail('Mật khẩu mới cần ít nhất 10 ký tự.');
    $cfg['hash'] = password_hash((string)$b['new'], PASSWORD_DEFAULT);
    write_json('config', $cfg);
    log_event('Đổi mật khẩu');
    send_json(['ok' => true]);

case 'log':
    require_login();
    send_json(['ok' => true, 'items' => read_json('log', [])]);

default:
    fail('Không rõ yêu cầu.', 404);
}
} catch (Exception $e) {
    fail('Lỗi máy chủ.', 500);
}
