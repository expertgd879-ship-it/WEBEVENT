/**
 * Dữ liệu mẫu dùng cho chế độ Mock Data (Bước 1).
 * Cấu trúc trường bám sát các cột của 3 tab Google Sheets:
 *   - Submissions: bài dự thi (kèm màu placeholder SVG cơ bản)
 *   - Users: người dùng mẫu đã có sẵn để test luồng Login -> khôi phục nguyên trạng
 *   - Votes: nhật ký các lượt bình chọn tương ứng
 */
window.MOCK_DATA = {
  submissions: [
    {
      entry_id: "FLC01",
      title: "Nắng sớm sân trường",
      author_team: "Nhóm Ống Kính Đỏ",
      category: "Ảnh đơn",
      description:
        "Khoảnh khắc những tia nắng đầu tiên chiếu qua cành mai và hàng cờ Hội Xuân, ghi lại nhịp khởi đầu rộn ràng của các câu lạc bộ.",
      image_url: "",
      placeholder: { bg: "#c0392b", accent: "#f3c65f", label: "Ảnh đơn · Sắc Xuân" },
      vote_count: 14,
      is_visible: true,
      display_order: 1
    },
    {
      entry_id: "FLC02",
      title: "Phố đèn lồng về đêm",
      author_team: "Trần Gia Huy",
      category: "Bộ ảnh",
      description:
        "Bộ 5 khung hình kể câu chuyện khu gian hàng ẩm thực và trò chơi dân gian khi hoàng hôn buông xuống, lung linh ánh đèn lồng đỏ.",
      image_url: "",
      placeholder: { bg: "#d4881e", accent: "#fff3cc", label: "Bộ ảnh · Ánh Đèn" },
      vote_count: 11,
      is_visible: true,
      display_order: 2
    },
    {
      entry_id: "FLC03",
      title: "Giai điệu ngày hội",
      author_team: "CLB Media Nhịp Trẻ",
      category: "Video ngắn",
      description:
        "Thước phim 60 giây tua nhanh từ lúc dựng cổng tre, tập văn nghệ đến tiếng reo hò bùng nổ tại sân khấu chính Hội Xuân.",
      image_url: "",
      placeholder: { bg: "#2e6f5e", accent: "#cde8dd", label: "Video · 60s" },
      vote_count: 9,
      is_visible: true,
      display_order: 3
    },
    {
      entry_id: "FLC04",
      title: "Nét mực thư pháp",
      author_team: "Lê Khánh Linh",
      category: "Ảnh đơn",
      description:
        "Cận cảnh bàn tay ông đồ trẻ nắn nót chữ An trên giấy đỏ giữa tiếng cười nói của sinh viên xin chữ đầu năm.",
      image_url: "",
      placeholder: { bg: "#355c7d", accent: "#d9e8f5", label: "Ảnh đơn · Cận Cảnh" },
      vote_count: 16,
      is_visible: true,
      display_order: 4
    },
    {
      entry_id: "FLC05",
      title: "Nụ cười tình nguyện viên",
      author_team: "Team Hậu Cần 04",
      category: "Bộ ảnh",
      description:
        "Chuỗi ảnh chân dung mộc mạc tôn vinh những thành viên âm thầm giữ cho khuôn viên Hội Xuân luôn sạch đẹp và ấm áp.",
      image_url: "",
      placeholder: { bg: "#8e443d", accent: "#f2d4cf", label: "Bộ ảnh · Chân Dung" },
      vote_count: 8,
      is_visible: true,
      display_order: 5
    },
    {
      entry_id: "FLC06",
      title: "Bánh chưng góc phố",
      author_team: "Nguyễn Quốc Bảo",
      category: "Video ngắn",
      description:
        "Góc nhìn gần gũi về buổi gói bánh chưng của các bạn sinh viên xa nhà, kết nối hương vị Tết truyền thống ngay trong sân trường.",
      image_url: "",
      placeholder: { bg: "#6c5b7b", accent: "#eadff2", label: "Video · Hậu Trường" },
      vote_count: 12,
      is_visible: true,
      display_order: 6
    }
  ],

  users: [
    {
      user_id: "SE180001",
      full_name: "Nguyễn Minh Anh",
      email: "minhanh@example.com",
      phone: "0901234567",
      class_or_unit: "SE18A",
      voted_ids: ["FLC01"],
      remaining_votes: 0,
      created_at: "2026-12-22T09:15:00+07:00",
      updated_at: "2026-12-22T09:16:10+07:00",
      status: "ACTIVE"
    },
    {
      user_id: "SE180002",
      full_name: "Phạm Hoàng Nam",
      email: "hoangnam@example.com",
      phone: "0912345678",
      class_or_unit: "MKT18B",
      voted_ids: ["FLC04"],
      remaining_votes: 0,
      created_at: "2026-12-22T10:05:00+07:00",
      updated_at: "2026-12-22T10:06:12+07:00",
      status: "ACTIVE"
    }
  ],

  votes: [
    {
      vote_id: "V-DEMO-01",
      timestamp: "2026-12-22T09:16:10+07:00",
      user_id: "SE180001",
      full_name: "Nguyễn Minh Anh",
      entry_id: "FLC01",
      entry_title: "Nắng sớm sân trường",
      action: "VOTE"
    },
    {
      vote_id: "V-DEMO-02",
      timestamp: "2026-12-22T10:06:12+07:00",
      user_id: "SE180002",
      full_name: "Phạm Hoàng Nam",
      entry_id: "FLC04",
      entry_title: "Nét mực thư pháp",
      action: "VOTE"
    }
  ]
};
