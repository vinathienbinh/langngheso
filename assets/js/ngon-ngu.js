/* Song ngữ Việt – Anh cho trang dữ liệu và hồ sơ hộ.
   Chọn ngôn ngữ: ?lang=en|vi, rồi lựa chọn đã lưu, rồi ngôn ngữ trình duyệt (không phải tiếng Việt thì dùng tiếng Anh).
   Chuỗi trong từ điển là của dự án; dữ liệu của hộ luôn đặt bằng textContent ở nơi khác. */
(function () {
  'use strict';
  var D = {
    'tieu-de-trang': ['Dữ liệu hộ làm nghề – Làng Nghề Số', 'Craft household data – Lang Nghe So'],
    'eyebrow': ['Số hoá làng nghề', 'Digitizing craft villages'],
    'h1': ['Dữ liệu hộ làm nghề', 'Craft household data'],
    'lead': ['Số liệu từ phiếu khảo sát hộ làm nghề ở năm làng thí điểm. Chỉ hộ đồng ý mới được đưa vào, và chỉ những gì hộ cho phép mới hiện ở đây.',
             'Figures from our survey of craft households in five pilot villages near Hanoi. Only households that agreed are included, and only what they allowed is shown.'],
    'ca-nam': ['Cả năm làng', 'All five villages'],
    'tk-h': ['Số liệu tổng hợp', 'Summary figures'],
    'tk-phu': ['Đếm theo hộ đã đồng ý tham gia khảo sát. Không có tên, địa chỉ hay doanh thu của từng hộ. Làng có từ 5 hộ trở lên mới công bố chi tiết.',
               'Counted over households that agreed to take part. No names, addresses or revenue of any household. Details are published only for villages with at least 5 households.'],
    'ho-h': ['Cơ sở đã đồng ý công khai', 'Workshops that agreed to be listed'],
    'ho-phu': ['Tên cơ sở và sản phẩm hiện khi hộ đồng ý ở câu 21 của phiếu. Số điện thoại chỉ hiện khi hộ đồng ý ở câu 22.',
               'Names and products appear only with the household\u2019s consent (question 21). Phone numbers appear only with separate consent (question 22). Listings are in Vietnamese as given by the household.'],
    'nn-h': ['Nghệ nhân', 'Artisans'],
    'ghi-1': ['<b>Hộ muốn sửa hoặc rút thông tin?</b> Gọi <a href="tel:0899999360">089.9999.360</a> (ông Phạm Khánh Tùng). Dự án trả lời trong 7 ngày làm việc. Xem <a href="../chinh-sach-du-lieu.html">chính sách dữ liệu</a>.',
              '<b>Questions about a listing?</b> Call <a href="tel:+84899999360">+84 899 999 360</a> (Mr Pham Khanh Tung). We reply within 7 working days. See our <a href="../chinh-sach-du-lieu.html">data policy</a> (Vietnamese).'],
    'ghi-2': ['Chưa tham gia khảo sát? <a href="../khaosat/">Điền phiếu khảo sát</a>.',
              'Lang Nghe So is a research project. It does not sell goods or guarantee any transaction; please contact workshops directly.'],
    'cuoi': ['Làng Nghề Số · Số hoá tinh hoa, kết nối giao thương.', 'Lang Nghe So · Digitizing heritage, connecting trade.'],
    // chỉ số
    'so_ho_khao_sat': ['hộ tham gia khảo sát', 'households surveyed'],
    'lao_dong': ['người làm nghề trong các hộ', 'people working in the craft'],
    'da_xuat_khau': ['hộ đã có hàng xuất khẩu', 'households already exporting'],
    'muon_xuat_khau': ['hộ muốn xuất khẩu', 'households wanting to export'],
    'co_ocop': ['hộ có sản phẩm OCOP', 'households with OCOP-rated products'],
    'ban_online': ['hộ bán hàng trên mạng', 'households selling online'],
    'chua-so-lieu': ['Chưa có số liệu. Khảo sát bắt đầu từ Vạn Phúc, tháng 1/2027; số liệu sẽ hiện ở đây khi bà con đồng ý tham gia.',
                     'No figures yet. The survey starts in Van Phuc in January 2027; figures will appear here once households agree to take part.'],
    'chua-so-lieu-lang': ['Chưa có hộ nào ở {0} tham gia khảo sát. Khảo sát bắt đầu từ Vạn Phúc, tháng 1/2027.',
                          'No household in {0} has been surveyed yet. The survey starts in Van Phuc in January 2027.'],
    'chua-du-5': ['Đã có {0} hộ tham gia khảo sát. Mỗi làng cần ít nhất 5 hộ mới công bố số liệu chi tiết, để không ai suy ra được thông tin của một hộ.',
                  'Households surveyed so far: {0}. Details are published only once a village has at least 5 households, so no single household can be identified.'],
    'chua-tinh': ['Chưa tính {0} vì làng chưa đủ 5 hộ tham gia khảo sát.', 'Not yet counted: {0} (fewer than 5 households surveyed).'],
    'chua-co-so': ['Chưa có cơ sở nào đồng ý công khai thông tin.', 'No workshop has agreed to be listed yet.'],
    'loi-tai': ['Không tải được số liệu. Tải lại trang sau ít phút.', 'Could not load the data. Please reload in a few minutes.'],
    'ma-ho': ['Mã hộ', 'Household code'],
    'ho-so-qr': ['Hồ sơ và mã QR', 'Profile and QR code'],
    'trang-co-so': ['Trang của cơ sở', 'Workshop website'],
    'ho': ['Hộ', 'Household'],
    // hồ sơ hộ
    've-danh-ba': ['Danh bạ hộ làm nghề', 'Craft household directory'],
    'dang-tai': ['Đang tải hồ sơ…', 'Loading profile…'],
    'ma-sai': ['Mã hộ không đúng. Mã hộ có dạng VP-001.', 'Invalid household code. Codes look like VP-001.'],
    'khong-co': ['Không có hồ sơ công khai cho mã {0}. Có thể hộ chưa đồng ý công khai, hoặc đã rút đồng ý.',
                 'There is no public profile for {0}. The household may not have agreed to be listed, or has withdrawn consent.'],
    'san-pham': ['Sản phẩm chính', 'Main products'],
    'chung-nhan': ['Chứng nhận', 'Certification'],
    'dien-thoai': ['Điện thoại', 'Phone'],
    'trang-web': ['Trang web', 'Website'],
    'lich-su': ['Đọc lịch sử làng {0}', 'History of {0} (Vietnamese)'],
    'nguon-ho': ['Thông tin do hộ cung cấp qua phiếu khảo sát của Làng Nghề Số, và hộ đã đồng ý công khai. Làng Nghề Số không bán hàng, không bảo chứng giao dịch.',
                 'Information provided by the household in the Lang Nghe So survey and published with its consent, in Vietnamese as given. Lang Nghe So does not sell goods or guarantee transactions.'],
    'qr-h': ['Mã QR truy xuất', 'Traceability QR code'],
    'qr-p': ['Dán lên sản phẩm hoặc bao bì. Khách quét mã sẽ mở đúng trang này.', 'Scanning this code on a product opens this page.'],
    'in-tem': ['In tem QR', 'Print QR labels'],
    'qr-aria': ['Mã QR dẫn tới hồ sơ này', 'QR code linking to this profile'],
    'b-VP': ['Vạn Phúc', 'Van Phuc'], 'b-BT': ['Bát Tràng', 'Bat Trang'], 'b-TT': ['Chàng Sơn', 'Chang Son'],
    'b-NC': ['Nón Chuông', 'Chuong'], 'b-CM': ['Chuyên Mỹ', 'Chuyen My'],
    'hs-tieu-de': ['Hồ sơ cơ sở làm nghề – Làng Nghề Số', 'Craft workshop profile – Lang Nghe So']
  };
  var LANG_TEN = {
    VP: ['Lụa Vạn Phúc', 'Van Phuc silk village'], BT: ['Gốm Bát Tràng', 'Bat Trang ceramics village'],
    TT: ['Mộc Chàng Sơn', 'Chang Son woodcraft village'], NC: ['Nón Chuông', 'Chuong conical hat village'],
    CM: ['Khảm trai Chuyên Mỹ', 'Chuyen My mother-of-pearl inlay village']
  };
  var q = new URLSearchParams(location.search).get('lang');
  var luu = null; try { luu = localStorage.getItem('lns-lang'); } catch (e) {}
  var nn = (q === 'en' || q === 'vi') ? q : (luu === 'en' || luu === 'vi') ? luu : (/^vi\b/i.test(navigator.language || 'vi') ? 'vi' : 'en');
  var k = nn === 'en' ? 1 : 0;

  function T(key) {
    var s = (D[key] || [key, key])[k];
    for (var i = 1; i < arguments.length; i++) s = s.split('{' + (i - 1) + '}').join(arguments[i]);
    return s;
  }
  function tenLang(ma) { return (LANG_TEN[ma] || [ma, ma])[k]; }

  function apDung() {
    document.documentElement.lang = nn;
    document.querySelectorAll('[data-t]').forEach(function (e) { e.textContent = T(e.getAttribute('data-t')); });
    document.querySelectorAll('[data-t-html]').forEach(function (e) { e.innerHTML = T(e.getAttribute('data-t-html')); });
    document.querySelectorAll('[data-lang-ten]').forEach(function (e) { e.textContent = tenLang(e.getAttribute('data-lang-ten')); });
    var td = document.querySelector('meta[name="lns-title"]'); if (td) document.title = T(td.content);
    // Nút chuyển ngôn ngữ trên thanh đầu trang
    var w = document.querySelector('header.top .w');
    if (w && !w.querySelector('.nn-chon')) {
      var b = document.createElement('a');
      b.className = 'nn-chon';
      var u = new URL(location.href); u.searchParams.set('lang', nn === 'en' ? 'vi' : 'en');
      b.href = u.pathname + u.search + u.hash;
      b.textContent = nn === 'en' ? 'Tiếng Việt' : 'English';
      b.lang = nn === 'en' ? 'vi' : 'en';
      b.addEventListener('click', function () { try { localStorage.setItem('lns-lang', nn === 'en' ? 'vi' : 'en'); } catch (e) {} });
      w.appendChild(b);
    }
  }
  window.LNS_NN = { nn: nn, T: T, tenLang: tenLang };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', apDung); else apDung();
})();
