<?php
// Đăng nhập bằng khoá truy cập (passkey/WebAuthn): khuôn mặt hoặc vân tay được
// kiểm tra ngay trên điện thoại/máy tính. Máy chủ chỉ lưu khoá công khai,
// không bao giờ nhận hay lưu ảnh khuôn mặt.
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === 'webauthn.php') { http_response_code(404); exit; }

class Cbor {
    private $d; private $p = 0;
    function __construct($data, $pos = 0) { $this->d = $data; $this->p = $pos; }
    function pos() { return $this->p; }
    private function byte() {
        if ($this->p >= strlen($this->d)) throw new Exception('cbor eof');
        return ord($this->d[$this->p++]);
    }
    private function bytes($n) {
        if ($n < 0 || $this->p + $n > strlen($this->d)) throw new Exception('cbor eof');
        $r = substr($this->d, $this->p, $n); $this->p += $n; return $r;
    }
    private function len($info) {
        if ($info < 24) return $info;
        if ($info === 24) return $this->byte();
        if ($info === 25) return unpack('n', $this->bytes(2))[1];
        if ($info === 26) return unpack('N', $this->bytes(4))[1];
        if ($info === 27) { $v = unpack('J', $this->bytes(8))[1]; return $v; }
        throw new Exception('cbor len');
    }
    function decode() {
        $b = $this->byte();
        $major = $b >> 5; $info = $b & 31;
        switch ($major) {
            case 0: return $this->len($info);
            case 1: return -1 - $this->len($info);
            case 2: return ['__bytes' => $this->bytes($this->len($info))];
            case 3: return $this->bytes($this->len($info));
            case 4: $n = $this->len($info); $a = [];
                for ($i = 0; $i < $n; $i++) $a[] = $this->decode(); return $a;
            case 5: $n = $this->len($info); $m = [];
                for ($i = 0; $i < $n; $i++) { $k = $this->decode(); if (is_array($k)) throw new Exception('cbor key'); $m[$k] = $this->decode(); }
                return $m;
            case 6: $this->len($info); return $this->decode();
            case 7:
                if ($info === 20) return false;
                if ($info === 21) return true;
                if ($info === 22 || $info === 23) return null;
                if ($info === 25) { $this->bytes(2); return 0.0; }
                if ($info === 26) { return unpack('G', $this->bytes(4))[1]; }
                if ($info === 27) { return unpack('E', $this->bytes(8))[1]; }
                throw new Exception('cbor simple');
        }
        throw new Exception('cbor type');
    }
}

function cbor_bytes($v) { return is_array($v) && isset($v['__bytes']) ? $v['__bytes'] : null; }

function der_len($n) {
    if ($n < 128) return chr($n);
    $s = ''; while ($n > 0) { $s = chr($n & 255) . $s; $n >>= 8; }
    return chr(0x80 | strlen($s)) . $s;
}
function der($tag, $content) { return chr($tag) . der_len(strlen($content)) . $content; }
function der_int($bin) {
    $bin = ltrim($bin, "\x00");
    if ($bin === '' || (ord($bin[0]) & 0x80)) $bin = "\x00" . $bin;
    return der(0x02, $bin);
}
function pem($der) {
    return "-----BEGIN PUBLIC KEY-----\n" . chunk_split(base64_encode($der), 64, "\n") . "-----END PUBLIC KEY-----\n";
}

// Chuyển khoá COSE sang PEM. Hỗ trợ ES256 (-7) và RS256 (-257).
function cose_to_pem($cose) {
    $kty = $cose[1] ?? null; $alg = $cose[3] ?? null;
    if ($kty === 2 && $alg === -7) {
        $x = cbor_bytes($cose[-2] ?? null); $y = cbor_bytes($cose[-3] ?? null);
        if (($cose[-1] ?? null) !== 1 || strlen((string)$x) !== 32 || strlen((string)$y) !== 32) throw new Exception('Khoá EC không hợp lệ');
        $prefix = hex2bin('3059301306072a8648ce3d020106082a8648ce3d030107034200');
        return [pem($prefix . "\x04" . $x . $y), -7];
    }
    if ($kty === 3 && $alg === -257) {
        $n = cbor_bytes($cose[-1] ?? null); $e = cbor_bytes($cose[-2] ?? null);
        if (!$n || !$e) throw new Exception('Khoá RSA không hợp lệ');
        $rsaKey = der(0x30, der_int($n) . der_int($e));
        $algId = der(0x30, der(0x06, hex2bin('2a864886f70d010101')) . "\x05\x00");
        return [pem(der(0x30, $algId . der(0x03, "\x00" . $rsaKey))), -257];
    }
    throw new Exception('Loại khoá chưa được hỗ trợ');
}

function wa_check_client_data($cdjRaw, $type, $challenge) {
    $cd = json_decode($cdjRaw, true);
    if (!is_array($cd)) throw new Exception('Dữ liệu trình duyệt không hợp lệ');
    if (($cd['type'] ?? '') !== $type) throw new Exception('Sai loại yêu cầu');
    if (!$challenge || !hash_equals(b64u_enc($challenge), (string)($cd['challenge'] ?? ''))) throw new Exception('Mã thử thách không khớp hoặc đã hết hạn');
    if (($cd['origin'] ?? '') !== site_origin()) throw new Exception('Sai địa chỉ trang');
}

function wa_parse_auth_data($ad) {
    if (strlen($ad) < 37) throw new Exception('authData ngắn');
    $r = ['rpIdHash' => substr($ad, 0, 32), 'flags' => ord($ad[32]), 'signCount' => unpack('N', substr($ad, 33, 4))[1]];
    if (!hash_equals(hash('sha256', host_name(), true), $r['rpIdHash'])) throw new Exception('Sai tên miền');
    if (!($r['flags'] & 0x01)) throw new Exception('Thiếu xác nhận có người dùng');
    if (!($r['flags'] & 0x04)) throw new Exception('Thiết bị chưa xác minh khuôn mặt, vân tay hoặc mã PIN');
    if ($r['flags'] & 0x40) {
        $aaguid = substr($ad, 37, 16);
        $idLen = unpack('n', substr($ad, 53, 2))[1];
        $r['credId'] = substr($ad, 55, $idLen);
        if (strlen($r['credId']) !== $idLen) throw new Exception('credId lỗi');
        $c = new Cbor($ad, 55 + $idLen);
        $r['cose'] = $c->decode();
    }
    return $r;
}

function wa_verify_registration($in, $challenge) {
    $cdj = b64u_dec($in['clientDataJSON'] ?? '');
    wa_check_client_data($cdj, 'webauthn.create', $challenge);
    $att = (new Cbor(b64u_dec($in['attestationObject'] ?? '')))->decode();
    $ad = cbor_bytes($att['authData'] ?? null);
    if (!$ad) throw new Exception('Thiếu authData');
    $p = wa_parse_auth_data($ad);
    if (empty($p['credId'])) throw new Exception('Thiếu khoá');
    list($pemKey, $alg) = cose_to_pem($p['cose']);
    return ['id' => b64u_enc($p['credId']), 'pem' => $pemKey, 'alg' => $alg, 'count' => $p['signCount']];
}

function wa_verify_assertion($in, $challenge, $cred) {
    $cdj = b64u_dec($in['clientDataJSON'] ?? '');
    wa_check_client_data($cdj, 'webauthn.get', $challenge);
    $ad = b64u_dec($in['authenticatorData'] ?? '');
    $p = wa_parse_auth_data($ad);
    $sig = b64u_dec($in['signature'] ?? '');
    $ok = openssl_verify($ad . hash('sha256', $cdj, true), $sig, $cred['pem'], OPENSSL_ALGO_SHA256);
    if ($ok !== 1) throw new Exception('Chữ ký không hợp lệ');
    if ($p['signCount'] > 0 && ($cred['count'] ?? 0) > 0 && $p['signCount'] <= $cred['count']) throw new Exception('Khoá có dấu hiệu bị sao chép');
    return $p['signCount'];
}
