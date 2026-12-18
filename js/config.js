/**
 * SINX PHOTO — Cấu hình trung tâm (Central Site Configuration)
 *
 * Bạn chỉ cần chỉnh thông tin liên hệ, ảnh, bảng giá, đánh giá khách hàng
 * và album riêng cho khách tại file này — không cần đụng vào code giao diện.
 */

window.SINX_CONFIG = {
  brand: {
    name: "SINX PHOTO",
    fullName: "SINX PHOTO | Vietnam Wedding Photographer",
    city: "Saigon, Vietnam",
    domain: "https://sinxphoto.com",
    copyrightYear: "2026",
  },

  contact: {
    // Email nhận yêu cầu tư vấn trực tiếp từ website
    email: "sinx.photo@gmail.com",
    // Sau lần gửi đầu tiên, FormSubmit gửi email kích hoạt + mã alias ẩn danh (tùy chọn dán vào đây)
    formsubmitAlias: "",
    // Tùy chọn thay thế bằng Web3Forms nếu muốn (để trống sẽ gửi thẳng qua FormSubmit về email trên)
    web3formsKey: "",
    // Số WhatsApp dạng quốc tế không có dấu + (VD: "84901234567"). Để trống nếu chưa muốn hiện.
    whatsapp: "84358969306",
    whatsappDisplay: "+84 358 969 306",
    // Số Zalo (VD: "0901234567"). Để trống nếu chưa muốn hiện.
    zalo: "",
    instagramHandle: "@sinx.photo",
    instagramUrl: "https://www.instagram.com/sinx.photo/",
    facebookHandle: "SINX PHOTO",
    facebookUrl: "https://www.facebook.com/share/1HGpPk5Zco/?mibextid=wwXIfr",
    responseTimeEn: "Usually replies within 24 hours (ICT · GMT+7)",
    responseTimeVi: "Thường phản hồi trong vòng 24 giờ (Giờ Việt Nam)",
  },

  about: {
    photo: "saigon-balcony",
    titleEn: "Present, quiet, and intentional.",
    titleVi: "Hiện diện, lặng lẽ và chân thành.",
    body1En:
      "Sinx Photographer is about real moments rather than stiff poses. My approach is to let you be yourselves, slow down, and enjoy every minute with the people you love.",
    body1Vi:
      "Phong cách Sinx Photographer hướng về những khoảnh khắc thật thay vì tạo dáng gượng gạo. Tôi muốn hai bạn được là chính mình, sống chậm lại và tận hưởng từng phút giây bên người thương.",
    body2En: "Based in Saigon and available across Vietnam — Da Lat, Hoi An, Phu Quoc, Ha Long — and worldwide.",
    body2Vi:
      "Hoạt động tại Sài Gòn và sẵn sàng đồng hành khắp Việt Nam — Đà Lạt, Hội An, Phú Quốc, Hạ Long — cùng các điểm đến quốc tế.",
  },

  homeCopy: {
    heroEyebrowEn: "DOCUMENTARY WEDDING PHOTOGRAPHY · SAIGON, VIETNAM",
    heroEyebrowVi: "NHIẾP ẢNH PHÓNG SỰ CƯỚI · SÀI GÒN, VIỆT NAM",
    heroTitleEn: "For all that remains.",
    heroTitleVi: "Những điều còn mãi.",
    heroDescEn: "Unscripted moments. Honest emotions. Documentary wedding & Ao Dai couple stories across Saigon and Vietnam.",
    heroDescVi:
      "Những khoảnh khắc không sắp đặt. Những cảm xúc chân thật. Lưu giữ câu chuyện cưới và cặp đôi tại Sài Gòn cùng khắp Việt Nam.",
    bannerEyebrowEn: "A LITTLE LESS POSING, A LITTLE MORE LIVING.",
    bannerEyebrowVi: "ÍT TẠO DÁNG HƠN, TẬN HƯỞNG NHIỀU HƠN.",
    bannerTitleEn: "You live it. I'll remember it.",
    bannerTitleVi: "Hãy cứ yêu. Tôi sẽ lưu giữ.",
    bannerDescEn: "The day goes by so quickly. The feeling deserves to last a lifetime.",
    bannerDescVi: "Một ngày trôi qua rất nhanh. Nhưng cảm xúc ấy xứng đáng được giữ lại thật lâu.",
  },

  homeStyle: {
    heroPosMode: "grid",
    heroAnchor: "bottom-left",
    heroX: 10,
    heroY: 82,
    heroAlign: "left",
    heroTitleScale: 100,
    heroTitleBold: false,
    heroTitleItalic: false,
    heroDescScale: 100,
    heroDescBold: false,
    heroDescItalic: false,
    heroTextColor: "#ffffff",
    heroOverlay: 55,
    bannerAlign: "center",
    bannerTitleScale: 100,
    bannerTitleBold: false,
    bannerTitleItalic: false,
    bannerDescScale: 100,
    bannerDescBold: false,
    bannerDescItalic: false,
    bannerBg: "#30392d",
    bannerTextColor: "#f8f6f0",
  },

  faqItems: [
    {
      qEn: "What if we're camera shy?",
      qVi: "Nếu chúng tôi không quen tạo dáng?",
      aEn: "You don't need to know how to pose. Documentary photography focuses on natural interaction with gentle guidance when needed.",
      aVi: "Bạn không cần biết tạo dáng. Phong cách documentary tập trung vào tương tác tự nhiên và hướng dẫn nhẹ nhàng khi cần.",
    },
    {
      qEn: "How do we access our Client Gallery and download full-res files?",
      qVi: "Chúng tôi xem và tải ảnh gốc trên Client Gallery như thế nào?",
      aEn: "Once your photographs are ready, we send a private code for the Client Gallery page. From there, you can view the story, heart your favorite frames for printing, share with family anywhere in the world, and download full-resolution files.",
      aVi: "Khi hoàn thiện hậu kỳ, chúng tôi sẽ gửi bạn mã truy cập riêng vào mục Ảnh khách hàng. Bạn có thể xem trọn bộ, thả tim chọn ảnh in album và tải ảnh chất lượng cao.",
    },
    {
      qEn: "Can we plan an Ao Dai session or destination wedding across Vietnam?",
      qVi: "Có thể đặt chụp Áo dài hoặc đi tỉnh khác ngoài Sài Gòn không?",
      aEn: "Yes! Besides Saigon (Ho Chi Minh City), we regularly travel to Hoi An, Da Nang, Da Lat, and Phu Quoc, and can recommend trusted Ao Dai rental shops and English-speaking makeup artists.",
      aVi: "Có! Ngoài Sài Gòn, chúng tôi thường xuyên chụp tại Hội An, Đà Nẵng, Đà Lạt, Phú Quốc và luôn sẵn lòng gợi ý nơi thuê áo dài, makeup uy tín.",
    },
    {
      qEn: "When will we receive our full gallery?",
      qVi: "Khi nào chúng tôi nhận được bộ ảnh hoàn chỉnh?",
      aEn: "A curated preview set is shared within 48 hours for couples, and your complete edited online gallery is delivered within 2–5 weeks.",
      aVi: "Ảnh preview được gửi trong vòng 48 giờ, và toàn bộ bộ ảnh chỉnh sửa hoàn chỉnh được bàn giao qua thư viện online trong khoảng 2–5 tuần.",
    },
    {
      qEn: "How do international clients pay a deposit?",
      qVi: "Khách hàng ở nước ngoài thanh toán giữ lịch bằng cách nào?",
      aEn: "We accept Wise, PayPal, or direct international bank transfer alongside a clear bilingual agreement.",
      aVi: "Chúng tôi hỗ trợ thanh toán linh hoạt qua Wise, PayPal hoặc chuyển khoản ngân hàng kèm thỏa thuận song ngữ rõ ràng.",
    },
  ],

  /**
   * Thư viện ảnh tự host (WebP + JPEG đa kích thước để tải cực nhanh).
   * Khi có thêm ảnh mới, bạn chỉ cần bỏ file vào /assets/photos/ hoặc dùng link trực tiếp.
   */
  photos: {
    "hero-cover-01": {
      base: "/assets/photos/hero-cover-01",
      w: 3068,
      h: 2048,
      pos: "50% 55%",
      posMobile: "52% 55%",
      altEn: "SINX PHOTO — Vietnam Wedding Photography",
      altVi: "SINX PHOTO — Nhiếp ảnh cưới Việt Nam",
    },
    "hero-cover-02": {
      base: "/assets/photos/hero-cover-02",
      w: 3072,
      h: 2048,
      pos: "50% 48%",
      posMobile: "52% 48%",
      altEn: "SINX PHOTO — Vietnam Wedding Photography",
      altVi: "SINX PHOTO — Nhiếp ảnh cưới Việt Nam",
    },
    "hero-cover-03": {
      base: "/assets/photos/hero-cover-03",
      w: 3068,
      h: 2048,
      pos: "50% 62%",
      posMobile: "51% 60%",
      altEn: "SINX PHOTO — Vietnam Wedding Photography",
      altVi: "SINX PHOTO — Nhiếp ảnh cưới Việt Nam",
    },
    "hero-cover-04": {
      base: "/assets/photos/hero-cover-04",
      w: 5849,
      h: 3905,
      pos: "50% 46%",
      posMobile: "48% 46%",
      altEn: "SINX PHOTO — Vietnam Wedding Photography",
      altVi: "SINX PHOTO — Nhiếp ảnh cưới Việt Nam",
    },
    "hero-cover-05": {
      base: "/assets/photos/hero-cover-05",
      w: 2048,
      h: 1367,
      pos: "50% 48%",
      posMobile: "49% 48%",
      altEn: "SINX PHOTO — Vietnam Wedding Photography",
      altVi: "SINX PHOTO — Nhiếp ảnh cưới Việt Nam",
    },
    "hero-cover-06": {
      base: "/assets/photos/hero-cover-06",
      w: 5782,
      h: 3860,
      pos: "50% 48%",
      posMobile: "42% 48%",
      altEn: "SINX PHOTO — Vietnam Wedding Photography",
      altVi: "SINX PHOTO — Nhiếp ảnh cưới Việt Nam",
    },
    "hero-cover-07": {
      base: "/assets/photos/hero-cover-07",
      w: 5490,
      h: 3665,
      pos: "50% 50%",
      posMobile: "51% 50%",
      altEn: "SINX PHOTO — Vietnam Wedding Photography",
      altVi: "SINX PHOTO — Nhiếp ảnh cưới Việt Nam",
    },
    "hero-cover-08": {
      base: "/assets/photos/hero-cover-08",
      w: 3068,
      h: 2048,
      pos: "50% 54%",
      posMobile: "36% 52%",
      altEn: "SINX PHOTO — Vietnam Wedding Photography",
      altVi: "SINX PHOTO — Nhiếp ảnh cưới Việt Nam",
    },
    "saigon-blossoms": {
      base: "/assets/photos/saigon-blossoms",
      pos: "55% 42%",
      posMobile: "62% 38%",
      altEn: "Couple in red and silver Ao Dai walking along a blossom-lined path in Saigon",
      altVi: "Cặp đôi trong trang phục áo dài đỏ và bạc dạo bước giữa lối hoa tại Sài Gòn",
    },
    "saigon-riverside": {
      base: "/assets/photos/saigon-riverside",
      pos: "46% 42%",
      posMobile: "28% 42%",
      altEn: "Couple holding hands along the Saigon Riverside facing Landmark 81",
      altVi: "Cặp đôi nắm tay dạo bước bên bờ sông Sài Gòn hướng về Landmark 81",
    },
    "saigon-balcony": {
      base: "/assets/photos/saigon-balcony",
      pos: "54% 62%",
      posMobile: "84% 76%",
      altEn: "Intimate moment on a vintage Saigon apartment balcony with blue wooden shutters",
      altVi: "Khoảnh khắc bình yên trên ban công chung cư cũ Sài Gòn bên ô cửa xanh",
    },
    "saigon-apartment": {
      base: "/assets/photos/saigon-apartment",
      pos: "50% 34%",
      posMobile: "46% 36%",
      altEn: "Low-angle portrait of couple holding hands in front of classic Old Saigon architecture",
      altVi: "Góc máy thấp ghi lại khoảnh khắc cặp đôi nắm tay trước dãy chung cư xưa Sài Gòn",
    },
  },

  heroCoverRevision: 2,

  featuredPhotos: [
    { photo: "hero-cover-01", en: "", vi: "" },
    { photo: "hero-cover-02", en: "", vi: "" },
    { photo: "hero-cover-03", en: "", vi: "" },
    { photo: "hero-cover-04", en: "", vi: "" },
    { photo: "hero-cover-05", en: "", vi: "" },
    { photo: "hero-cover-06", en: "", vi: "" },
    { photo: "hero-cover-07", en: "", vi: "" },
    { photo: "hero-cover-08", en: "", vi: "" },
  ],

  /**
   * Các bộ ảnh (Albums) hiển thị trong từng mục con của Photography (Couple, Wedding Day, Pre-Wedding, Analog Film).
   * Mỗi bộ ảnh có trang Gallery riêng kiểu Pixieset: ảnh bìa full-screen + thanh chia phần (sets) + lưới ảnh Masonry tự nhiên.
   * Khi bạn thêm ảnh thật mới (không cần ghi `aspect`), website tự giữ đúng tỉ lệ ngang/dọc gốc của từng tấm ảnh.
   */
  stories: [
    {
      slug: "saigon-ao-dai-couple",
      img: "saigon-blossoms",
      cat: "couple",
      dateEn: "Spring 2026 · Saigon, Vietnam",
      dateVi: "Mùa xuân 2026 · Sài Gòn, Việt Nam",
      labelEn: "Couple · Saigon",
      labelVi: "Cặp đôi · Sài Gòn",
      metaEn: "Saigon · Ao Dai Couple Session",
      metaVi: "Sài Gòn · Bộ ảnh cặp đôi Áo Dài",
      en: "Red Ao Dai & Old Saigon",
      vi: "Áo dài đỏ giữa phố cũ Sài Gòn",
      de: "An afternoon wandering from blossom-lined riverside paths to quiet vintage apartment balconies.",
      dv: "Một buổi chiều thong thả từ lối hoa bên sông đến những ban công chung cư xưa bình yên.",
      sets: [{ id: "highlights", en: "Highlights", vi: "Highlights" }],
      photos: [
        {
          id: "cp-01",
          photo: "saigon-blossoms",
          set: "highlights",
          aspect: "3 / 2",
          en: "Walking along pink blossoms in traditional Ao Dai",
          vi: "Dạo bước giữa lối hoa hồng trong tà áo dài truyền thống",
        },
        {
          id: "cp-02",
          photo: "saigon-balcony",
          set: "gallery",
          aspect: "4 / 5",
          pos: "58% 42%",
          en: "Framed by vintage blue shutters and quiet corridors",
          vi: "Khung hình bên ô cửa gỗ xanh và hành lang chung cư xưa",
        },
        {
          id: "cp-03",
          photo: "saigon-riverside",
          set: "highlights",
          aspect: "2 / 3",
          pos: "34% 40%",
          en: "Quiet steps along the Saigon River",
          vi: "Những bước chân lặng lẽ bên bờ sông Sài Gòn",
        },
        {
          id: "cp-04",
          photo: "saigon-apartment",
          set: "gallery",
          aspect: "3 / 2",
          en: "Holding hands beneath classic Saigon balconies",
          vi: "Nắm tay nhau trước dãy chung cư cũ Sài Gòn",
        },
        {
          id: "cp-05",
          photo: "saigon-blossoms",
          set: "gallery",
          aspect: "4 / 5",
          pos: "62% 38%",
          en: "Red silk catching late afternoon breeze",
          vi: "Tà áo dài đỏ khẽ bay trong gió chiều",
        },
        {
          id: "cp-06",
          photo: "saigon-riverside",
          set: "gallery",
          aspect: "3 / 2",
          en: "Saigon skyline softening in afternoon mist",
          vi: "Đường chân trời Sài Gòn dịu lại trong ánh chiều",
        },
        {
          id: "cp-07",
          photo: "saigon-apartment",
          set: "highlights",
          aspect: "4 / 5",
          pos: "50% 35%",
          en: "Unposed glance between vintage concrete walls",
          vi: "Ánh nhìn tự nhiên giữa khu tập thể cũ",
        },
        {
          id: "cp-08",
          photo: "saigon-balcony",
          set: "gallery",
          aspect: "3 / 2",
          en: "Warm light resting along old balcony railings",
          vi: "Nắng ấm dừng lại bên lan can ban công xưa",
        },
        {
          id: "cp-09",
          photo: "saigon-blossoms",
          set: "highlights",
          aspect: "5 / 4",
          pos: "48% 42%",
          en: "An unhurried walk surrounded by spring petals",
          vi: "Bước đi thong thả giữa sắc hoa mùa xuân",
        },
      ],
    },
    {
      slug: "wedding-day-saigon",
      img: "saigon-apartment",
      cat: "wedding",
      dateEn: "March 2026 · Ho Chi Minh City",
      dateVi: "Tháng 3, 2026 · TP. Hồ Chí Minh",
      labelEn: "Wedding Day",
      labelVi: "Phóng sự ngày cưới",
      metaEn: "Saigon · Documentary Wedding Day",
      metaVi: "Sài Gòn · Phóng sự ngày cưới",
      en: "A Day Full of Love",
      vi: "Một ngày đầy yêu thương",
      de: "Laughter, quiet glances, and honest celebration from morning tea ceremony to late evening.",
      dv: "Tiếng cười, ánh nhìn và những khoảnh khắc chân thật từ lễ gia tiên buổi sáng đến tiệc tối.",
      sets: [
        { id: "highlights", en: "Highlights", vi: "Highlights" },
        { id: "getting-ready", en: "Getting Ready", vi: "Chuẩn bị" },
        {
          id: "vietnamese-traditional-ceremony",
          en: "Vietnamese Traditional Ceremony",
          vi: "Lễ gia tiên",
        },
        { id: "ceremony", en: "Ceremony", vi: "Nghi lễ" },
        { id: "portraits", en: "Portraits", vi: "Chân dung" },
      ],
      photos: [
        {
          id: "wd-01",
          photo: "saigon-apartment",
          set: "highlights",
          aspect: "3 / 2",
          en: "Morning walk through the old neighborhood",
          vi: "Buổi sáng trên góc phố quen thuộc",
        },
        {
          id: "wd-02",
          photo: "saigon-blossoms",
          set: "ceremony",
          aspect: "2 / 3",
          pos: "58% 36%",
          en: "Unscripted laughter between ceremonies",
          vi: "Tiếng cười tự nhiên giữa các nghi lễ",
        },
        {
          id: "wd-03",
          photo: "saigon-balcony",
          set: "getting-ready",
          aspect: "4 / 5",
          pos: "62% 45%",
          en: "A quiet pause away from the crowd",
          vi: "Khoảng lặng nhỏ giữa ngày trọng đại",
        },
        {
          id: "wd-04",
          photo: "saigon-riverside",
          set: "portraits",
          aspect: "3 / 2",
          en: "Late afternoon light by the river",
          vi: "Ánh nắng cuối chiều bên sông",
        },
        {
          id: "wd-05",
          photo: "saigon-apartment",
          set: "getting-ready",
          aspect: "4 / 5",
          pos: "46% 36%",
          en: "Quiet excitement before stepping outside",
          vi: "Chút hồi hộp nhẹ nhàng trước giờ đón dâu",
        },
        {
          id: "wd-06",
          photo: "saigon-blossoms",
          set: "vietnamese-traditional-ceremony",
          aspect: "3 / 2",
          en: "Traditional red Ao Dai moments during the morning tea ceremony",
          vi: "Khoảnh khắc áo dài đỏ truyền thống trong lễ gia tiên buổi sáng",
        },
        {
          id: "wd-07",
          photo: "saigon-riverside",
          set: "portraits",
          aspect: "4 / 5",
          pos: "30% 42%",
          en: "Hand in hand as evening approaches",
          vi: "Nắm chặt tay nhau khi chiều dần buông",
        },
        {
          id: "wd-08",
          photo: "saigon-balcony",
          set: "vietnamese-traditional-ceremony",
          aspect: "3 / 2",
          en: "Family heritage framed by classic Saigon architecture",
          vi: "Nét truyền thống bên khung cửa kiến trúc Sài Gòn xưa",
        },
        {
          id: "wd-09",
          photo: "saigon-apartment",
          set: "vietnamese-traditional-ceremony",
          aspect: "4 / 5",
          pos: "52% 38%",
          en: "Stepping out together in traditional Vietnamese wedding attire",
          vi: "Sánh bước bên nhau trong trang phục cưới truyền thống Việt Nam",
        },
        {
          id: "wd-10",
          photo: "saigon-blossoms",
          set: "highlights",
          aspect: "3 / 2",
          en: "Warm embraces surrounded by blooming flowers",
          vi: "Những khoảnh khắc rạng rỡ giữa vườn hoa",
        },
      ],
    },
    {
      slug: "pre-wedding-vietnam",
      img: "saigon-riverside",
      cat: "pre",
      dateEn: "April 2026 · Saigon & Vietnam",
      dateVi: "Tháng 4, 2026 · Sài Gòn & Việt Nam",
      labelEn: "Pre-Wedding & Elopement",
      labelVi: "Pre-Wedding & Elopement",
      metaEn: "Vietnam · Destination Pre-Wedding & Elopement",
      metaVi: "Việt Nam · Pre-Wedding & Elopement",
      en: "Where Our Paths Meet",
      vi: "Nơi những con đường gặp nhau",
      de: "Unhurried destination sessions crafted for couples traveling across Saigon, Da Lat, Hoi An, and Phu Quoc.",
      dv: "Những buổi chụp thong thả dành cho các cặp đôi tại Sài Gòn, Đà Lạt, Hội An và Phú Quốc.",
      sets: [{ id: "highlights", en: "Highlights", vi: "Highlights" }],
      photos: [
        {
          id: "pw-01",
          photo: "saigon-riverside",
          set: "highlights",
          aspect: "3 / 2",
          en: "Looking out toward the city skyline together",
          vi: "Cùng nhìn về phía đường chân trời thành phố",
        },
        {
          id: "pw-02",
          photo: "saigon-apartment",
          set: "gallery",
          aspect: "4 / 5",
          pos: "54% 38%",
          en: "Natural movement in afternoon light",
          vi: "Chuyển động tự nhiên dưới ánh nắng chiều",
        },
        {
          id: "pw-03",
          photo: "saigon-blossoms",
          set: "highlights",
          aspect: "2 / 3",
          pos: "56% 40%",
          en: "Warm colors and unposed smiles",
          vi: "Sắc màu ấm áp và nụ cười không sắp đặt",
        },
        {
          id: "pw-04",
          photo: "saigon-balcony",
          set: "gallery",
          aspect: "3 / 2",
          en: "Ending the day in a quiet architectural frame",
          vi: "Khép lại buổi chiều trong khung hình kiến trúc xưa",
        },
        {
          id: "pw-05",
          photo: "saigon-riverside",
          set: "gallery",
          aspect: "4 / 5",
          pos: "36% 42%",
          en: "City breeze along the river promenade",
          vi: "Làn gió nhẹ dọc lối đi ven sông",
        },
        {
          id: "pw-06",
          photo: "saigon-blossoms",
          set: "gallery",
          aspect: "3 / 2",
          en: "Soft petals framing an unscripted walk",
          vi: "Lối hoa dịu dàng ôm lấy bước chân hai bạn",
        },
        {
          id: "pw-07",
          photo: "saigon-apartment",
          set: "highlights",
          aspect: "3 / 2",
          en: "Walking together under Saigon balconies",
          vi: "Sánh bước bên nhau dưới dãy ban công Sài Gòn",
        },
        {
          id: "pw-08",
          photo: "saigon-balcony",
          set: "highlights",
          aspect: "4 / 5",
          pos: "60% 44%",
          en: "Quiet silhouettes framed in blue timber",
          vi: "Dáng hình bình yên bên khung cửa gỗ xanh",
        },
      ],
    },
    {
      slug: "monochrome-saigon",
      img: "saigon-balcony",
      cat: "film",
      mono: true,
      dateEn: "35mm & Medium Format · Saigon",
      dateVi: "Film 35mm & Medium Format · Sài Gòn",
      labelEn: "Analog Film",
      labelVi: "Analog Film",
      metaEn: "Saigon · Analog Film Series",
      metaVi: "Sài Gòn · Bộ ảnh Analog Film",
      en: "Things Words Cannot Say",
      vi: "Những điều không cần lời",
      de: "When color steps aside, gesture, texture, and quiet expression carry the entire story.",
      dv: "Khi màu sắc lùi lại, ánh nhìn, cử chỉ và kết cấu ánh sáng kể trọn vẹn câu chuyện.",
      sets: [{ id: "highlights", en: "Highlights", vi: "Highlights" }],
      photos: [
        {
          id: "af-01",
          photo: "saigon-balcony",
          set: "highlights",
          aspect: "3 / 2",
          mono: true,
          en: "Quiet geometry on analog film grain",
          vi: "Nhịp điệu kiến trúc cùng hạt ảnh film mộc mạc",
        },
        {
          id: "af-02",
          photo: "saigon-apartment",
          set: "gallery",
          aspect: "2 / 3",
          pos: "52% 38%",
          mono: true,
          en: "Classic lines and candid gaze",
          vi: "Đường nét cổ điển và ánh nhìn tự nhiên",
        },
        {
          id: "af-03",
          photo: "saigon-riverside",
          set: "gallery",
          aspect: "4 / 5",
          pos: "34% 42%",
          mono: true,
          en: "Two silhouettes along the river",
          vi: "Hai bóng dáng nắm tay bên bờ sông",
        },
        {
          id: "af-04",
          photo: "saigon-blossoms",
          set: "highlights",
          aspect: "3 / 2",
          mono: true,
          en: "Timeless movement without distractions",
          vi: "Chuyển động vượt thời gian không chút phân tâm",
        },
        {
          id: "af-05",
          photo: "saigon-balcony",
          set: "gallery",
          aspect: "4 / 5",
          pos: "60% 42%",
          mono: true,
          en: "Light and shadow across old concrete",
          vi: "Ánh sáng và bóng đổ trên bức tường cũ",
        },
        {
          id: "af-06",
          photo: "saigon-apartment",
          set: "highlights",
          aspect: "3 / 2",
          mono: true,
          en: "Soft film contrast in late afternoon light",
          vi: "Độ tương phản dịu mắt trong nắng chiều",
        },
        {
          id: "af-07",
          photo: "saigon-blossoms",
          set: "gallery",
          aspect: "4 / 5",
          pos: "58% 38%",
          mono: true,
          en: "Gentle expression captured on 35mm",
          vi: "Cảm xúc nhẹ nhàng qua khung hình film 35mm",
        },
        {
          id: "af-08",
          photo: "saigon-riverside",
          set: "highlights",
          aspect: "3 / 2",
          mono: true,
          en: "Stillness against the city skyline",
          vi: "Khoảng lặng giữa nhịp sống thành phố",
        },
      ],
    },
  ],

  /**
   * Video nổi bật hiển thị trực tiếp ở mục Videography trên trang chủ (bấm Play xem ngay tại chỗ).
   * Hỗ trợ cả 3 nguồn (ưu tiên theo thứ tự):
   * - youtubeUrl: dán link YouTube (VD: "https://youtu.be/xxxx" hoặc "https://www.youtube.com/watch?v=xxxx")
   * - vimeoUrl: dán link Vimeo (VD: "https://vimeo.com/123456789")
   * - mp4Url: đường dẫn file .mp4 lưu trực tiếp trên web (mặc định đang dùng phim mẫu HD)
   */
  featuredVideo: {
    youtubeUrl: "",
    vimeoUrl: "",
    mp4Url: "/assets/videos/sinx-featured-film.mp4",
    posterPhoto: "saigon-blossoms",
    duration: "00:14",
    tagEn: "FEATURED WEDDING FILM · SAIGON",
    tagVi: "PHIM PHÓNG SỰ CƯỚI NỔI BẬT · SÀI GÒN",
    titleEn: "Quiet Vows & Honest Emotions",
    titleVi: "Lời hẹn ước & Cảm xúc chân thật",
    descEn: "Press play to watch directly here — unscripted movement, real voices, and warm Saigon light.",
    descVi: "Nhấn nút phát để xem trực tiếp ngay tại đây — chuyển động tự nhiên, âm thanh thật và ánh nắng Sài Gòn.",
  },

  weddingFilms: [
    {
      id: "prewedding-old-saigon",
      cat: "pre-wedding",
      photo: "saigon-riverside",
      tagEn: "PRE-WEDDING FILMS",
      tagVi: "PRE-WEDDING FILMS",
      duration: "03:20",
      en: "[Pre-Wedding] Afternoon Across Old Saigon",
      vi: "[Pre-Wedding] Buổi Chiều Qua Phố Cũ Sài Gòn",
      de: "An unhurried film portrait weaving through vintage apartment balconies, street sounds, and late sunlight.",
      dv: "Thước phim nhẹ nhàng len qua ban công chung cư cũ, nhịp phố Sài Gòn và nắng cuối chiều.",
    },
    {
      id: "elopement-vietnam",
      cat: "pre-wedding",
      photo: "saigon-balcony",
      tagEn: "PRE-WEDDING FILMS",
      tagVi: "PRE-WEDDING FILMS",
      duration: "05:15",
      en: "[Pre-Wedding] Just the Two of Us",
      vi: "[Pre-Wedding] Khoảng Trời Của Riêng Hai Đứa",
      de: "Intimate handheld storytelling with ambient sounds and handwritten letters read aloud.",
      dv: "Góc quay cầm tay gần gũi cùng âm thanh tự nhiên và những bức thư viết tay đọc cho nhau nghe.",
    },
    {
      id: "ceremony-saigon",
      cat: "documentary",
      photo: "saigon-blossoms",
      tagEn: "DOCUMENTARY WEDDING FILMS",
      tagVi: "DOCUMENTARY WEDDING FILMS",
      duration: "07:45",
      en: "[Documentary] Quiet Vows in Saigon",
      vi: "[Phóng Sự Cưới] Lời Hẹn Ước Giữa Sài Gòn",
      de: "Real vows, family laughter, and warm natural sound captured from morning tea ceremony to late evening.",
      dv: "Giọng nói thật, tiếng cười gia đình và âm thanh tự nhiên từ lễ gia tiên buổi sáng đến tiệc tối ấm cúng.",
    },
    {
      id: "highlight-blossoms",
      cat: "documentary",
      photo: "saigon-apartment",
      tagEn: "DOCUMENTARY WEDDING FILMS",
      tagVi: "DOCUMENTARY WEDDING FILMS",
      duration: "04:30",
      en: "[Documentary] Spring Blossoms & Honest Smiles",
      vi: "[Phóng Sự Cưới] Mùa Hoa Nở & Những Nụ Cười Chân Thật",
      de: "A short rhythmic edit celebrating spontaneous movement, quiet touches, and warm colors.",
      dv: "Bản dựng giàu nhịp điệu lưu giữ chuyển động tự nhiên, cái nắm tay và sắc màu ấm áp.",
    },
  ],

  /**
   * Bảng gói dịch vụ & giá tham khảo "Từ..." (Hiển thị USD khi xem EN, VND khi xem VI).
   * Bạn chỉnh trực tiếp mức giá bên dưới theo bảng giá thật của mình.
   */
  packages: [
    {
      id: "Couple / Ao Dai Session",
      tagEn: "SAIGON COUPLE & AO DAI",
      tagVi: "COUPLE & ÁO DÀI SÀI GÒN",
      titleEn: "Couple & Ao Dai Story",
      titleVi: "Bộ ảnh Couple & Áo Dài",
      priceEn: "From $350",
      priceVi: "Từ 6.500.000đ",
      durationEn: "2 – 3 hours · 1–2 iconic Saigon spots",
      durationVi: "2 – 3 giờ · 1–2 địa điểm Sài Gòn",
      descEn:
        "Ideal for visiting couples or engagements. Includes route planning, Ao Dai rental recommendations, and an online private gallery.",
      descVi:
        "Lý tưởng cho cặp đôi yêu sự nhẹ nhàng hoặc khách quốc tế đến Sài Gòn. Gồm tư vấn lịch trình, gợi ý thuê áo dài và thư viện ảnh riêng trực tuyến.",
      includesEn: [
        "100+ hand-edited high-resolution images",
        "Private password-protected online gallery",
        "Preview highlights delivered within 48 hours",
      ],
      includesVi: [
        "Hơn 100 ảnh chỉnh màu tỉ mỉ độ phân giải cao",
        "Thư viện ảnh online riêng có mã bảo vệ",
        "Trả trước ảnh preview trong vòng 48 giờ",
      ],
    },
    {
      id: "Pre-wedding",
      tagEn: "PRE-WEDDING",
      tagVi: "PRE-WEDDING",
      titleEn: "Before the Vows",
      titleVi: "Trước ngày cưới",
      priceEn: "From $650",
      priceVi: "Từ 12.000.000đ",
      durationEn: "Half-day or full-day · Saigon or Destination",
      durationVi: "Nửa ngày hoặc trọn ngày · Sài Gòn / Ngoại tỉnh",
      descEn:
        "A relaxed documentary session in a place meaningful to you — from Old Saigon streets to misty Da Lat pines or Hoi An lantern alleys.",
      descVi:
        "Một buổi chụp thoải mái tại nơi có ý nghĩa với hai bạn — từ phố cũ Sài Gòn đến rừng thông Đà Lạt hay phố cổ Hội An.",
      includesEn: [
        "250+ edited color & monochrome photographs",
        "Location, lighting & outfit timeline guidance",
        "Online client gallery with full-res downloads",
      ],
      includesVi: [
        "Hơn 250 ảnh màu tự nhiên & đen trắng chọn lọc",
        "Lên lịch trình địa điểm, ánh sáng và trang phục",
        "Thư viện ảnh riêng tải ảnh gốc chất lượng cao",
      ],
    },
    {
      id: "Wedding day",
      tagEn: "WEDDING DAY",
      tagVi: "PHÓNG SỰ NGÀY CƯỚI",
      titleEn: "The Wedding Day",
      titleVi: "Trọn vẹn ngày cưới",
      priceEn: "From $1,200",
      priceVi: "Từ 22.000.000đ",
      durationEn: "8 – 12 hours · Tea ceremony to reception",
      durationVi: "8 – 12 giờ · Từ lễ gia tiên đến tiệc tối",
      descEn:
        "Candid, uninterrupted documentary coverage from quiet morning preparations and Vietnamese tea ceremonies to late-night toasts.",
      descVi:
        "Ghi lại diễn biến ngày cưới liền mạch, từ lúc chuẩn bị buổi sáng, lễ gia tiên truyền thống đến những phút giây bên gia đình và bạn bè.",
      includesEn: [
        "500+ edited photographs (color + black & white)",
        "Pre-wedding consultation & timeline review",
        "Optional documentary wedding film add-on",
      ],
      includesVi: [
        "Hơn 500 ảnh hoàn chỉnh (màu tự nhiên + đen trắng)",
        "Tư vấn kịch bản ánh sáng & lịch trình trước cưới",
        "Có thể kết hợp gói quay phim phóng sự cưới",
      ],
    },
    {
      id: "Elopement",
      tagEn: "ELOPEMENT",
      tagVi: "ELOPEMENT RIÊNG TƯ",
      titleEn: "An Intimate Escape",
      titleVi: "Lời hẹn riêng tư",
      priceEn: "From $900",
      priceVi: "Từ 16.000.000đ",
      durationEn: "Custom coverage · Vietnam & Southeast Asia",
      durationVi: "Linh hoạt thời lượng · Khắp Việt Nam & ĐNÁ",
      descEn:
        "Tailored for smaller, deeply personal vows in Phu Quoc, Hoi An, Da Lat, Ha Long, or anywhere your celebration takes you.",
      descVi:
        "Dành cho những lễ cưới nhỏ ấm cúng tại Phú Quốc, Hội An, Đà Lạt, Hạ Long hay bất cứ nơi đâu hai bạn chọn trao lời hẹn ước.",
      includesEn: [
        "Custom destination scouting & light plan",
        "Bilingual communication (English & Vietnamese)",
        "Online gallery ready to share with family abroad",
      ],
      includesVi: [
        "Khảo sát địa điểm & kế hoạch ánh sáng riêng",
        "Giao tiếp song ngữ Việt – Anh thuận tiện cho khách mời",
        "Thư viện ảnh online dễ dàng chia sẻ cho người thân ở xa",
      ],
    },
  ],

  /**
   * Đánh giá của khách hàng — Thay bằng lời nhận xét thật từ các cặp đôi của bạn.
   */
  testimonials: [
    {
      quoteEn:
        "We visited Saigon from Australia and wanted honest Ao Dai portraits that didn't feel staged. Sinx knew every quiet alley and vintage balcony — the photos feel like film stills from our favorite memory.",
      quoteVi:
        "Tụi mình từ Úc về Sài Gòn và muốn một bộ ảnh áo dài thật tự nhiên chứ không gượng gạo. Sinx rành từng con hẻm nhỏ và chung cư cũ — xem ảnh mà như thước phim kỷ niệm đẹp nhất của hai đứa.",
      couple: "Hannah & Minh",
      originEn: "Melbourne, Australia · Saigon Ao Dai Session",
      originVi: "Melbourne, Úc · Bộ ảnh Áo Dài Sài Gòn",
    },
    {
      quoteEn:
        "Neither of us is comfortable in front of a camera, yet within ten minutes we completely forgot we were being photographed. Our family abroad cried scrolling through the online gallery.",
      quoteVi:
        "Cả hai đứa đều ngại đứng trước ống kính, nhưng chỉ sau 10 phút tụi mình quên hẳn là đang chụp ảnh. Gia đình bên nước ngoài đã bật khóc khi mở link thư viện ảnh xem lại ngày cưới.",
      couple: "Claire & David",
      originEn: "London, UK · Documentary Wedding Day",
      originVi: "London, Anh · Phóng sự ngày cưới",
    },
    {
      quoteEn:
        "Everything from remote planning over WhatsApp to selecting our favorite frames online was effortless. The colors are warm, timeless, and completely true to how the day felt.",
      quoteVi:
        "Từ lúc trao đổi lịch trình từ xa cho đến khi tự vào chọn ảnh yêu thích trên web đều cực kỳ tiện. Màu ảnh ấm áp, tinh tế và giữ nguyên cảm xúc của ngày hôm đó.",
      couple: "Linh & Thomas",
      originEn: "Singapore · Pre-Wedding in Saigon",
      originVi: "Singapore · Pre-Wedding tại Sài Gòn",
    },
  ],

  /**
   * Thông tin riêng cho trang Khách hàng Quốc tế (International Couples)
   */
  international: {
    destinations: [
      {
        photo: "saigon-apartment",
        nameEn: "Saigon (Ho Chi Minh City)",
        nameVi: "Sài Gòn (TP. Hồ Chí Minh)",
        noteEn: "Home base — no travel fee. Vintage apartments, Saigon Riverside, flower markets & hidden alleys.",
        noteVi: "Khu vực chính — không phụ phí di chuyển. Chung cư cũ, bờ sông Sài Gòn, chợ hoa và hẻm xưa.",
      },
      {
        photo: "saigon-blossoms",
        nameEn: "Hoi An & Da Nang",
        nameVi: "Hội An & Đà Nẵng",
        noteEn: "Golden lantern streets, heritage yellow walls, and quiet coastal sunrises.",
        noteVi: "Phố đèn lồng, tường vàng cổ kính và bình minh yên bình bên bờ biển miền Trung.",
      },
      {
        photo: "saigon-balcony",
        nameEn: "Da Lat Highlands",
        nameVi: "Cao nguyên Đà Lạt",
        noteEn: "Misty pine forests, cool mountain air, and intimate European-inspired villas.",
        noteVi: "Rừng thông sương sớm, tiết trời se lạnh và những căn biệt thự cổ riêng tư.",
      },
      {
        photo: "saigon-riverside",
        nameEn: "Phu Quoc & Coastal Resorts",
        nameVi: "Phú Quốc & Biển đảo",
        noteEn: "Barefoot sunset vows, beachfront elopements, and destination resort celebrations.",
        noteVi: "Lời hẹn ước hoàng hôn trên biển, elopement và tiệc cưới resort cùng bạn bè quốc tế.",
      },
    ],
    steps: [
      {
        num: "01",
        titleEn: "Say Hello & Share Your Dates",
        titleVi: "Gửi lời chào & Ngày dự kiến",
        descEn: "Message via the form, WhatsApp, or Instagram. We reply within 24 hours in English or Vietnamese.",
        descVi: "Nhắn qua form, WhatsApp hoặc Instagram. Chúng tôi phản hồi trong vòng 24 giờ bằng tiếng Anh hoặc Việt.",
      },
      {
        num: "02",
        titleEn: "Custom Route & Ao Dai Support",
        titleVi: "Lên lịch trình & Hỗ trợ Áo Dài",
        descEn:
          "We help plan the best light, recommend trusted Ao Dai tailors/rentals and hair & makeup artists in Saigon.",
        descVi:
          "Tư vấn khung giờ ánh sáng đẹp, giới thiệu địa chỉ thuê/may áo dài và trang điểm uy tín tại Sài Gòn.",
      },
      {
        num: "03",
        titleEn: "Easy Remote Deposit",
        titleVi: "Giữ lịch từ xa linh hoạt",
        descEn: "Reserve your date smoothly via Wise, PayPal, or international bank transfer with a clear bilingual contract.",
        descVi: "Giữ lịch dễ dàng qua Wise, PayPal hoặc chuyển khoản ngân hàng kèm thỏa thuận song ngữ rõ ràng.",
      },
      {
        num: "04",
        titleEn: "Private Online Gallery Delivery",
        titleVi: "Giao ảnh qua Thư viện riêng online",
        descEn:
          "Receive a private access code to view, favorite, share with family worldwide, and download full-resolution files.",
        descVi:
          "Nhận mã truy cập riêng để xem, thả tim chọn ảnh, chia sẻ cho người thân khắp nơi và tải file gốc độ phân giải cao.",
      },
    ],
  },

  blogPosts: [
    {
      id: "saigon-morning",
      img: "saigon-apartment",
      date: "2026 · Saigon",
      en: "Why unscripted moments age better than poses",
      vi: "Vì sao những khoảnh khắc tự nhiên luôn bền đẹp hơn tạo dáng",
      de: "Notes on slowing down on your wedding morning so the people you love stay at the center of every frame.",
      dv: "Vài ghi chép nhỏ về việc sống chậm lại trong buổi sáng ngày cưới để cảm xúc và người thân luôn là trung tâm của từng khung hình.",
      bodyEn: [
        "Years after the wedding day, the frames couples return to most are rarely the ones where everyone stood stiffly looking at the lens. They are the glance between parents during the tea ceremony, a quiet laugh before walking down the aisle, and hands held tightly under the table.",
        "Documentary photography is not about stepping back and doing nothing; it is about reading the rhythm of the room, anticipating emotion, and giving you gentle guidance only when it truly helps.",
      ],
      bodyVi: [
        "Nhiều năm sau ngày cưới, những bức ảnh khiến hai bạn dừng lại lâu nhất thường không phải là những tấm đứng tạo dáng thật ngay ngắn trước ống kính. Đó là ánh mắt cha mẹ trong lễ gia tiên, nụ cười khẽ trước giờ bước vào lễ đường, hay cái nắm tay thật chặt dưới bàn tiệc.",
        "Chụp ảnh phóng sự cưới không có nghĩa là đứng ngoài quan sát thụ động; đó là lắng nghe nhịp điệu của không gian, đón trước cảm xúc và chỉ hướng dẫn nhẹ nhàng khi thật sự cần thiết.",
      ],
    },
    {
      id: "ao-dai-saigon-guide",
      img: "saigon-blossoms",
      date: "2026 · Travel Guide",
      en: "Planning an Ao Dai couple session in Saigon (for international visitors)",
      vi: "Hướng dẫn chụp bộ ảnh Áo Dài tại Sài Gòn cho cặp đôi quốc tế",
      de: "Everything overseas couples should know about best hours, iconic old apartments, and renting Ao Dai in Ho Chi Minh City.",
      dv: "Những lưu ý hữu ích về khung giờ ánh sáng đẹp, chung cư cũ và cách thuê áo dài tại TP. Hồ Chí Minh.",
      bodyEn: [
        "Saigon offers an unforgettable contrast for couples visiting Vietnam: heritage yellow-and-teal apartment balconies tucked minutes away from a modern riverfront skyline.",
        "Starting early around 6:30 AM or catching golden hour from 3:30 PM gives you gentle light, cooler air, and quiet streets. We also share trusted local Ao Dai rental boutiques and makeup artists who speak English so you can travel light.",
      ],
      bodyVi: [
        "Sài Gòn mang đến sự tương phản rất riêng cho các cặp đôi: những dãy chung cư cũ rêu phong nằm cách bờ sông hiện đại chỉ vài phút di chuyển.",
        "Bắt đầu từ khoảng 6:30 sáng hoặc đón nắng chiều từ 15:30 sẽ cho ánh sáng dịu mắt, thời tiết dễ chịu và đường phố thoáng đãng. Chúng tôi cũng luôn sẵn lòng giới thiệu các tiệm thuê áo dài và makeup uy tín để bạn không cần chuẩn bị cồng kềnh.",
      ],
    },
    {
      id: "black-and-white",
      img: "saigon-balcony",
      mono: true,
      date: "2026 · Notes",
      en: "The quiet honesty of black & white frames",
      vi: "Sự chân thật lặng lẽ của những khung hình đen trắng",
      de: "When color steps aside, gesture, texture, and expression carry the entire story.",
      dv: "Khi màu sắc lùi lại phía sau, ánh nhìn, cử chỉ và cảm xúc sẽ kể trọn vẹn câu chuyện.",
      bodyEn: [
        "Some moments feel timeless the second they happen. Stripping away distractions in monochrome draws the eye straight to a tear, a warm embrace, or the grain of afternoon light across a room.",
        "Every Sinx Photographer gallery blends warm, true-to-life color photographs with carefully curated black-and-white frames so your story feels cohesive from morning to late night.",
      ],
      bodyVi: [
        "Có những khoảnh khắc mang cảm giác vượt thời gian ngay khi vừa diễn ra. Khi lược bỏ yếu tố gây phân tâm bằng sắc độ đen trắng, ánh nhìn sẽ đi thẳng vào giọt nước mắt, cái ôm thật chặt hay vệt nắng chiều ngang căn phòng.",
        "Mỗi bộ ảnh của Sinx Photographer luôn kết hợp hài hòa giữa tông màu ấm tự nhiên và những khung hình đen trắng chọn lọc để câu chuyện liền mạch từ sáng sớm đến cuối tiệc.",
      ],
    },
    {
      id: "intimate-elopement",
      img: "saigon-riverside",
      date: "2026 · Elopement",
      en: "Designing an intimate elopement in Vietnam that feels like you",
      vi: "Tổ chức một buổi elopement riêng tư tại Việt Nam mang dấu ấn của hai bạn",
      de: "How smaller celebrations create space for meaningful vows and unhurried memories.",
      dv: "Vì sao những buổi lễ nhỏ gọn lại mở ra nhiều không gian hơn cho lời hẹn ước và ký ức trọn vẹn.",
      bodyEn: [
        "An elopement can mean just the two of you by the ocean at sunrise, or a long dinner table with twenty of your closest people. There is no single template to follow.",
        "Start with the atmosphere you love most, keep the schedule unhurried, and let the photography preserve the quiet warmth of the day as it unfolds.",
      ],
      bodyVi: [
        "Elopement có thể chỉ có hai bạn bên bờ biển lúc bình minh, hoặc một bàn tiệc dài ấm cúng cùng hai mươi người thân thiết nhất. Không có khuôn mẫu cố định nào cả.",
        "Hãy bắt đầu từ không gian khiến hai bạn thấy thoải mái nhất, giữ nhịp ngày cưới thật thong thả và để nhiếp ảnh lưu giữ hơi ấm tự nhiên của từng khoảnh khắc.",
      ],
    },
  ],

  /**
   * KHU VỰC ALBUM RIÊNG CHO KHÁCH HÀNG (Client Gallery)
   * Mỗi cặp đôi có 1 mã truy cập riêng (không phân biệt hoa/thường).
   * Bạn thêm khách mới bằng cách copy 1 block bên dưới, đổi mã code, tên cặp đôi,
   * link tải toàn bộ (Google Drive / Pixieset) và danh sách ảnh.
   */
  clientGalleries: [
    {
      code: "SINX2026",
      isSample: true,
      couple: "Minh & Alex",
      dateEn: "Spring 2026 · Saigon, Vietnam",
      dateVi: "Mùa xuân 2026 · Sài Gòn, Việt Nam",
      titleEn: "Ao Dai Couple Session · Old Saigon",
      titleVi: "Bộ ảnh Áo Dài · Phố cũ Sài Gòn",
      noteEn:
        "Welcome to your private gallery. Tap the heart icon on your favorite frames for album printing or extra retouching, then click 'Send Selected List' to notify Sinx.",
      noteVi:
        "Chào mừng hai bạn đến với thư viện ảnh riêng. Hãy bấm biểu tượng trái tim ở những tấm ảnh muốn chọn in album hoặc chỉnh sửa thêm, sau đó bấm 'Gửi danh sách đã chọn' cho Sinx.",
      // Dán link thư mục Google Drive gốc của khách vào đây để nút "Tải toàn bộ" hoạt động
      downloadAllUrl: "",
      photos: [
        {
          id: "SINX-001",
          photo: "saigon-blossoms",
          captionEn: "Blossom path along Saigon Riverside",
          captionVi: "Lối hoa hồng bên bờ sông Sài Gòn",
        },
        {
          id: "SINX-002",
          photo: "saigon-riverside",
          captionEn: "Hand in hand facing Landmark 81",
          captionVi: "Nắm tay dạo bước hướng về Landmark 81",
        },
        {
          id: "SINX-003",
          photo: "saigon-balcony",
          captionEn: "Vintage Saigon apartment corridor",
          captionVi: "Hành lang chung cư cũ Sài Gòn",
        },
        {
          id: "SINX-004",
          photo: "saigon-apartment",
          captionEn: "Low angle beneath classic balconies",
          captionVi: "Góc máy thấp trước dãy ban công xưa",
        },
        {
          id: "SINX-005",
          photo: "saigon-balcony",
          mono: true,
          captionEn: "Monochrome edition · Quiet balcony",
          captionVi: "Phiên bản đen trắng · Góc ban công yên bình",
        },
        {
          id: "SINX-006",
          photo: "saigon-riverside",
          mono: true,
          captionEn: "Monochrome edition · Riverside walk",
          captionVi: "Phiên bản đen trắng · Dạo bước bên sông",
        },
      ],
    },
  ],

  /**
   * Dải bài đăng Instagram tự động lướt ngang ở cuối trang chủ (ngay trên footer).
   * - Muốn tự động đồng bộ bài viết mới nhất từ Instagram @sinx.photo: tạo feed miễn phí tại https://behold.so rồi dán link JSON vào `feedJsonUrl`.
   * - Hoặc chỉnh trực tiếp danh sách `posts` bên dưới: thay `url` bằng đường dẫn từng bài viết cụ thể (VD: https://www.instagram.com/p/XXXXX/).
   */
  instagramFeed: {
    handle: "@sinx.photo",
    profileUrl: "https://www.instagram.com/sinx.photo/",
    feedJsonUrl: "https://feeds.behold.so/eOSxt1bTQ0pLER1xZ0gr",
    posts: [
      {
        id: "ig-01",
        photo: "saigon-blossoms",
        pos: "54% 40%",
        url: "https://www.instagram.com/sinx.photo/",
        type: "carousel",
        captionEn: "Red Ao Dai & spring blossoms along the Saigon River.",
        captionVi: "Tà áo dài đỏ giữa lối hoa mùa xuân ven sông Sài Gòn.",
      },
      {
        id: "ig-02",
        photo: "saigon-apartment",
        pos: "50% 35%",
        url: "https://www.instagram.com/sinx.photo/",
        type: "photo",
        captionEn: "Unscripted morning light beneath classic Saigon balconies.",
        captionVi: "Ánh sáng buổi sớm dưới những dãy ban công chung cư xưa.",
      },
      {
        id: "ig-03",
        photo: "saigon-balcony",
        pos: "60% 42%",
        url: "https://www.instagram.com/sinx.photo/",
        type: "carousel",
        captionEn: "Blue timber shutters and quiet heritage corners in District 1.",
        captionVi: "Ô cửa gỗ xanh và góc bình yên giữa lòng phố cũ Sài Gòn.",
      },
      {
        id: "ig-04",
        photo: "saigon-riverside",
        pos: "38% 42%",
        url: "https://www.instagram.com/sinx.photo/",
        type: "photo",
        captionEn: "Hand in hand as late afternoon softens over the skyline.",
        captionVi: "Nắm tay nhau khi nắng cuối chiều dịu lại bên bờ sông.",
      },
      {
        id: "ig-05",
        photo: "saigon-blossoms",
        pos: "64% 38%",
        mono: true,
        url: "https://www.instagram.com/sinx.photo/",
        type: "photo",
        captionEn: "35mm analog film grain — honest gestures that never age.",
        captionVi: "Hạt ảnh analog film 35mm — những cử chỉ mộc mạc vượt thời gian.",
      },
      {
        id: "ig-06",
        photo: "saigon-apartment",
        pos: "46% 40%",
        url: "https://www.instagram.com/sinx.photo/",
        type: "carousel",
        captionEn: "From Vietnamese traditional tea ceremony to late evening toasts.",
        captionVi: "Từ lễ gia tiên truyền thống buổi sáng đến tiệc tối ấm cúng.",
      },
      {
        id: "ig-07",
        photo: "saigon-balcony",
        pos: "54% 46%",
        mono: true,
        url: "https://www.instagram.com/sinx.photo/",
        type: "photo",
        captionEn: "Quiet geometry & honest emotions — SINX PHOTO Saigon.",
        captionVi: "Nhịp điệu ánh sáng & cảm xúc chân thật — SINX PHOTO Sài Gòn.",
      },
      {
        id: "ig-08",
        photo: "saigon-riverside",
        pos: "30% 44%",
        url: "https://www.instagram.com/sinx.photo/",
        type: "carousel",
        captionEn: "Destination couples & Ao Dai stories across Vietnam.",
        captionVi: "Đồng hành cùng các cặp đôi và bộ ảnh Áo Dài khắp Việt Nam.",
      },
    ],
  },
};
