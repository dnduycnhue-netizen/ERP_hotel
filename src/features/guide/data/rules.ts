import type { RuleGroup } from "../types";

/** Quy tắc nghiệp vụ hệ thống tự thực thi (nguồn: docs/05-BUSINESS-RULES.md). */
export const RULE_GROUPS: RuleGroup[] = [
  {
    id: "kiem-soat",
    title: "Kiểm soát gian lận",
    iconName: "shield",
    rules: [
      {
        rule: "Tách biệt nhiệm vụ",
        detail: "Không ai vừa lập vừa duyệt, vừa mua vừa nhận, vừa nhập hóa đơn vừa duyệt chi trên cùng một chứng từ.",
        where: "/procurement/approvals",
      },
      {
        rule: "Nhận hàng mù và đếm mù",
        detail: "Người nhận hoặc đếm không thấy số lượng đặt, đơn giá, tồn lý thuyết; việc ẩn được thực thi ở cơ sở dữ liệu.",
        where: "/m/receive",
      },
      {
        rule: "Sổ cái bất biến",
        detail: "Sổ kho, công nợ và nhật ký chỉ ghi thêm. Chứng từ đã ghi sổ không sửa, không xóa; sai thì đảo bút toán.",
      },
      {
        rule: "Ảnh bằng chứng",
        detail: "Chụp bằng camera trong app, giờ lấy từ máy chủ. Máy không có camera thì tích xác nhận và ghi lý do; mọi lần đều lưu vết.",
      },
    ],
  },
  {
    id: "thu-mua",
    title: "Giá và thu mua",
    iconName: "shopping-cart",
    rules: [
      {
        rule: "Giá đơn mua tự động",
        detail: "Lấy theo hợp đồng khung còn hiệu lực, rồi báo giá được chọn, rồi giá trần (hàng chợ). Không có nguồn giá thì là giá tay và thêm bước duyệt.",
        where: "/procurement/quotes",
      },
      {
        rule: "Vượt giá trần",
        detail: "Đơn giá lớn hơn giá trần phải có lý do và thêm một bước duyệt của Tổng quản lý bất kể giá trị.",
      },
      {
        rule: "Bậc duyệt đơn mua mặc định",
        detail: "Dưới 5 triệu tự duyệt nếu không vượt trần; 5–20 triệu thêm Cost Controller; 20–100 triệu thêm Tổng quản lý; trên 100 triệu thêm Chủ đầu tư.",
        where: "/admin/approval-rules",
      },
      {
        rule: "Cảnh báo giá tăng",
        detail: "Giá nhập tăng hơn 10% so với trung bình 7 ngày cùng mặt hàng tạo cảnh báo giá tăng đột biến.",
      },
      {
        rule: "Quyết toán tạm ứng 24 giờ",
        detail: "Quá hạn thì tạm ứng chuyển quá hạn và người đó bị chặn tạm ứng mới. Số quyết toán tính theo số lượng thực nhận.",
        where: "/finance/advances",
      },
    ],
  },
  {
    id: "nhan-hang",
    title: "Nhận hàng",
    iconName: "package-check",
    rules: [
      {
        rule: "Dung sai ±5%",
        detail: "Lệch trong dung sai nhận bình thường; ngoài dung sai lần cân 1 bắt buộc cân lại, lần 2 là lần chốt.",
      },
      {
        rule: "Nhận thừa",
        detail: "Chỉ nhập đến số đặt cộng dung sai; phần dư cần Thủ kho hoặc Tổng quản lý duyệt kèm lý do.",
      },
      {
        rule: "Chất lượng không đạt",
        detail: "Hàng không đạt không nhập kho và sinh phiếu trả nhà cung cấp; hàng chờ quyết định vào kho cách ly, xử lý trong 24 giờ.",
        where: "/receiving/returns",
      },
      {
        rule: "Đơn giá nhập kho",
        detail: "Lấy từ đơn mua, quy đổi về đơn vị kho; người nhận không nhập tay.",
      },
    ],
  },
  {
    id: "kho",
    title: "Kho và kiểm kê",
    iconName: "boxes",
    rules: [
      { rule: "Không cho tồn âm", detail: "Mọi lần xuất vượt tồn đều bị chặn." },
      {
        rule: "Giá vốn",
        detail: "Bình quân gia quyền tức thời hoặc FIFO theo cấu hình của pháp nhân. Xuất mục đích không tính vào giá vốn hàng bán.",
      },
      {
        rule: "Kho đóng băng khi kiểm kê",
        detail: "Mở đợt kiểm kê thì nhập, xuất kho đó bị chặn cho đến khi khóa đợt.",
        where: "/inventory/counts",
      },
      {
        rule: "Đếm lại đúng một lần",
        detail: "Vượt ngưỡng lệch thì đếm lại một lần, không lộ số sổ hay chiều lệch. Kiểm kê kho: ngưỡng mặc định 5%, chỉnh ở Cài đặt (có thể đặt riêng theo nhóm hàng). Kiểm kê ca nhà hàng có ngưỡng riêng, mặc định 3%.",
        where: "/admin/settings",
      },
      {
        rule: "Hủy hàng cần ảnh và duyệt",
        detail: "Hàng chỉ rời tồn sau khi phiếu hủy được duyệt; hủy giá trị lớn tạo cảnh báo.",
        where: "/inventory/waste",
      },
    ],
  },
  {
    id: "tai-chinh",
    title: "Hóa đơn và thanh toán",
    iconName: "wallet",
    rules: [
      {
        rule: "Khớp 3 chiều",
        detail: "Số lượng hóa đơn không vượt số đã nhận; đơn giá lệch quá 1% so với đơn mua thì hóa đơn bị tạm giữ.",
        where: "/finance/invoices",
      },
      { rule: "Chỉ hóa đơn đã duyệt mới ghi công nợ", detail: "Trả hàng nhà cung cấp ghi giảm công nợ khi ghi sổ phiếu trả." },
      {
        rule: "Đổi tài khoản ngân hàng nhà cung cấp",
        detail: "Trong 30 ngày sau khi đổi, mọi đề nghị thanh toán cho nhà cung cấp đó cần thêm bước duyệt của Chủ đầu tư.",
        where: "/finance/payment-requests",
      },
      { rule: "Dịch vụ phải nghiệm thu", detail: "Kỳ dịch vụ chưa nghiệm thu thì chưa được thanh toán." },
    ],
  },
  {
    id: "khoa-so",
    title: "Ngày nghiệp vụ và khóa sổ",
    iconName: "lock",
    rules: [
      { rule: "Ngày nghiệp vụ theo giờ Việt Nam", detail: "Giờ ghi nhận lấy từ máy chủ, không tin giờ thiết bị." },
      {
        rule: "Khóa ngày",
        detail: "Sau khóa không ghi được chứng từ có ngày nghiệp vụ từ ngày khóa trở về trước.",
        where: "/inventory/locks",
      },
      { rule: "Mở khóa", detail: "Cần lý do và gửi cảnh báo ngay cho Chủ đầu tư." },
      {
        rule: "Khóa kỳ",
        detail: "Chỉ khi kiểm kê tháng đã khóa, không còn tạm ứng quá hạn và không còn đơn nhận một phần quá 30 ngày chưa xử lý.",
      },
    ],
  },
  {
    id: "buong-phong",
    title: "Minibar và buồng phòng",
    iconName: "bed",
    rules: [
      { rule: "Bổ sung không phải bán", detail: "Cấp minibar cho phòng là chuyển kho; chỉ khi lễ tân bấm 'Đã thu' mới ghi nhận bán." },
      { rule: "Miễn thu cần duyệt", detail: "Người duyệt miễn phải khác người đề nghị và có lý do." },
      {
        rule: "Đối soát cuối ngày",
        detail: "Tổng ghi nhận phải bằng tổng đã thu cộng miễn cộng thu muộn; lệch thì có cảnh báo.",
        where: "/housekeeping/minibar",
      },
      { rule: "Nước miễn phí và nước bán là hai mã khác nhau", detail: "Tránh tính nhầm tiền khách." },
    ],
  },
  {
    id: "he-thong",
    title: "Phân quyền và cấu hình",
    iconName: "settings",
    rules: [
      {
        rule: "Phân quyền theo quyền, không theo tên vai trò",
        detail: "Vai trò là nhóm quyền do quản trị cấu hình; menu và nút chỉ hiện khi bạn có mã quyền tương ứng.",
        where: "/admin/roles",
      },
      {
        rule: "Số ngưỡng chỉnh được",
        detail: "Dung sai, hạn mức duyệt, ngưỡng đếm lại… nằm ở Cài đặt; nếu khác bài hướng dẫn, lấy giá trị trên màn hình.",
        where: "/admin/settings",
      },
      { rule: "Bật hoặc tắt module theo khách sạn", detail: "Module tắt thì menu ẩn và hệ thống chặn ghi dữ liệu.", where: "/admin/modules" },
    ],
  },
];
