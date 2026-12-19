<?php
// Thư viện dùng chung cho phần quản trị Làng Nghề Số. Viết cho PHP 7.4 trở lên.
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === 'lib.php') { http_response_code(404); exit; }

function data_dir() {
    // Dữ liệu nằm ngoài thư mục web công khai: /home/<tài khoản>/langngheso-data
    $d = getenv('LNS_DATA_DIR') ?: dirname(__DIR__, 3) . '/langngheso-data';
    if (!is_dir($d)) { @mkdir($d, 0700, true); }
    if (!is_dir($d . '/sessions')) { @mkdir($d . '/sessions', 0700, true); }
    if (!file_exists($d . '/.htaccess')) { @file_put_contents($d . '/.htaccess', "Require all denied\nDeny from all\n"); }
    return $d;
}

function read_json($name, $default) {
    $f = data_dir() . '/' . $name . '.json';
    if (!file_exists($f)) return $default;
    $fh = fopen($f, 'r');
    if (!$fh) return $default;
    flock($fh, LOCK_SH);
    $raw = stream_get_contents($fh);
    flock($fh, LOCK_UN);
    fclose($fh);
    $v = json_decode($raw, true);
    return $v === null ? $default : $v;
}

function write_json($name, $value) {
    $f = data_dir() . '/' . $name . '.json';
    $tmp = $f . '.' . bin2hex(random_bytes(4)) . '.tmp';
    file_put_contents($tmp, json_encode($value, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT), LOCK_EX);
    @chmod($tmp, 0600);
    rename($tmp, $f);
}

function is_https() {
    return (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
}

function host_name() {
    $h = strtolower($_SERVER['HTTP_HOST'] ?? 'localhost');
    return preg_replace('/:\d+$/', '', $h);
}

function site_origin() {
    return (is_https() ? 'https://' : 'http://') . ($_SERVER['HTTP_HOST'] ?? 'localhost');
}

function start_session() {
    if (session_status() === PHP_SESSION_ACTIVE) return;
    session_save_path(data_dir() . '/sessions');
    session_name('lns_admin');
    session_set_cookie_params([
        'lifetime' => 0, 'path' => '/', 'secure' => is_https(),
        'httponly' => true, 'samesite' => 'Strict',
    ]);
    ini_set('session.use_strict_mode', '1');
    ini_set('session.gc_maxlifetime', '7200');
    session_start();
    // Tự đăng xuất sau 2 giờ không thao tác
    if (!empty($_SESSION['uid']) && (time() - ($_SESSION['seen'] ?? 0)) > 7200) {
        $_SESSION = [];
        session_regenerate_id(true);
    }
    $_SESSION['seen'] = time();
    if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(16));
}

function send_json($data, $code = 200) {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function fail($msg, $code = 400) { send_json(['ok' => false, 'error' => $msg], $code); }

function body() {
    static $b = null;
    if ($b === null) {
        $b = json_decode(file_get_contents('php://input'), true);
        if (!is_array($b)) $b = [];
    }
    return $b;
}

function require_post_csrf() {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') fail('Phương thức không hợp lệ.', 405);
    $t = $_SERVER['HTTP_X_CSRF'] ?? '';
    if (!hash_equals($_SESSION['csrf'] ?? '', $t)) fail('Phiên làm việc đã hết hạn. Hãy tải lại trang.', 403);
}

function require_login() {
    if (empty($_SESSION['uid'])) fail('Bạn cần đăng nhập.', 401);
}

function client_ip_key() {
    return substr(hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? '') . '|lns'), 0, 16);
}

function masked_ip() {
    $ip = $_SERVER['REMOTE_ADDR'] ?? '';
    if (strpos($ip, ':') !== false) return implode(':', array_slice(explode(':', $ip), 0, 3)) . ':…';
    $p = explode('.', $ip);
    return count($p) === 4 ? "$p[0].$p[1].$p[2].x" : '';
}

// Giới hạn số lần đăng nhập sai: 5 lần trong 15 phút cho mỗi địa chỉ mạng
function throttle_check() {
    $a = read_json('attempts', []);
    $k = client_ip_key();
    $now = time();
    $list = array_values(array_filter($a[$k] ?? [], function ($t) use ($now) { return $t > $now - 900; }));
    if (count($list) >= 5) fail('Đăng nhập sai quá nhiều lần. Hãy thử lại sau 15 phút.', 429);
}
function throttle_fail() {
    $a = read_json('attempts', []);
    $k = client_ip_key();
    $a[$k] = array_slice(array_merge($a[$k] ?? [], [time()]), -10);
    write_json('attempts', $a);
}
function throttle_clear() {
    $a = read_json('attempts', []);
    unset($a[client_ip_key()]);
    write_json('attempts', $a);
}

function log_event($what) {
    $log = read_json('log', []);
    array_unshift($log, ['t' => date('c'), 'what' => $what, 'ip' => masked_ip(),
        'ua' => substr($_SERVER['HTTP_USER_AGENT'] ?? '', 0, 120)]);
    write_json('log', array_slice($log, 0, 100));
}

function b64u_enc($bin) { return rtrim(strtr(base64_encode($bin), '+/', '-_'), '='); }
function b64u_dec($s) {
    $s = strtr((string)$s, '-_', '+/');
    $pad = strlen($s) % 4;
    if ($pad) $s .= str_repeat('=', 4 - $pad);
    $r = base64_decode($s, true);
    return $r === false ? '' : $r;
}

function clean_text($s, $max) {
    $s = trim((string)$s);
    $s = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $s);
    return mb_substr($s, 0, $max);
}
