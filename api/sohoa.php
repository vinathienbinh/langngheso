<?php
// Làng Nghề Số • Dữ liệu số hoá hộ nghề (nhiệm vụ 10, 21, 28).
// Sáu bảng theo kế hoạch: lang_nghe, ho_co_so, nghe_nhan, san_pham, tu_lieu, dong_y.
// Nhập CSV từ Google Sheets qua hai bước: xem trước rồi người quản trị chọn dòng để nhập.
// Chỉ công khai những gì hộ đã đồng ý ở câu 19–23. Doanh thu không bao giờ công khai.
ini_set('display_errors', '0');
require __DIR__ . '/lib.php';

const SH_LANG = [
    'VP' => ['Làng lụa Vạn Phúc', 'Dệt lụa'],
    'BT' => ['Làng gốm Bát Tràng', 'Gốm sứ'],
    'TT' => ['Làng mộc Chàng Sơn', 'Mộc'],
    'NC' => ['Làng nón Chuông', 'Làm nón lá'],
    'CM' => ['Làng khảm trai Chuyên Mỹ', 'Khảm trai'],
];

// Cột của bảng ho_co_so, lấy từ câu 1–18 của phiếu: tên cột => [mẫu đầu tiêu đề cột CSV, độ dài tối đa]
const SH_COT = [
    'ten_co_so'      => ['/^1\.\s/u', 200],
    'loai_hinh'      => ['/^2\.\s/u', 80],
    'dia_chi'        => ['/^3\.\s/u', 300],
    'dien_thoai'     => ['/^4\.\s/u', 40],
    'nhan_khau'      => ['/^5a\./u', 6],
    'nguoi_lam_nghe' => ['/^5b\./u', 6],
    'so_nam'         => ['/^6a\./u', 6],
    'truyen_nghe'    => ['/^6b\./u', 300],
    'san_pham_chinh' => ['/^7\.\s/u', 3000],
    'nguyen_lieu'    => ['/^8\.\s/u', 2000],
    'nang_luc'       => ['/^9\.\s/u', 300],
    'doanh_thu'      => ['/^10\.\s/u', 60],
    'chung_nhan'     => ['/^11\.\s/u', 300],
    'kenh_ban'       => ['/^12\.\s/u', 300],
    'da_xuat_khau'   => ['/^13a\./u', 20],
    'nuoc_xuat_khau' => ['/^13b\./u', 300],
    'muon_xuat_khau' => ['/^14a\./u', 30],
    'kho_khan'       => ['/^14b\./u', 2000],
    'website'        => ['/^15\.\s/u', 300],
    'co_nghe_nhan'   => ['/^16a\./u', 20],
    'nghe_nhan_ten'  => ['/^16b\./u', 300],
    'ky_thuat'       => ['/^17\.\s/u', 3000],
    'tu_lieu_cu'     => ['/^18\.\s/u', 3000],
    'ghi_chu'        => ['/^Ghi chú/u', 2000],
];
const SH_KHAC = [
    'ma_ho'          => '/^Mã hộ/u',
    'nguoi_khao_sat' => '/^Người khảo sát/u',
    'ngay_khao_sat'  => '/^Ngày khảo sát/u',
    'c19' => '/^19\.\s/u', 'c20' => '/^20\.\s/u', 'c21' => '/^21\.\s/u', 'c22' => '/^22\.\s/u', 'c23' => '/^23\.\s/u',
    'nguoi_dong_y'   => '/^Họ tên người đồng ý/u',
];

function sh_cfg() {
    $f = data_dir() . '/villages-db.json';
    return is_file($f) ? json_decode(file_get_contents($f), true) : null;
}
function sh_db() {
    $c = sh_cfg();
    if (!$c) fail('Chưa kết nối MySQL. Vào mục Làng nghề để kết nối trước.', 409);
    return new PDO('mysql:host=' . $c['host'] . ';port=3306;dbname=' . $c['db'] . ';charset=utf8mb4', $c['user'], $c['password'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_EMULATE_PREPARES => false,
        PDO::ATTR_TIMEOUT => 5, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
}
function sh_ready($db) {
    return (bool)$db->query("SHOW TABLES LIKE 'dong_y'")->fetch();
}

function sh_install($db) {
    $t = 'ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci';
    $db->exec("CREATE TABLE IF NOT EXISTS lang_nghe(
        ma VARCHAR(4) PRIMARY KEY, ten VARCHAR(160) NOT NULL, nghe VARCHAR(120) NOT NULL,
        xa_phuong VARCHAR(160) NOT NULL DEFAULT '', ten_cu VARCHAR(200) NOT NULL DEFAULT '', lich_su TEXT NULL,
        so_ho INT NULL, lao_dong INT NULL, nghe_nhan INT NULL, lat DECIMAL(9,6) NULL, lng DECIMAL(9,6) NULL,
        nguon TEXT NULL, cap_nhat TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP) $t");
    $cols = [];
    foreach (SH_COT as $k => $v) $cols[] = "`$k` " . ($v[1] > 400 ? 'TEXT NULL' : "VARCHAR({$v[1]}) NOT NULL DEFAULT ''");
    $db->exec("CREATE TABLE IF NOT EXISTS ho_co_so(
        ma_ho VARCHAR(12) PRIMARY KEY, ma_lang VARCHAR(4) NOT NULL, " . implode(',', $cols) . ",
        nguoi_khao_sat VARCHAR(120) NOT NULL DEFAULT '', ngay_khao_sat DATE NULL,
        cap_nhat TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        KEY(ma_lang), CONSTRAINT fk_ho_lang FOREIGN KEY(ma_lang) REFERENCES lang_nghe(ma)) $t");
    $db->exec("CREATE TABLE IF NOT EXISTS nghe_nhan(
        ma VARCHAR(16) PRIMARY KEY, ma_ho VARCHAR(12) NOT NULL, ho_ten VARCHAR(160) NOT NULL, danh_hieu VARCHAR(200) NOT NULL DEFAULT '',
        ky_thuat TEXT NULL, truyen_nghe VARCHAR(300) NOT NULL DEFAULT '', dong_y_cong_khai TINYINT(1) NOT NULL DEFAULT 0,
        cap_nhat TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        KEY(ma_ho), CONSTRAINT fk_nn_ho FOREIGN KEY(ma_ho) REFERENCES ho_co_so(ma_ho) ON DELETE CASCADE) $t");
    $db->exec("CREATE TABLE IF NOT EXISTS san_pham(
        ma VARCHAR(20) PRIMARY KEY, ma_ho VARCHAR(12) NOT NULL, ten_vi VARCHAR(200) NOT NULL, ten_en VARCHAR(200) NOT NULL DEFAULT '',
        nhom VARCHAR(120) NOT NULL DEFAULT '', chat_lieu VARCHAR(200) NOT NULL DEFAULT '', quy_cach VARCHAR(300) NOT NULL DEFAULT '',
        gia_le VARCHAR(60) NOT NULL DEFAULT '', gia_si VARCHAR(60) NOT NULL DEFAULT '', moq VARCHAR(60) NOT NULL DEFAULT '',
        chung_nhan VARCHAR(300) NOT NULL DEFAULT '', mo_ta_vi TEXT NULL, mo_ta_en TEXT NULL,
        cap_nhat TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        KEY(ma_ho), CONSTRAINT fk_sp_ho FOREIGN KEY(ma_ho) REFERENCES ho_co_so(ma_ho) ON DELETE CASCADE) $t");
    $db->exec("CREATE TABLE IF NOT EXISTS tu_lieu(
        ma VARCHAR(12) PRIMARY KEY, loai VARCHAR(40) NOT NULL, lien_quan VARCHAR(20) NOT NULL, tac_gia VARCHAR(160) NOT NULL DEFAULT '',
        ngay DATE NULL, link VARCHAR(500) NOT NULL DEFAULT '', quyen_su_dung VARCHAR(300) NOT NULL DEFAULT '', mo_ta TEXT NULL,
        cap_nhat TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP, KEY(lien_quan)) $t");
    $db->exec("CREATE TABLE IF NOT EXISTS dong_y(
        id INT AUTO_INCREMENT PRIMARY KEY, ma_ho VARCHAR(12) NOT NULL, ngay DATE NOT NULL,
        c19 TINYINT(1) NOT NULL, c20 TINYINT(1) NOT NULL, c21 TINYINT(1) NOT NULL, c22 TINYINT(1) NOT NULL, c23 TINYINT(1) NOT NULL,
        nguoi_dong_y VARCHAR(160) NOT NULL DEFAULT '', nguoi_khao_sat VARCHAR(120) NOT NULL DEFAULT '', ngay_rut DATE NULL,
        nhap_luc TIMESTAMP DEFAULT CURRENT_TIMESTAMP, UNIQUE KEY(ma_ho, ngay)) $t");
    $q = $db->prepare('INSERT IGNORE INTO lang_nghe(ma,ten,nghe) VALUES (?,?,?)');
    foreach (SH_LANG as $ma => $v) $q->execute([$ma, $v[0], $v[1]]);
}

// ---------- Đọc CSV ----------
function sh_yes($v) {
    $v = mb_strtolower(trim((string)$v), 'UTF-8');
    if ($v === 'có' || $v === 'co' || $v === 'yes') return 1;
    if ($v === 'không' || $v === 'khong' || $v === 'no') return 0;
    return null;
}
function sh_date($v) {
    $v = trim((string)$v);
    if ($v === '') return null;
    if (preg_match('/^(\d{4})-(\d{1,2})-(\d{1,2})/', $v, $m)) { $y = $m[1]; $mo = $m[2]; $d = $m[3]; }
    elseif (preg_match('/^(\d{1,2})\/(\d{1,2})\/(\d{4})/', $v, $m)) { $d = $m[1]; $mo = $m[2]; $y = $m[3]; }
    else return null;
    return checkdate((int)$mo, (int)$d, (int)$y) ? sprintf('%04d-%02d-%02d', $y, $mo, $d) : null;
}
function sh_parse($csv) {
    if (!is_string($csv) || $csv === '' || strlen($csv) > 3000000) fail('Cần file CSV dưới 3 MB.');
    $csv = preg_replace('/^\xEF\xBB\xBF/', '', $csv);
    if (!mb_check_encoding($csv, 'UTF-8')) fail('File cần lưu dạng UTF-8 (Google Sheets: Tệp → Tải xuống → CSV).');
    $fh = fopen('php://temp', 'r+');
    fwrite($fh, $csv); rewind($fh);
    $head = fgetcsv($fh, 0, ',', '"', '');
    if (!$head) fail('File trống.');
    $map = [];
    foreach ($head as $i => $h) {
        $h = trim($h);
        foreach (SH_KHAC as $k => $re) if (!isset($map[$k]) && preg_match($re, $h)) $map[$k] = $i;
        foreach (SH_COT as $k => $v) if (!isset($map[$k]) && preg_match($v[0], $h)) $map[$k] = $i;
    }
    $thieu = array_diff(['ma_ho', 'c19', 'c20', 'c21', 'c22', 'c23'], array_keys($map));
    if ($thieu) fail('Không thấy cột của phiếu: ' . implode(', ', $thieu) . '. Hãy tải đúng bảng kết quả khảo sát.');
    $rows = [];
    $n = 1;
    while (($r = fgetcsv($fh, 0, ',', '"', '')) !== false) {
        $n++;
        if (count(array_filter($r, 'strlen')) === 0) continue;
        if (count($rows) >= 500) fail('Mỗi lần nhập tối đa 500 dòng.');
        $g = function ($k) use ($map, $r) { return isset($map[$k]) ? (string)($r[$map[$k]] ?? '') : ''; };
        $row = ['dong' => $n, 'loi' => []];
        $row['ma_ho'] = strtoupper(trim($g('ma_ho')));
        if (!preg_match('/^(VP|BT|TT|NC|CM)-\d{3}$/D', $row['ma_ho'])) $row['loi'][] = 'Mã hộ sai dạng (VD: VP-001)';
        $row['ma_lang'] = substr($row['ma_ho'], 0, 2);
        $row['nguoi_khao_sat'] = clean_text($g('nguoi_khao_sat'), 120);
        $row['ngay_khao_sat'] = sh_date($g('ngay_khao_sat'));
        if (!$row['ngay_khao_sat']) $row['loi'][] = 'Thiếu hoặc sai ngày khảo sát';
        foreach (['c19', 'c20', 'c21', 'c22', 'c23'] as $c) {
            $row[$c] = sh_yes($g($c));
            if ($row[$c] === null) $row['loi'][] = 'Câu ' . substr($c, 1) . ' cần Có hoặc Không';
        }
        $row['nguoi_dong_y'] = clean_text($g('nguoi_dong_y'), 160);
        if ($row['c19'] === 1) {
            if ($row['nguoi_dong_y'] === '') $row['loi'][] = 'Câu 19 là Có nhưng thiếu họ tên người đồng ý';
            foreach (SH_COT as $k => $v) $row[$k] = clean_text($g($k), $v[1]);
            foreach (['nhan_khau', 'nguoi_lam_nghe', 'so_nam'] as $k) {
                if ($row[$k] !== '' && !ctype_digit($row[$k])) $row['loi'][] = 'Mục ' . $k . ' phải là số';
            }
            if ($row['ten_co_so'] === '') $row['loi'][] = 'Thiếu tên chủ hộ / cơ sở';
        } else {
            // Câu 19 = Không: chỉ ghi lại mã hộ và quyết định từ chối, không giữ thông tin cá nhân nào.
            foreach (['c20', 'c21', 'c22', 'c23'] as $c) $row[$c] = 0;
            $row['nguoi_dong_y'] = '';
        }
        $rows[] = $row;
    }
    fclose($fh);
    if (!$rows) fail('File không có dòng dữ liệu nào.');
    return $rows;
}

function sh_commit($db, $rows) {
    $cols = array_keys(SH_COT);
    $set = implode(',', array_map(function ($c) { return "`$c`=VALUES(`$c`)"; }, array_merge($cols, ['nguoi_khao_sat', 'ngay_khao_sat'])));
    $ho = $db->prepare('INSERT INTO ho_co_so(ma_ho,ma_lang,`' . implode('`,`', $cols) . '`,nguoi_khao_sat,ngay_khao_sat) VALUES (' .
        str_repeat('?,', count($cols) + 3) . "?) ON DUPLICATE KEY UPDATE $set");
    $dy = $db->prepare('INSERT INTO dong_y(ma_ho,ngay,c19,c20,c21,c22,c23,nguoi_dong_y,nguoi_khao_sat) VALUES (?,?,?,?,?,?,?,?,?)
        ON DUPLICATE KEY UPDATE c19=VALUES(c19),c20=VALUES(c20),c21=VALUES(c21),c22=VALUES(c22),c23=VALUES(c23),
        nguoi_dong_y=VALUES(nguoi_dong_y),nguoi_khao_sat=VALUES(nguoi_khao_sat),ngay_rut=NULL');
    $nn = $db->prepare('INSERT INTO nghe_nhan(ma,ma_ho,ho_ten,ky_thuat,truyen_nghe) VALUES (?,?,?,?,?)
        ON DUPLICATE KEY UPDATE ho_ten=VALUES(ho_ten),ky_thuat=VALUES(ky_thuat),truyen_nghe=VALUES(truyen_nghe)');
    $xoa = $db->prepare('DELETE FROM ho_co_so WHERE ma_ho=?');
    $kq = ['ho' => 0, 'tu_choi' => 0];
    $db->beginTransaction();
    try {
        foreach ($rows as $r) {
            $dy->execute([$r['ma_ho'], $r['ngay_khao_sat'], $r['c19'], $r['c20'], $r['c21'], $r['c22'], $r['c23'], $r['nguoi_dong_y'], $r['nguoi_khao_sat']]);
            if ($r['c19'] !== 1) { $xoa->execute([$r['ma_ho']]); $kq['tu_choi']++; continue; }
            $v = [$r['ma_ho'], $r['ma_lang']];
            foreach ($cols as $c) $v[] = $r[$c];
            $v[] = $r['nguoi_khao_sat']; $v[] = $r['ngay_khao_sat'];
            $ho->execute($v);
            if (sh_yes($r['co_nghe_nhan']) === 1 && $r['nghe_nhan_ten'] !== '') {
                $nn->execute(['NN-' . $r['ma_ho'], $r['ma_ho'], $r['nghe_nhan_ten'], $r['ky_thuat'], $r['truyen_nghe']]);
            }
            $kq['ho']++;
        }
        $db->commit();
    } catch (Throwable $e) { $db->rollBack(); throw $e; }
    return $kq;
}

// Đồng ý mới nhất, chưa rút, của từng hộ
const SH_DY = "SELECT d.* FROM dong_y d JOIN (SELECT ma_ho, MAX(ngay) ngay FROM dong_y GROUP BY ma_ho) m ON m.ma_ho=d.ma_ho AND m.ngay=d.ngay";

function sh_public($db) {
    $lang = $db->query('SELECT ma,ten,nghe,xa_phuong,so_ho,lao_dong,nghe_nhan,nguon FROM lang_nghe ORDER BY FIELD(ma,"VP","BT","TT","NC","CM")')->fetchAll();
    $ho = $db->query("SELECT h.ma_ho,h.ma_lang,h.ten_co_so,h.san_pham_chinh,h.chung_nhan,h.website,h.dien_thoai,d.c22
        FROM ho_co_so h JOIN (" . SH_DY . ") d ON d.ma_ho=h.ma_ho
        WHERE d.c19=1 AND d.c21=1 AND d.ngay_rut IS NULL ORDER BY h.ma_ho")->fetchAll();
    foreach ($ho as &$h) { if ((int)$h['c22'] !== 1) $h['dien_thoai'] = ''; unset($h['c22']); }
    $nn = $db->query("SELECT n.ma_ho,n.ho_ten,n.danh_hieu,n.ky_thuat FROM nghe_nhan n JOIN (" . SH_DY . ") d ON d.ma_ho=n.ma_ho
        WHERE n.dong_y_cong_khai=1 AND d.c19=1 AND d.c21=1 AND d.ngay_rut IS NULL")->fetchAll();
    // Làng có dưới 5 hộ thì chỉ công bố số hộ, không công bố chỉ số khác (tránh suy ra được từng hộ).
    $tk = array_map(function ($r) {
        if ($r['so_ho_khao_sat'] >= 5) return $r + ['du_so_ho' => true];
        return ['ma_lang' => $r['ma_lang'], 'so_ho_khao_sat' => $r['so_ho_khao_sat'], 'du_so_ho' => false];
    }, sh_stats($db));
    send_json(['ok' => true, 'lang' => $lang, 'ho' => $ho, 'nghe_nhan' => $nn, 'thong_ke' => $tk]);
}

// Số tổng hợp theo làng (nhiệm vụ 10): không có tên, điện thoại, địa chỉ hay doanh thu từng hộ.
function sh_stats($db) {
    $rows = $db->query("SELECT h.ma_lang, h.nguoi_lam_nghe, h.da_xuat_khau, h.muon_xuat_khau, h.chung_nhan, h.kenh_ban
        FROM ho_co_so h JOIN (" . SH_DY . ") d ON d.ma_ho=h.ma_ho WHERE d.c19=1")->fetchAll();
    $out = [];
    foreach (array_keys(SH_LANG) as $ma) $out[$ma] = ['ma_lang' => $ma, 'so_ho_khao_sat' => 0, 'lao_dong' => 0,
        'da_xuat_khau' => 0, 'muon_xuat_khau' => 0, 'co_ocop' => 0, 'ban_online' => 0];
    foreach ($rows as $r) {
        $o = &$out[$r['ma_lang']];
        $o['so_ho_khao_sat']++;
        $o['lao_dong'] += (int)$r['nguoi_lam_nghe'];
        if (sh_yes($r['da_xuat_khau']) === 1) $o['da_xuat_khau']++;
        if (sh_yes($r['muon_xuat_khau']) === 1) $o['muon_xuat_khau']++;
        if (mb_stripos($r['chung_nhan'], 'OCOP') !== false) $o['co_ocop']++;
        if (preg_match('/Facebook|Zalo|Sàn/u', $r['kenh_ban'])) $o['ban_online']++;
        unset($o);
    }
    return array_values($out);
}

function sh_list($db) {
    $ho = $db->query("SELECT h.ma_ho,h.ma_lang,h.ten_co_so,h.ngay_khao_sat,d.c20,d.c21,d.c22,d.c23,d.ngay_rut
        FROM ho_co_so h LEFT JOIN (" . SH_DY . ") d ON d.ma_ho=h.ma_ho ORDER BY h.ma_ho")->fetchAll();
    $tc = (int)$db->query("SELECT COUNT(*) FROM (" . SH_DY . ") x WHERE x.c19=0")->fetchColumn();
    $dem = [];
    foreach (['lang_nghe', 'ho_co_so', 'nghe_nhan', 'san_pham', 'tu_lieu', 'dong_y'] as $t) $dem[$t] = (int)$db->query("SELECT COUNT(*) FROM `$t`")->fetchColumn();
    send_json(['ok' => true, 'ready' => true, 'ho' => $ho, 'tu_choi' => $tc, 'dem' => $dem]);
}

function sh_ma($v) {
    $v = strtoupper(trim((string)$v));
    if (!preg_match('/^(VP|BT|TT|NC|CM)-\d{3}$/D', $v)) fail('Mã hộ không hợp lệ.');
    return $v;
}

try {
    $a = $_GET['a'] ?? 'public';
    if ($a === 'public') {
        if (!sh_cfg()) send_json(['ok' => true, 'ready' => false, 'lang' => [], 'ho' => [], 'nghe_nhan' => [], 'thong_ke' => []]);
        $db = sh_db();
        if (!sh_ready($db)) send_json(['ok' => true, 'ready' => false, 'lang' => [], 'ho' => [], 'nghe_nhan' => [], 'thong_ke' => []]);
        sh_public($db);
    }
    start_session();
    require_login();
    if ($a !== 'list' && $a !== 'tonghop') require_post_csrf();
    $db = sh_db();
    if ($a === 'install') { sh_install($db); log_event('Tạo bảng dữ liệu số hoá'); sh_list($db); }
    if (!sh_ready($db)) {
        if ($a === 'list') send_json(['ok' => true, 'ready' => false]);
        fail('Chưa tạo bảng dữ liệu số hoá.', 409);
    }
    if ($a === 'list') sh_list($db);
    if ($a === 'tonghop') send_json(['ok' => true, 'thong_ke' => sh_stats($db), 'ngay' => date('Y-m-d')]);
    if ($a === 'preview') {
        $rows = sh_parse(body()['csv'] ?? '');
        $co = $db->query('SELECT ma_ho FROM ho_co_so')->fetchAll(PDO::FETCH_COLUMN);
        $token = bin2hex(random_bytes(12));
        write_json('sohoa-cho-duyet', ['token' => $token, 'het_han' => time() + 3600, 'rows' => $rows]);
        $xem = array_map(function ($r) use ($co) {
            return ['dong' => $r['dong'], 'ma_ho' => $r['ma_ho'], 'ten' => $r['c19'] === 1 ? ($r['ten_co_so'] ?? '') : '',
                'ngay' => $r['ngay_khao_sat'], 'c19' => $r['c19'], 'c20' => $r['c20'], 'c21' => $r['c21'], 'c22' => $r['c22'], 'c23' => $r['c23'],
                'trang_thai' => $r['loi'] ? 'loi' : ($r['c19'] !== 1 ? 'tu_choi' : (in_array($r['ma_ho'], $co, true) ? 'cap_nhat' : 'moi')),
                'loi' => $r['loi']];
        }, $rows);
        send_json(['ok' => true, 'token' => $token, 'rows' => $xem]);
    }
    if ($a === 'commit') {
        $b = body();
        $p = read_json('sohoa-cho-duyet', null);
        if (!$p || !hash_equals($p['token'], (string)($b['token'] ?? '')) || $p['het_han'] < time()) fail('Bản xem trước đã hết hạn. Hãy tải file lên lại.', 409);
        $chon = array_flip(array_map('intval', (array)($b['dong'] ?? [])));
        $rows = array_values(array_filter($p['rows'], function ($r) use ($chon) { return isset($chon[$r['dong']]) && !$r['loi']; }));
        if (!$rows) fail('Chưa chọn dòng hợp lệ nào.');
        $kq = sh_commit($db, $rows);
        @unlink(data_dir() . '/sohoa-cho-duyet.json');
        log_event('Nhập CSV khảo sát: ' . $kq['ho'] . ' hộ, ' . $kq['tu_choi'] . ' từ chối');
        send_json(['ok' => true] + $kq);
    }
    if ($a === 'huy') { @unlink(data_dir() . '/sohoa-cho-duyet.json'); send_json(['ok' => true]); }
    if ($a === 'rut') {
        $ma = sh_ma(body()['ma_ho'] ?? '');
        $db->prepare('UPDATE dong_y SET ngay_rut=CURDATE() WHERE ma_ho=? AND ngay_rut IS NULL')->execute([$ma]);
        log_event('Rút đồng ý công khai: ' . $ma);
        sh_list($db);
    }
    if ($a === 'xoa') {
        $ma = sh_ma(body()['ma_ho'] ?? '');
        $db->beginTransaction();
        $db->prepare('DELETE FROM ho_co_so WHERE ma_ho=?')->execute([$ma]);
        $db->prepare('DELETE FROM tu_lieu WHERE lien_quan=?')->execute([$ma]);
        $db->prepare("UPDATE dong_y SET nguoi_dong_y='', ngay_rut=COALESCE(ngay_rut,CURDATE()) WHERE ma_ho=?")->execute([$ma]);
        $db->commit();
        log_event('Xoá thông tin hộ theo yêu cầu: ' . $ma);
        sh_list($db);
    }
    fail('Thao tác không hợp lệ.', 404);
} catch (PDOException $e) {
    fail('Lỗi cơ sở dữ liệu. Kiểm tra kết nối MySQL.', 500);
}
