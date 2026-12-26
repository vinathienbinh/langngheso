/* Nội dung tour. Mỗi chữ là [tiếng Việt, tiếng Anh].
   Khi có ảnh 360°: thay tệp trong anh/, đặt haov: 360, vaov: 180, vOffset: 0 rồi chỉnh lại vị trí x, y.
   x, y là vị trí điểm bấm trên ảnh, tính theo phần của chiều ngang và chiều dọc (0 đến 1). */
const NGUON = {
  vnp: ['VietnamPlus (TTXVN), 22/8/2026', 'https://www.vietnamplus.vn/chuyen-doi-so-o-lang-lua-van-phuc-dua-di-san-nghin-nam-tro-thanh-diem-den-so-post1131784.vnp'],
  tcct: ['Tạp chí Công Thương, 30/8/2016', 'https://tapchicongthuong.vn/lua-van-phuc-dep-mai-lang-nghe-44674.htm'],
  hnol: ['Hà Nội Online, 20/12/2026', 'https://hanoionline.vn/tu-tinh-hoa-nghe-lua-den-suc-hut-du-lich-246261220184931475.htm'],
  nd: ['Báo Nhân Dân, 10/12/2024', 'https://nhandan.vn/tham-noi-bac-ho-viet-loi-keu-goi-toan-quoc-khang-chien-post849608.html'],
  vnp2: ['VietnamPlus (TTXVN), 11/12/2026', 'https://www.vietnamplus.vn/di-tich-van-phuc-dia-chi-do-giao-duc-truyen-thong-cach-mang-post1153986.vnp'],
  c1: ['Wikimedia Commons, CC0', 'https://commons.wikimedia.org/wiki/File:Silk_weaving,_2003_Ha_Dong.jpg'],
  c7: ['Wikimedia Commons, CC0', 'https://commons.wikimedia.org/wiki/File:Silk_weaving,_2003_Ha_Dong_7.jpg']
};
const ANH_TUNG = ['Ảnh: Phạm Khánh Tùng, 12/2026. Mặt người và biển số xe đã được làm mờ.', 'Photo: Pham Khanh Tung, December 2026. Faces and number plates are blurred.'];

const DIEM = [
{ ma: 'cong-lang', ten: ['Cổng làng', 'Village gate'], haov: 116.26, vaov: 47.84, vOffset: 9.02, yaw: 8, pitch: 9,
  toaDo: '20.9792155,105.7730589', phoGoogle: '20.979097,105.7729229',
  loi: ['Anh chị đang đứng trước cổng làng Vạn Phúc, phường Hà Đông, Hà Nội. Bên trái là cây đa đầu làng, bên phải là lối vào phố lụa. Vạn Phúc có hơn một nghìn năm làm lụa. Cái tên lụa Hà Đông mà nhiều người biết đến chính là lụa của làng này.',
        'You are standing at the gate of Van Phuc village in Ha Dong, Hanoi. The old banyan tree is on the left, and the way into the silk street is on the right. Van Phuc has been making silk for more than a thousand years. The famous Ha Dong silk comes from this village.'],
  nguon: ['vnp'], anh: ANH_TUNG,
  bam: [
    { x: .585, y: .395, ten: ['Cổng làng', 'The gate'], anh: 'ct-cong', loi: ['Cổng xây gạch, mái cong, hai bên có câu đối. Năm 2024, Hội đồng Thủ công thế giới công nhận Vạn Phúc là Làng nghề thủ công thế giới. Năm 2026, Hà Nội công nhận làng là điểm du lịch.', 'A brick gate with a curved roof and poetic couplets on both sides. The World Crafts Council recognised Van Phuc as a World Craft Village in 2024, and Hanoi named it a tourist site in 2026.'], nguon: ['vnp'] },
    { x: .235, y: .23, ten: ['Cây đa đầu làng', 'Banyan tree'], anh: 'ct-cay-da', loi: ['Cây đa toả bóng ngay lối vào làng. Trên cành treo đèn lồng nhiều màu.', 'The banyan tree shades the entrance to the village. Colourful lanterns hang from its branches.'], nguon: [] },
    { x: .385, y: .56, ten: ['Dải lụa ngày hội', 'Festival silk'], loi: ['Dải lụa màu được căng từ cổng làng dịp Tuần Văn hóa – Du lịch – Thương mại làng nghề Vạn Phúc, từ 19 đến 23/12/2026.', 'Coloured silk was hung from the gate for the Van Phuc culture, tourism and trade week, 19 to 23 December 2026.'], nguon: ['hnol'] },
    { di: 'pho-lua', x: .592, y: .62, ten: ['Vào phố lụa', 'Enter the silk street'] }
  ] },
{ ma: 'pho-lua', ten: ['Phố lụa', 'Silk street'], haov: 86.68, vaov: 44.05, vOffset: 2.39, yaw: 4, pitch: 3,
  toaDo: '20.979097,105.7729229', phoGoogle: '20.9792155,105.7730589',
  loi: ['Qua cổng làng là phố lụa. Hai bên là các cửa hàng bày áo dài, khăn và vải lụa. Trên cao, những dải màu che suốt lối đi. Cả làng có khoảng 150 cơ sở sản xuất và hộ kinh doanh, với 346 lao động.',
        'Past the gate is the silk street. Shops on both sides sell ao dai, scarves and silk by the metre, under a canopy of coloured streamers. The village has about 150 workshops and shops, employing 346 people.'],
  nguon: ['vnp'], anh: ['Ảnh: Viện Nghiên cứu, Tư vấn Kiến trúc và Bảo tồn Phát triển Làng nghề. Mặt người và số điện thoại đã được làm mờ.', 'Photo: the Institute (RICAC). Faces and phone numbers are blurred.'],
  bam: [
    { x: .6, y: .105, ten: ['Chợ lụa Vạn Phúc', 'Van Phuc silk market'], loi: ['Bốn tấm biển tròn ghép thành tên chợ. Lụa Vạn Phúc lần đầu ra thế giới tại hội chợ Marseille (Pháp) năm 1931, rồi có mặt ở hội chợ Paris năm 1938.', 'Four round signs spell out the market name. Van Phuc silk was first shown abroad at the Marseille fair in France in 1931, then in Paris in 1938.'], nguon: ['tcct'] },
    { x: .165, y: .4, ten: ['Áo dài lụa', 'Silk ao dai'], loi: ['Áo dài may sẵn treo trước cửa hàng. Khách nên hỏi rõ chất liệu và nơi dệt trước khi mua.', 'Ready-made ao dai hang outside the shops. Ask about the fabric and where it was woven before you buy.'], nguon: [] },
    { di: 'quay-lua', x: .605, y: .66, ten: ['Vào xem lụa', 'See the silk'] },
    { di: 'cong-lang', lui: 1, x: .87, y: .78, ten: ['Về cổng làng', 'Back to the gate'] }
  ] },
{ ma: 'quay-lua', ten: ['Quầy lụa', 'Silk shelves'], haov: 82.74, vaov: 53.75, vOffset: 0, yaw: 0, pitch: 0,
  toaDo: '20.979097,105.7729229',
  loi: ['Đây là một quầy lụa trong làng, với đủ loại vải trơn và vải hoa. Làng còn giữ được 65 mẫu hoa văn truyền thống. Mỗi năm, các cơ sở dệt làm ra chừng 1,2 triệu mét vải.',
        'These are the shelves of a silk shop in the village, with both plain and patterned cloth. Van Phuc still keeps 65 traditional patterns, and its looms produce around 1.2 million metres of fabric a year.'],
  nguon: ['vnp'], anh: ['Ảnh: Phạm Khánh Tùng, 12/2026.', 'Photo: Pham Khanh Tung, December 2026.'],
  bam: [
    { x: .46, y: .17, ten: ['Vải dệt hoa văn', 'Patterned silk'], anh: 'ct-hoa-van', loi: ['Với vải dệt hoa, hoa văn được tạo ngay trên khung chứ không in lên vải. Nghiêng tấm vải dưới ánh sáng sẽ thấy hoa nổi rõ hơn.', 'On woven patterns, the design is made on the loom rather than printed. Tilt the cloth in the light and the motif stands out.'], nguon: [] },
    { x: .44, y: .575, ten: ['Vải trơn', 'Plain silk'], anh: 'ct-mau-tron', loi: ['Vải trơn nhiều màu, thường dùng may áo dài, khăn và váy.', 'Plain cloth in many colours, often used for ao dai, scarves and dresses.'], nguon: [] },
    { di: 'xuong-det', x: .84, y: .64, ten: ['Sang xưởng dệt', 'To the workshop'] },
    { di: 'pho-lua', lui: 1, x: .12, y: .64, ten: ['Ra phố lụa', 'Back to the street'] }
  ] },
{ ma: 'xuong-det', ten: ['Xưởng dệt', 'Weaving workshop'], haov: 82.74, vaov: 53.66, vOffset: 2.31, yaw: -4, pitch: 2,
  toaDo: '', tim: 'xưởng dệt lụa Vạn Phúc Hà Đông',
  loi: ['Đây là khung dệt trong một xưởng lụa ở Hà Đông, chụp năm 2003. Hiện nay làng có 32 cơ sở trực tiếp dệt, với 116 máy, và 13 nghệ nhân. Năm 2023, nghề dệt lụa Vạn Phúc được đưa vào Danh mục di sản văn hóa phi vật thể quốc gia.',
        'This is a loom in a silk workshop in Ha Dong, photographed in 2003. Today 32 workshops in the village still weave, with 116 looms and 13 recognised artisans. In 2023 Van Phuc silk weaving was listed as national intangible cultural heritage.'],
  nguon: ['vnp'], anh: ['Ảnh: Syced, 2003, Wikimedia Commons, CC0. Ảnh minh hoạ, chờ ảnh xưởng hiện nay.', 'Photo: Syced, 2003, Wikimedia Commons, CC0. To be replaced with a photo of a present-day workshop.'],
  bam: [
    { x: .4, y: .11, ten: ['Bìa đục lỗ', 'Punched cards'], anh: 'ct-bia-go', loi: ['Khung dệt Jacquard đọc hoa văn từ những tấm bìa đục lỗ như thế này. Mỗi hàng lỗ cho biết sợi dọc nào được nâng lên.', 'A Jacquard loom reads its pattern from punched cards like these. Each row of holes tells the loom which warp threads to lift.'], nguon: ['c7'] },
    { x: .42, y: .4, ten: ['Sợi dọc', 'Warp threads'], loi: ['Hàng nghìn sợi dọc được căng thẳng. Thoi đưa sợi ngang luồn qua để thành tấm vải.', 'Thousands of warp threads are held under tension while the shuttle carries the weft across to make the cloth.'], nguon: [] },
    { di: 'nha-bac-ho', x: .87, y: .66, ten: ['Sang nhà lưu niệm', 'To the memorial house'] },
    { di: 'quay-lua', lui: 1, x: .1, y: .74, ten: ['Về quầy lụa', 'Back to the silk'] }
  ] },
{ ma: 'nha-bac-ho', ten: ['Nhà lưu niệm Bác Hồ', 'Ho Chi Minh house'], trong: true,
  toaDo: '20.9774372,105.7761874',
  choAnh: ['Nơi Bác Hồ viết Lời kêu gọi Toàn quốc kháng chiến', 'Where Ho Chi Minh wrote the Appeal for National Resistance'],
  choAnhLoi: ['Điểm này chưa có ảnh. Khi có ảnh chụp tại di tích, người xem sẽ xoay nhìn được căn phòng ở đây.', 'No photo of this stop yet. Once the house has been photographed, you will be able to look around the room here.'],
  loi: ['Từ ngày 3 đến 19 tháng 12 năm 1946, Chủ tịch Hồ Chí Minh ở và làm việc tại nhà cụ Nguyễn Văn Dương, làng Vạn Phúc. Tại đây, Bác viết Lời kêu gọi Toàn quốc kháng chiến. Tầng hai vẫn giữ chiếc giường gỗ, bàn làm việc và cây đèn dầu.',
        'From 3 to 19 December 1946, President Ho Chi Minh lived and worked in the house of Nguyen Van Duong in Van Phuc. Here he wrote the Appeal for National Resistance. The upper floor still holds the wooden bed, the desk and the oil lamp.'],
  moc: [
    [['3/12/1946', '3 Dec 1946'], ['Bác về ở nhà cụ Nguyễn Văn Dương', 'He moves into Nguyen Van Duong’s house']],
    [['18–19/12/1946', '18–19 Dec 1946'], ['Hội nghị Ban Thường vụ Trung ương Đảng mở rộng họp tại đây', 'The expanded Standing Committee of the Party Central Committee meets here']],
    [['20/12/1946', '20 Dec 1946'], ['Lời kêu gọi được phát trên Đài Tiếng nói Việt Nam', 'The Appeal is broadcast on the Voice of Vietnam']],
    [['21/2/1975', '21 Feb 1975'], ['Xếp hạng di tích lịch sử – văn hoá', 'Listed as a historical and cultural site']]
  ],
  nguon: ['nd', 'vnp2'], anh: null, bam: [] }
];

const CHU = {
  biaTen: ['Dạo một vòng làng lụa Vạn Phúc', 'A walk through Van Phuc silk village'],
  biaLoi: ['Năm điểm dừng, từ cổng làng tới nhà lưu niệm Bác Hồ. Kéo ảnh để nhìn quanh, bấm mũi tên đỏ để đi tiếp.', 'Five stops, from the village gate to the Ho Chi Minh memorial house. Drag to look around, tap a red arrow to move on.'],
  batDau: ['Bắt đầu tham quan', 'Start the tour'],
  nghe: ['Nghe thuyết minh', 'Listen'], dung: ['Dừng đọc', 'Stop'],
  duong: ['Chỉ đường', 'Directions'], timDuong: ['Tìm xưởng trên Google Maps', 'Find workshops on Google Maps'],
  pho: ['Đi tiếp trên Google Street View', 'Walk on in Google Street View'],
  diBo: ['Đường đi bộ cả tuyến', 'Walking route'],
  tiep: ['Điểm tiếp theo', 'Next stop'], lai: ['Đi lại từ đầu', 'Start again'],
  nguon: ['Nguồn: ', 'Source: '],
  mau: ['Bản mẫu dựng bằng ảnh thường nên mỗi điểm chỉ nhìn được một phía. Có ảnh 360° thì xoay được trọn vòng.', 'This sample uses ordinary photos, so each stop shows one side only. With 360° photos you can turn all the way around.'],
  nhac: ['Nhạc nền', 'Music'], gan: ['Phóng to', 'Zoom in'], xa: ['Thu nhỏ', 'Zoom out'], man: ['Toàn màn hình', 'Full screen'], dong: ['Đóng', 'Close'],
  tuyen: ['Các điểm dừng', 'Stops'], loi: ['Không tải được ảnh. Kiểm tra mạng rồi bấm lại điểm dừng này.', 'The photo did not load. Check your connection and tap this stop again.']
};
