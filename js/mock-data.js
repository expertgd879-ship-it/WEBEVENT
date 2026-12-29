/**
 * Dữ liệu mẫu cho Bản v3 (không còn Video ngắn).
 * Gồm 4 bài Ảnh đơn và 4 bài Bộ ảnh (mỗi Bộ ảnh có nhiều ảnh placeholder SVG màu).
 * Số liệu vote_count (bình chọn) và favorite_count (yêu thích) được tách riêng biệt
 * để 2 tab "Bình chọn nhiều nhất" và "Yêu thích" thống kê độc lập.
 */
window.MOCK_DATA = {
  submissions: [
    {
      entry_id: "FLC01",
      title: "Nắng sớm sân trường",
      author_team: "Nhóm Ống Kính Đỏ",
      category: "Ảnh đơn",
      description:
        "Tia nắng đầu xuân rọi qua tán mai và hàng cờ đỏ, ghi lại khoảnh khắc bình yên trước giờ khai mạc Hội Xuân.",
      image_url: "",
      images: [
        { bg: "#9e2a25", accent: "#f0ca6d", label: "Ảnh đơn · Nắng mai" }
      ],
      vote_count: 17,
      favorite_count: 19,
      is_visible: true,
      display_order: 1
    },
    {
      entry_id: "FLC02",
      title: "Phố đèn lồng về đêm",
      author_team: "Trần Gia Huy",
      category: "Bộ ảnh",
      description:
        "Bộ 4 khung hình kể trọn bầu không khí khu gian hàng ẩm thực và trò chơi dân gian khi hoàng hôn buông xuống.",
      image_url: "",
      images: [
        { bg: "#b55d19", accent: "#f8dc8c", label: "Ảnh 1 · Toàn cảnh phố đèn" },
        { bg: "#8c2320", accent: "#f0ca6d", label: "Ảnh 2 · Dãy lồng đèn đỏ" },
        { bg: "#6c3424", accent: "#f3d6b6", label: "Ảnh 3 · Gian hàng trà xuân" },
        { bg: "#4a251c", accent: "#f6cf68", label: "Ảnh 4 · Góc phố lên đèn" }
      ],
      vote_count: 15,
      favorite_count: 14,
      is_visible: true,
      display_order: 2
    },
    {
      entry_id: "FLC03",
      title: "Nét mực thư pháp",
      author_team: "Lê Khánh Linh",
      category: "Ảnh đơn",
      description:
        "Cận cảnh bàn tay ông đồ trẻ nắn nót chữ An trên nền giấy đỏ giữa nụ cười rạng rỡ của sinh viên xin chữ đầu năm.",
      image_url: "",
      images: [
        { bg: "#5a2822", accent: "#f0ca6d", label: "Ảnh đơn · Thư pháp giấy đỏ" }
      ],
      vote_count: 14,
      favorite_count: 16,
      is_visible: true,
      display_order: 3
    },
    {
      entry_id: "FLC04",
      title: "Sắc xuân miền Tây giữa sân trường",
      author_team: "CLB Nhiếp Ảnh Góc Ấm",
      category: "Bộ ảnh",
      description:
        "Bộ 5 ảnh tái hiện góc chợ nổi thu nhỏ, xuồng hoa cúc mâm xôi và nón lá mộc mạc mang đậm nét truyền thống Việt.",
      image_url: "",
      images: [
        { bg: "#8f3224", accent: "#f7d47c", label: "Ảnh 1 · Xuồng hoa trước cổng" },
        { bg: "#a46a1d", accent: "#fff0c4", label: "Ảnh 2 · Chậu cúc mâm xôi" },
        { bg: "#763826", accent: "#f2c97a", label: "Ảnh 3 · Chiếc nón lá tre" },
        { bg: "#634124", accent: "#f4dfb8", label: "Ảnh 4 · Gánh hàng quê" },
        { bg: "#982d26", accent: "#f9df97", label: "Ảnh 5 · Nụ cười ngày hội" }
      ],
      vote_count: 22,
      favorite_count: 13,
      is_visible: true,
      display_order: 4
    },
    {
      entry_id: "FLC05",
      title: "Chiếc nón nghiêng dưới hiên tre",
      author_team: "Nguyễn Thảo Vy",
      category: "Ảnh đơn",
      description:
        "Khung hình tối giản tôn lên vẻ đẹp mộc mạc của tà áo dài kem dưới bóng nắng xuyên qua mái tre đan.",
      image_url: "",
      images: [
        { bg: "#7a5330", accent: "#f5dfac", label: "Ảnh đơn · Hiên tre" }
      ],
      vote_count: 12,
      favorite_count: 11,
      is_visible: true,
      display_order: 5
    },
    {
      entry_id: "FLC06",
      title: "Nụ cười tình nguyện viên",
      author_team: "Team Hậu Cần 04",
      category: "Bộ ảnh",
      description:
        "Chuỗi 3 bức chân dung gần gũi về những thành viên âm thầm giữ khuôn viên Hội Xuân gọn gàng và ấm áp.",
      image_url: "",
      images: [
        { bg: "#7d2e28", accent: "#f2d6b6", label: "Ảnh 1 · Chuẩn bị buổi sáng" },
        { bg: "#98650f", accent: "#fbedc4", label: "Ảnh 2 · Treo câu đối đỏ" },
        { bg: "#5d3a2c", accent: "#f1d7b8", label: "Ảnh 3 · Sau giờ khai mạc" }
      ],
      vote_count: 9,
      favorite_count: 10,
      is_visible: true,
      display_order: 6
    },
    {
      entry_id: "FLC07",
      title: "Bánh chưng góc phố",
      author_team: "Nguyễn Quốc Bảo",
      category: "Ảnh đơn",
      description:
        "Ánh lửa hồng bập bùng bên nồi bánh chưng đêm giáp Tết, kết nối những bạn sinh viên xa nhà.",
      image_url: "",
      images: [
        { bg: "#6d291d", accent: "#f3c76b", label: "Ảnh đơn · Bếp lửa đêm" }
      ],
      vote_count: 11,
      favorite_count: 15,
      is_visible: true,
      display_order: 7
    },
    {
      entry_id: "FLC08",
      title: "Trò chơi dân gian đầu năm",
      author_team: "Đội Ký Ức Trẻ",
      category: "Bộ ảnh",
      description:
        "4 khoảnh khắc sôi nổi tại khu vực ô ăn quan, ném còn và kéo co đầy tiếng cười rộn rã.",
      image_url: "",
      images: [
        { bg: "#9e4422", accent: "#f9dda0", label: "Ảnh 1 · Bàn ô ăn quan" },
        { bg: "#8a5a19", accent: "#faecc8", label: "Ảnh 2 · Khoảnh khắc ném còn" },
        { bg: "#7a2320", accent: "#f4cb77", label: "Ảnh 3 · Kéo co chung kết" },
        { bg: "#563b2a", accent: "#f2dec0", label: "Ảnh 4 · Cổ vũ hết mình" }
      ],
      vote_count: 16,
      favorite_count: 12,
      is_visible: true,
      display_order: 8
    }
  ],

  users: [
    {
      user_id: "SE180001",
      full_name: "Nguyễn Minh Anh",
      email: "minhanh@example.com",
      phone: "0901234567",
      class_or_unit: "SE18A",
      voted_single_id: "FLC01",
      voted_album_id: "FLC02",
      voted_favorite_id: "FLC02",
      created_at: "2026-12-28T09:15:00+07:00",
      updated_at: "2026-12-28T09:18:00+07:00",
      status: "ACTIVE"
    },
    {
      user_id: "SE180002",
      full_name: "Phạm Hoàng Nam",
      email: "hoangnam@example.com",
      phone: "0912345678",
      class_or_unit: "MKT18B",
      voted_single_id: "FLC03",
      voted_album_id: "",
      voted_favorite_id: "FLC03",
      created_at: "2026-12-28T10:05:00+07:00",
      updated_at: "2026-12-28T10:06:12+07:00",
      status: "ACTIVE"
    }
  ],

  votes: [
    {
      vote_id: "V-DEMO-01",
      timestamp: "2026-12-28T09:16:00+07:00",
      user_id: "SE180001",
      full_name: "Nguyễn Minh Anh",
      entry_id: "FLC01",
      entry_title: "Nắng sớm sân trường",
      category: "Ảnh đơn",
      vote_type: "CATEGORY",
      action: "VOTE"
    },
    {
      vote_id: "V-DEMO-02",
      timestamp: "2026-12-28T09:17:00+07:00",
      user_id: "SE180001",
      full_name: "Nguyễn Minh Anh",
      entry_id: "FLC02",
      entry_title: "Phố đèn lồng về đêm",
      category: "Bộ ảnh",
      vote_type: "CATEGORY",
      action: "VOTE"
    },
    {
      vote_id: "V-DEMO-03",
      timestamp: "2026-12-28T09:18:00+07:00",
      user_id: "SE180001",
      full_name: "Nguyễn Minh Anh",
      entry_id: "FLC02",
      entry_title: "Phố đèn lồng về đêm",
      category: "Bộ ảnh",
      vote_type: "FAVORITE",
      action: "FAVORITE"
    },
    {
      vote_id: "V-DEMO-04",
      timestamp: "2026-12-28T10:06:12+07:00",
      user_id: "SE180002",
      full_name: "Phạm Hoàng Nam",
      entry_id: "FLC03",
      entry_title: "Nét mực thư pháp",
      category: "Ảnh đơn",
      vote_type: "CATEGORY",
      action: "VOTE"
    }
  ]
};
