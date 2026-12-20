<?php
// Làng Nghề Số • Người cập nhật từng làng (ví dụ chủ tịch làng nghề).
// - Quản trị viên tạo tài khoản theo làng, ghi ngày ký cam kết bảo mật; hệ thống cấp mã kích hoạt dùng một lần.
//   Người nhận tự đặt mật khẩu bằng mã đó, quản trị viên không biết mật khẩu.
// - Mỗi người chỉ thấy và đề xuất sửa dữ liệu làng của mình. Không thấy doanh thu, địa chỉ,
//   số điện thoại của hộ chưa đồng ý (câu 22), và không thấy hộ đã từ chối hoặc rút đồng ý.
// - Mọi thay đổi là đề xuất, chờ quản trị viên duyệt mới ghi vào dữ liệu. Bảng de_xuat_sua là lịch sử: ai sửa gì, lúc nào, ai duyệt.
// Phiên của người cập nhật (lns_lang) tách hẳn phiên quản trị (lns_admin).
ini_set('display_errors', '0');
require __DIR__ . '/lib.php';

const CN_LANG = ['VP' => 'Lụa Vạn Phúc', 'BT' => 'Gốm Bát Tràng', 'TT' => 'Mộc Chàng Sơn', 'NC' => 'Nón Chuông', 'CM' => 'Khảm trai Chuyên Mỹ'];
// Trường của hộ được phép đề xuất sửa => [nhãn, độ dài tối đa]
const CN_HO = [
    'ten_co_so' => ['Tên cơ sở', 200], 'san_pham_chinh' => ['Sản phẩm chính', 3000], 'chung_nhan' => ['Chứng nhận', 300],
    'kenh_ban' => ['Kênh bán hàng', 300], 'website' => ['Trang web', 300], 'nguoi_lam_nghe' => ['Số người làm nghề', 6],
    'nang_luc' => ['Năng lực sản xuất', 300], 'da_xuat_khau' => ['Đã xuất khẩu', 20], 'muon_xuat_khau' => ['Muốn xuất khẩu', 30],
    'ghi_chu' => ['Ghi chú', 2000],
];
// Trường của làng được phép đề xuất sửa (số liệu phải kèm nguồn)
const CN_LANG_COT = ['xa_phuong' => ['Xã, phường', 160], 'so_ho' => ['Số hộ làm nghề', 8], 'lao_dong' => ['Số lao động', 8], 'nghe_nhan' => ['Số nghệ nhân', 8]];
const CN_SO = ['nguoi_lam_nghe', 'so_ho', 'lao_dong', 'nghe_nhan'];

function cn_db() {
    $f = data_dir() . '/villages-db.json';
    $c = is_file($f) ? json_decode(file_get_contents($f), true) : null;
    if (!$c) fail('Kho dữ liệu chưa sẵn sàng.', 409);
    $db = new PDO('mysql:host=' . $c['host'] . ';port=3306;dbname=' . $c['db'] . ';charset=utf8mb4', $c['user'], $c['password'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_EMULATE_PREPARES => false,
        PDO::ATTR_TIMEOUT => 5, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
    if (!$db->query("SHOW TABLES LIKE 'dong_y'")->fetch()) fail('Kho dữ liệu chưa được tạo. Quản trị viên cần bấm "Tạo 6 bảng" ở mục Số hoá.', 409);
    $db->exec("CREATE TABLE IF NOT EXISTS de_xuat_sua(
        id INT AUTO_INCREMENT PRIMARY KEY, loai VARCHAR(8) NOT NULL, ma VARCHAR(12) NOT NULL, ma_lang VARCHAR(4) NOT NULL,
        truong VARCHAR(40) NOT NULL, gia_tri_cu TEXT NULL, gia_tri_moi TEXT NULL, nguon VARCHAR(500) NOT NULL DEFAULT '',
        nguoi VARCHAR(40) NOT NULL, luc TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        trang_thai VARCHAR(10) NOT NULL DEFAULT 'cho', nguoi_duyet VARCHAR(60) NOT NULL DEFAULT '', luc_duyet DATETIME NULL, ly_do VARCHAR(300) NOT NULL DEFAULT '',
        KEY(trang_thai), KEY(ma_lang)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
    return $db;
}
// Hộ còn đồng ý tham gia (câu 19) và chưa rút; kèm c22 để biết có được thấy số điện thoại.
const CN_DY = "SELECT x.ma_ho,x.c19,x.c22,x.ngay_rut FROM dong_y x JOIN (SELECT ma_ho, MAX(ngay) n FROM dong_y GROUP BY ma_ho) m ON m.ma_ho=x.ma_ho AND m.n=x.ngay";

function cn_users() { return read_json('nguoi-cap-nhat', []); }
function cn_save_users($u) { write_json('nguoi-cap-nhat', $u); }
function cn_find($ten) { foreach (cn_users() as $i => $u) if ($u['ten_dang_nhap'] === $ten) return $i; return -1; }
function cn_ten($v) {
    $v = strtolower(trim((string)$v));
    if (!preg_match('/^[a-z0-9._-]{4,32}$/D', $v)) fail('Tên đăng nhập 4–32 ký tự: chữ không dấu, số, dấu chấm, gạch.');
    return $v;
}
function cn_lang($v) { $v = strtoupper(trim((string)$v)); if (!isset(CN_LANG[$v])) fail('Mã làng không hợp lệ.'); return $v; }

// Phiên riêng cho người cập nhật
function cn_session() {
    session_save_path(data_dir() . '/sessions');
    session_name('lns_lang');
    session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'secure' => is_https(), 'httponly' => true, 'samesite' => 'Strict']);
    ini_set('session.use_strict_mode', '1');
    session_start();
    if (!empty($_SESSION['lang_uid']) && (time() - ($_SESSION['seen'] ?? 0)) > 3600) { $_SESSION = []; session_regenerate_id(true); }
    $_SESSION['seen'] = time();
    if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(16));
}
function cn_me() {
    $ten = $_SESSION['lang_uid'] ?? '';
    $i = $ten ? cn_find($ten) : -1;
    if ($i < 0) fail('Bạn cần đăng nhập.', 401);
    $u = cn_users()[$i];
    if (empty($u['hoat_dong'])) { $_SESSION = []; fail('Tài khoản đã bị khoá. Liên hệ quản trị viên.', 403); }
    return $u;
}
function cn_csrf() {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') fail('Phương thức không hợp lệ.', 405);
    if (!hash_equals($_SESSION['csrf'] ?? '', $_SERVER['HTTP_X_CSRF'] ?? '')) fail('Phiên làm việc đã hết hạn. Hãy tải lại trang.', 403);
}
function cn_pub($u) {
    return ['ten_dang_nhap' => $u['ten_dang_nhap'], 'ho_ten' => $u['ho_ten'], 'chuc_vu' => $u['chuc_vu'], 'ma_lang' => $u['ma_lang'],
        'ten_lang' => CN_LANG[$u['ma_lang']], 'ngay_cam_ket' => $u['ngay_cam_ket'], 'hoat_dong' => !empty($u['hoat_dong']),
        'da_kich_hoat' => !empty($u['hash']), 'dang_nhap_cuoi' => $u['dang_nhap_cuoi'] ?? '', 'tao_luc' => $u['tao_luc'] ?? ''];
}

// ===== Người cập nhật =====
function cn_editor($a) {
    cn_session();
    $b = body();
    if ($a === 'toi') {
        if (empty($_SESSION['lang_uid'])) send_json(['ok' => true, 'dang_nhap' => false, 'csrf' => $_SESSION['csrf']]);
        send_json(['ok' => true, 'dang_nhap' => true, 'toi' => cn_pub(cn_me()), 'csrf' => $_SESSION['csrf']]);
    }
    if ($a === 'kich_hoat') {
        cn_csrf(); throttle_check();
        $ten = cn_ten($b['ten_dang_nhap'] ?? '');
        $users = cn_users(); $i = cn_find($ten);
        $u = $i >= 0 ? $users[$i] : null;
        if (!$u || empty($u['ma_kh_hash']) || ($u['ma_kh_han'] ?? 0) < time() || !password_verify((string)($b['ma'] ?? ''), $u['ma_kh_hash'])) {
            throttle_fail(); fail('Tên đăng nhập hoặc mã kích hoạt không đúng, hoặc mã đã hết hạn.');
        }
        $pass = (string)($b['mat_khau'] ?? '');
        if (mb_strlen($pass) < 10) fail('Mật khẩu cần ít nhất 10 ký tự.');
        if (empty($b['dong_y_quy_tac'])) fail('Cần xác nhận đã đọc và đồng ý quy tắc bảo mật.');
        $users[$i]['hash'] = password_hash($pass, PASSWORD_DEFAULT);
        $users[$i]['ma_kh_hash'] = ''; $users[$i]['ma_kh_han'] = 0;
        $users[$i]['xac_nhan_quy_tac'] = date('c');
        cn_save_users($users); throttle_clear();
        session_regenerate_id(true); $_SESSION['lang_uid'] = $ten; $_SESSION['csrf'] = bin2hex(random_bytes(16));
        log_event('Người cập nhật ' . $ten . ' kích hoạt tài khoản');
        send_json(['ok' => true, 'toi' => cn_pub($users[$i]), 'csrf' => $_SESSION['csrf']]);
    }
    if ($a === 'dang_nhap') {
        cn_csrf(); throttle_check();
        $ten = strtolower(trim((string)($b['ten_dang_nhap'] ?? '')));
        $users = cn_users(); $i = cn_find($ten);
        $ok = $i >= 0 && !empty($users[$i]['hash']) && password_verify((string)($b['mat_khau'] ?? ''), $users[$i]['hash']);
        if (!$ok) { throttle_fail(); fail('Tên đăng nhập hoặc mật khẩu không đúng.'); }
        if (empty($users[$i]['hoat_dong'])) fail('Tài khoản đã bị khoá. Liên hệ quản trị viên.', 403);
        $users[$i]['dang_nhap_cuoi'] = date('c'); cn_save_users($users); throttle_clear();
        session_regenerate_id(true); $_SESSION['lang_uid'] = $ten; $_SESSION['csrf'] = bin2hex(random_bytes(16));
        send_json(['ok' => true, 'toi' => cn_pub($users[$i]), 'csrf' => $_SESSION['csrf']]);
    }
    if ($a === 'dang_xuat') { cn_csrf(); $_SESSION = []; session_regenerate_id(true); send_json(['ok' => true]); }

    $u = cn_me(); $ml = $u['ma_lang']; $db = cn_db();
    if ($a === 'du_lieu') {
        $q = $db->prepare('SELECT ma,ten,nghe,xa_phuong,so_ho,lao_dong,nghe_nhan,nguon FROM lang_nghe WHERE ma=?'); $q->execute([$ml]);
        $lang = $q->fetch();
        $cols = implode(',', array_map(function ($c) { return 'h.`' . $c . '`'; }, array_keys(CN_HO)));
        $q = $db->prepare("SELECT h.ma_ho, $cols, h.dien_thoai, d.c22 FROM ho_co_so h JOIN (" . CN_DY . ") d ON d.ma_ho=h.ma_ho
            WHERE h.ma_lang=? AND d.c19=1 AND d.ngay_rut IS NULL ORDER BY h.ma_ho");
        $q->execute([$ml]); $ho = $q->fetchAll();
        foreach ($ho as &$h) { if ((int)$h['c22'] !== 1) $h['dien_thoai'] = ''; unset($h['c22']); }
        unset($h);
        $q = $db->prepare("SELECT id,loai,ma,truong,gia_tri_cu,gia_tri_moi,nguon,luc,trang_thai,ly_do FROM de_xuat_sua WHERE nguoi=? ORDER BY id DESC LIMIT 100");
        $q->execute([$u['ten_dang_nhap']]);
        send_json(['ok' => true, 'lang_nghe' => $lang, 'ho' => $ho, 'de_xuat' => $q->fetchAll(),
            'truong_ho' => CN_HO, 'truong_lang' => CN_LANG_COT]);
    }
    if ($a === 'de_xuat') {
        cn_csrf();
        $loai = ($b['loai'] ?? '') === 'lang' ? 'lang' : 'ho';
        $thay = is_array($b['thay_doi'] ?? null) ? $b['thay_doi'] : [];
        $nguon = clean_text($b['nguon'] ?? '', 500);
        if (!$thay) fail('Chưa có thay đổi nào.');
        if ($loai === 'lang') {
            $ma = $ml; $map = CN_LANG_COT;
            $q = $db->prepare('SELECT * FROM lang_nghe WHERE ma=?'); $q->execute([$ml]); $cu = $q->fetch();
        } else {
            $ma = strtoupper(trim((string)($b['ma'] ?? ''))); $map = CN_HO;
            if (!preg_match('/^' . $ml . '-\d{3}$/D', $ma)) fail('Hộ này không thuộc làng của bạn.', 403);
            $q = $db->prepare("SELECT h.* FROM ho_co_so h JOIN (" . CN_DY . ") d ON d.ma_ho=h.ma_ho WHERE h.ma_ho=? AND d.c19=1 AND d.ngay_rut IS NULL");
            $q->execute([$ma]); $cu = $q->fetch();
        }
        if (!$cu) fail('Không tìm thấy dữ liệu để sửa.', 404);
        $ins = $db->prepare('INSERT INTO de_xuat_sua(loai,ma,ma_lang,truong,gia_tri_cu,gia_tri_moi,nguon,nguoi) VALUES (?,?,?,?,?,?,?,?)');
        $n = 0;
        foreach ($thay as $truong => $moi) {
            if (!isset($map[$truong])) continue;
            $moi = clean_text($moi, $map[$truong][1]);
            if (in_array($truong, CN_SO, true) && $moi !== '' && !preg_match('/^\d{1,7}$/D', $moi)) fail($map[$truong][0] . ' phải là số.');
            if ((string)($cu[$truong] ?? '') === $moi) continue;
            if ($loai === 'lang' && in_array($truong, CN_SO, true) && mb_strlen($nguon) < 8) fail('Số liệu của làng cần ghi nguồn (văn bản, báo cáo của cơ quan nhà nước hoặc đợt khảo sát).');
            if ($truong === 'website' && $moi !== '' && !preg_match('#^https?://#i', $moi)) fail('Trang web phải bắt đầu bằng http:// hoặc https://');
            $ins->execute([$loai, $ma, $ml, $truong, (string)($cu[$truong] ?? ''), $moi, $nguon, $u['ten_dang_nhap']]); $n++;
        }
        if (!$n) fail('Không có gì khác với dữ liệu hiện tại.');
        send_json(['ok' => true, 'so_de_xuat' => $n]);
    }
    fail('Không rõ yêu cầu.', 404);
}

// ===== Quản trị viên =====
function cn_admin($a) {
    start_session(); require_login();
    $b = body();
    if ($a === 'tk_ds') send_json(['ok' => true, 'tai_khoan' => array_map('cn_pub', cn_users()), 'lang' => CN_LANG]);
    if ($a === 'cho_duyet' || $a === 'lich_su') {
        $db = cn_db();
        $sql = 'SELECT id,loai,ma,ma_lang,truong,gia_tri_cu,gia_tri_moi,nguon,nguoi,luc,trang_thai,nguoi_duyet,luc_duyet,ly_do FROM de_xuat_sua '
            . ($a === 'cho_duyet' ? "WHERE trang_thai='cho' ORDER BY id" : 'ORDER BY id DESC LIMIT 300');
        send_json(['ok' => true, 'ds' => $db->query($sql)->fetchAll(), 'nhan' => array_map(function ($v) { return $v[0]; }, CN_HO + CN_LANG_COT)]);
    }
    require_post_csrf();
    if ($a === 'tk_tao' || $a === 'tk_ma_moi') {
        $users = cn_users();
        if ($a === 'tk_tao') {
            $ten = cn_ten($b['ten_dang_nhap'] ?? '');
            if (cn_find($ten) >= 0) fail('Tên đăng nhập đã có.');
            $ho_ten = clean_text($b['ho_ten'] ?? '', 120); if (mb_strlen($ho_ten) < 3) fail('Cần ghi họ tên người được cấp quyền.');
            $ngay = (string)($b['ngay_cam_ket'] ?? '');
            if (!preg_match('/^\d{4}-\d{2}-\d{2}$/D', $ngay)) fail('Cần ghi ngày ký cam kết bảo mật dữ liệu. Chưa ký cam kết thì chưa cấp quyền.');
            $users[] = ['ten_dang_nhap' => $ten, 'ho_ten' => $ho_ten, 'chuc_vu' => clean_text($b['chuc_vu'] ?? '', 120),
                'ma_lang' => cn_lang($b['ma_lang'] ?? ''), 'ngay_cam_ket' => $ngay, 'hoat_dong' => true, 'hash' => '', 'tao_luc' => date('c')];
            $i = count($users) - 1;
        } else {
            $i = cn_find(strtolower((string)($b['ten_dang_nhap'] ?? ''))); if ($i < 0) fail('Không có tài khoản này.', 404);
            $users[$i]['hash'] = '';
        }
        $ma = strtoupper(substr(bin2hex(random_bytes(6)), 0, 4) . '-' . substr(bin2hex(random_bytes(6)), 0, 4) . '-' . substr(bin2hex(random_bytes(6)), 0, 4));
        $users[$i]['ma_kh_hash'] = password_hash($ma, PASSWORD_DEFAULT);
        $users[$i]['ma_kh_han'] = time() + 7 * 86400;
        cn_save_users($users);
        log_event(($a === 'tk_tao' ? 'Tạo' : 'Cấp lại mã cho') . ' người cập nhật ' . $users[$i]['ten_dang_nhap'] . ' (' . $users[$i]['ma_lang'] . ')');
        send_json(['ok' => true, 'ma_kich_hoat' => $ma, 'han' => date('d/m/Y', $users[$i]['ma_kh_han']), 'tai_khoan' => cn_pub($users[$i])]);
    }
    if ($a === 'tk_khoa') {
        $users = cn_users(); $i = cn_find(strtolower((string)($b['ten_dang_nhap'] ?? ''))); if ($i < 0) fail('Không có tài khoản này.', 404);
        $users[$i]['hoat_dong'] = empty($users[$i]['hoat_dong']);
        cn_save_users($users);
        log_event(($users[$i]['hoat_dong'] ? 'Mở khoá' : 'Khoá') . ' người cập nhật ' . $users[$i]['ten_dang_nhap']);
        send_json(['ok' => true, 'tai_khoan' => cn_pub($users[$i])]);
    }
    $db = cn_db();
    if ($a === 'duyet') {
        $ids = array_values(array_filter(array_map('intval', (array)($b['ids'] ?? []))));
        $ok = !empty($b['dong_y']); $ly_do = clean_text($b['ly_do'] ?? '', 300);
        if (!$ids) fail('Chưa chọn đề xuất nào.');
        $nguoi_duyet = (string)($_SESSION['uid'] ?? 'quản trị');
        $db->beginTransaction();
        $get = $db->prepare("SELECT * FROM de_xuat_sua WHERE id=? AND trang_thai='cho' FOR UPDATE");
        $set = $db->prepare('UPDATE de_xuat_sua SET trang_thai=?, nguoi_duyet=?, luc_duyet=NOW(), ly_do=? WHERE id=?');
        $n = 0;
        foreach ($ids as $id) {
            $get->execute([$id]); $d = $get->fetch(); if (!$d) continue;
            if ($ok) {
                if ($d['loai'] === 'lang' && isset(CN_LANG_COT[$d['truong']])) {
                    $v = in_array($d['truong'], CN_SO, true) ? ($d['gia_tri_moi'] === '' ? null : (int)$d['gia_tri_moi']) : $d['gia_tri_moi'];
                    $db->prepare('UPDATE lang_nghe SET `' . $d['truong'] . '`=? WHERE ma=?')->execute([$v, $d['ma']]);
                    if ($d['nguon'] !== '') $db->prepare("UPDATE lang_nghe SET nguon=CONCAT(COALESCE(nguon,''), IF(COALESCE(nguon,'')='', '', '\n'), ?) WHERE ma=?")
                        ->execute([date('d/m/Y') . ' (' . $d['truong'] . '): ' . $d['nguon'], $d['ma']]);
                } elseif ($d['loai'] === 'ho' && isset(CN_HO[$d['truong']])) {
                    $db->prepare('UPDATE ho_co_so SET `' . $d['truong'] . '`=? WHERE ma_ho=?')->execute([$d['gia_tri_moi'], $d['ma']]);
                } else continue;
            }
            $set->execute([$ok ? 'duyet' : 'tu_choi', $nguoi_duyet, $ly_do, $id]); $n++;
        }
        $db->commit();
        log_event(($ok ? 'Duyệt ' : 'Từ chối ') . $n . ' đề xuất sửa dữ liệu làng');
        send_json(['ok' => true, 'so' => $n]);
    }
    fail('Không rõ yêu cầu.', 404);
}

try {
    $a = (string)($_GET['a'] ?? '');
    if (in_array($a, ['tk_ds', 'tk_tao', 'tk_ma_moi', 'tk_khoa', 'cho_duyet', 'lich_su', 'duyet'], true)) cn_admin($a);
    cn_editor($a);
} catch (PDOException $e) {
    fail('Lỗi cơ sở dữ liệu. Thử lại sau.', 500);
}
