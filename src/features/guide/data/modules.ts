import type { ModuleGuide } from "../types";

/** Hướng dẫn theo phân hệ (khớp các mục menu chính). */
export const MODULES: ModuleGuide[] = [
  {
    id: "procurement",
    perms: ["pr.create", "po.create", "po.view"],
    title: "Thu mua",
    route: "/procurement/pr",
    iconName: "shopping-cart",
    summary: "Yêu cầu mua, đơn mua, mua chợ, tạm ứng, hợp đồng dịch vụ, báo giá, điểm nhà cung cấp.",
    rolesInvolved: ["Thu mua", "Trưởng bộ phận", "Tổng quản lý"],
    features: [
      {
        name: "Yêu cầu mua",
        description: "Bộ phận nêu nhu cầu hàng, đi qua duyệt trước khi thành đơn mua.",
        howTo: ["Bấm 'Tạo yêu cầu mua'.", "Chọn loại, ngày cần, thêm dòng hàng.", "Bấm 'Gửi duyệt'."],
        tips: "Chỉ bản nháp mới sửa được.",
      },
      {
        name: "Đơn mua",
        description: "Đổi yêu cầu đã duyệt thành đơn; giá tự điền theo hợp đồng, báo giá hoặc giá trần.",
        howTo: ["Mở yêu cầu đã duyệt, bấm 'Tạo đơn mua từ yêu cầu'.", "Kiểm giá, bấm 'Gửi duyệt'.", "Sau khi duyệt đủ, bấm 'Gửi cho nhà cung cấp'."],
        tips: "Dòng vượt giá trần cần lý do.",
      },
      {
        name: "Mua chợ và tạm ứng",
        description: "Lệnh mua chợ gắn đề nghị tạm ứng, quyết toán trong 24 giờ.",
        howTo: ["Bấm 'Tạo lệnh mua chợ'.", "Người duyệt bấm 'Duyệt', kế toán bấm 'Chi tiền'.", "Quyết toán bằng nút 'Quyết toán'."],
      },
      {
        name: "Màn Chờ tôi duyệt",
        description: "Gom mọi chứng từ đang đợi bạn duyệt.",
        howTo: ["Mở 'Chờ tôi duyệt'.", "Chọn chứng từ, bấm 'Duyệt' hoặc 'Từ chối'."],
      },
    ],
    faq: [
      { q: "Vì sao tôi không sửa được đơn mua?", a: "Chỉ chứng từ nháp mới sửa được; sau khi gửi duyệt, muốn sửa phải được từ chối về nháp." },
      { q: "Vì sao tôi không thấy đơn mình tạo ở màn nhận hàng?", a: "Người tạo đơn bị chặn nhận hàng của đơn đó để tránh thông đồng." },
    ],
  },
  {
    id: "receiving",
    perms: ["receiving.view", "receiving.perform"],
    title: "Nhận hàng",
    route: "/receiving",
    iconName: "package-check",
    summary: "Nhận hàng mù trên điện thoại, danh sách phiếu nhận, trả hàng nhà cung cấp, duyệt ảnh.",
    rolesInvolved: ["Người nhận hàng", "Thủ kho", "Người hậu kiểm"],
    features: [
      {
        name: "Nhận hàng mù",
        description: "Cân, nhập bì, chụp ảnh; ghi sổ bằng PIN.",
        howTo: ["Trên điện thoại mở Nhận hàng, chọn kho nhận.", "Bấm 'Mở phiếu nhận'.", "Cân từng dòng, chụp ảnh, bấm 'Ghi sổ' và nhập PIN."],
        tips: "Đơn đã đặt trên màn hình máy tính xem ở danh sách phiếu nhận, không phải màn điện thoại.",
      },
      {
        name: "Trả hàng nhà cung cấp",
        description: "Lập phiếu trả khi hàng không đạt.",
        howTo: ["Mở Trả hàng.", "Bấm 'Lập phiếu trả hàng NCC'."],
      },
      {
        name: "Duyệt ảnh nhận hàng",
        description: "Hậu kiểm ảnh và kết quả chất lượng.",
        howTo: ["Mở màn duyệt ảnh, xem từng phiếu."],
      },
    ],
    faq: [
      { q: "App báo cần cân lại, tôi làm gì?", a: "Cân lại và nhập lại; lần hai là lần chốt. App không cho biết lệch bao nhiêu." },
      { q: "Máy tôi không có camera?", a: "Tích xác nhận không có camera và ghi lý do; hệ thống lưu vết để hậu kiểm." },
    ],
  },
  {
    id: "inventory",
    perms: ["requisition.create", "transfer.send", "stock.view_qty"],
    title: "Kho",
    route: "/inventory/requisitions",
    iconName: "boxes",
    summary: "Phiếu lĩnh, điều chuyển, xuất mục đích, hủy hàng, tồn kho, hạn dùng, kiểm kê, khóa ngày/kỳ.",
    rolesInvolved: ["Thủ kho", "Bếp", "Kế toán", "Tổng quản lý"],
    features: [
      {
        name: "Phiếu lĩnh",
        description: "Bộ phận xin hàng từ kho, có duyệt và xác nhận nhận.",
        howTo: ["Bấm 'Lập phiếu lĩnh'.", "Chọn kho xuất, bộ phận, mặt hàng.", "Bấm 'Gửi duyệt'."],
      },
      {
        name: "Điều chuyển",
        description: "Chuyển hàng giữa kho trong cùng khách sạn.",
        howTo: ["Bấm 'Lập phiếu điều chuyển'.", "Chọn kho đi, kho đến, mặt hàng.", "Kho đến xác nhận nhận."],
      },
      {
        name: "Hủy hàng",
        description: "Loại hàng hỏng, hết hạn có ảnh và duyệt.",
        howTo: ["Bấm 'Lập phiếu hủy hàng'.", "Chụp ảnh rồi 'Gửi duyệt'."],
        tips: "Hàng vẫn nằm trong tồn kho cho tới khi phiếu được duyệt.",
      },
      {
        name: "Kiểm kê",
        description: "Đợt kiểm kê tháng, đếm mù, điều chỉnh.",
        howTo: ["Bấm 'Mở đợt kiểm kê'.", "Người đếm đếm trên điện thoại và nộp bằng PIN.", "Khóa đợt rồi duyệt điều chỉnh."],
      },
      {
        name: "Khóa ngày và khóa kỳ",
        description: "Chốt số liệu, chặn ghi lùi ngày.",
        howTo: ["Mở Khóa ngày/kỳ.", "Chọn kho, ngày, bấm 'Khóa ngày'."],
      },
    ],
    faq: [
      { q: "Vì sao tôi không xuất được hàng?", a: "Kho có thể đang kiểm kê (đóng băng) hoặc ngày đã bị khóa; kho cũng không được âm." },
    ],
  },
  {
    id: "finance",
    perms: ["invoice.manage", "payment.request", "ap.view"],
    title: "Tài chính",
    route: "/finance",
    iconName: "wallet",
    summary: "Hóa đơn nhà cung cấp, đề nghị thanh toán, công nợ, tạm ứng, ngân sách, xuất dữ liệu kế toán.",
    rolesInvolved: ["Kế toán", "Kế toán trưởng", "Tổng quản lý"],
    features: [
      {
        name: "Hóa đơn nhà cung cấp",
        description: "Nhập, khớp 3 chiều, duyệt.",
        howTo: ["Bấm 'Nhập hóa đơn mới'.", "Bấm 'Khớp 3 chiều'.", "Người khác bấm 'Duyệt hóa đơn'."],
        tips: "Hóa đơn Tạm giữ không sửa trực tiếp: hủy và nhập lại.",
      },
      {
        name: "Đề nghị thanh toán",
        description: "Lập đề nghị theo hóa đơn đã duyệt, duyệt, rồi ghi nhận chi.",
        howTo: ["Bấm 'Tạo đề nghị mới'.", "Người duyệt bấm 'Duyệt'.", "Kế toán bấm 'Đã thanh toán' và nhập tham chiếu ngân hàng."],
      },
      {
        name: "Công nợ",
        description: "Số còn phải trả theo nhà cung cấp.",
        howTo: ["Mở Công nợ để xem số còn phải trả."],
      },
      {
        name: "Xuất dữ liệu kế toán",
        description: "Xuất Excel cho kỳ đã khóa.",
        howTo: ["Mở Xuất dữ liệu, chọn kỳ và xuất file."],
      },
    ],
    faq: [
      { q: "Vì sao hóa đơn bị Tạm giữ?", a: "Số lượng hóa đơn vượt số đã nhận hoặc đơn giá lệch quá 1% so với đơn mua." },
    ],
  },
  {
    id: "restaurant",
    perms: ["restaurant.view", "restaurant.dish.manage"],
    title: "Nhà hàng",
    route: "/restaurant/kitchen",
    iconName: "utensils",
    summary: "Món và công thức, bếp hôm nay, bán hàng, buffet, tiệc, kiểm kê Key Items, cân rượu, giá vốn.",
    rolesInvolved: ["Bếp", "Trưởng bộ phận", "Cost Controller"],
    features: [
      {
        name: "Món và công thức",
        description: "Định mức nguyên liệu và giá vốn món.",
        howTo: ["Mở Món và công thức, chọn món để xem định mức và giá vốn."],
        tips: "Món báo chưa tính được giá vốn thường do thiếu giá trần của một nguyên liệu.",
      },
      {
        name: "Bếp — thực đơn hôm nay",
        description: "Nhu cầu hàng gộp từ buffet và tiệc trong ngày.",
        howTo: ["Mở mục Bếp, bấm 'Tạo phiếu lĩnh' để lĩnh hàng."],
      },
      {
        name: "Kiểm kê Key Items cuối ca",
        description: "Đếm mù mặt hàng trọng điểm và vài mã ngẫu nhiên.",
        howTo: ["Mở Kiểm kê Key Items trên điện thoại.", "Đếm, nộp; lệch quá ngưỡng thì đếm lại một lần."],
      },
    ],
    faq: [{ q: "Vì sao cần nạp file POS trước khi kiểm kê ca?", a: "Hệ thống cần số bán của ca để tính tiêu hao lý thuyết." }],
  },
  {
    id: "housekeeping",
    perms: ["minibar.check", "hk.trolley.operate", "minibar.request_check"],
    title: "Buồng phòng và Lễ tân",
    route: "/housekeeping/minibar",
    iconName: "bed",
    summary: "Minibar, ca xe đẩy, trạng thái phòng, đồ vải, phân công, số liệu PMS.",
    rolesInvolved: ["Nhân viên buồng", "Giám sát buồng", "Lễ tân"],
    features: [
      {
        name: "Minibar lễ tân",
        description: "Yêu cầu kiểm, thu tiền, miễn, thu muộn.",
        howTo: ["Bấm 'Yêu cầu kiểm' cho phòng.", "Sau khi buồng kiểm, bấm 'Đã thu' và nhập số folio."],
      },
      {
        name: "Ca xe đẩy",
        description: "Lĩnh bù, đếm mù, tiêu hao theo ca.",
        howTo: ["Bấm 'Mở ca', chọn xe, ngày, ca.", "Cuối ca đếm lại và đóng ca."],
      },
      {
        name: "Số liệu PMS hằng ngày",
        description: "Nhập số liệu phòng bán để tính chi phí trên mỗi phòng.",
        howTo: ["Mở Số liệu PMS, nhập số liệu ngày rồi lưu."],
      },
    ],
    faq: [{ q: "Bấm Đã thu báo không đủ tồn?", a: "Kho minibar của phòng chưa được cấp bù; cấp bù minibar cho phòng trước." }],
  },
  {
    id: "engineering",
    perms: ["meter.read", "maintenance.report"],
    title: "Kỹ thuật",
    route: "/engineering/meters",
    iconName: "wrench",
    summary: "Công tơ điện nước và phiếu bảo trì.",
    rolesInvolved: ["Kỹ thuật"],
    features: [
      {
        name: "Công tơ",
        description: "Ghi chỉ số theo kỳ để tính chi phí điện nước.",
        howTo: ["Mở Công tơ hoặc dùng bản điện thoại, nhập chỉ số hiện tại."],
      },
      {
        name: "Bảo trì",
        description: "Nhận và xử lý phiếu sự cố.",
        howTo: ["Mở Bảo trì, chọn phiếu và cập nhật tiến độ."],
      },
    ],
    faq: [{ q: "Ghi nhầm chỉ số công tơ?", a: "Không sửa bản ghi cũ; ghi bản mới đúng và báo người quản lý." }],
  },
  {
    id: "interco",
    perms: ["interco.view", "interco.send", "interco.receive"],
    title: "Chuyển hàng giữa khách sạn",
    route: "/interco",
    iconName: "arrow-right-left",
    summary: "Phiếu chuyển hàng liên pháp nhân, nhận mù trên điện thoại, công nợ nội bộ và thanh toán.",
    rolesInvolved: ["Thủ kho", "Tổng quản lý", "Kế toán"],
    features: [
      {
        name: "Phiếu chuyển hàng",
        description: "Khách sạn gửi lập phiếu, duyệt và gửi hàng.",
        howTo: ["Bấm 'Lập phiếu chuyển hàng'.", "Bấm 'Gửi duyệt', sau duyệt bấm 'Gửi hàng'."],
      },
      {
        name: "Nhận hàng liên khách sạn",
        description: "Khách sạn nhận nhận mù trên điện thoại.",
        howTo: ["Mở phiếu đang đi đường trên điện thoại, nhập số thực nhận và xác nhận."],
      },
    ],
    faq: [{ q: "Vì sao có công nợ nội bộ?", a: "Mỗi khách sạn là một pháp nhân riêng nên hàng chuyển đi ghi phải thu, phải trả hai chiều." }],
  },
  {
    id: "reports",
    perms: [],
    title: "Báo cáo và Cảnh báo",
    route: "/reports",
    iconName: "chart",
    summary: "Báo cáo vận hành, bản tin sáng, cảnh báo theo mức, xuất Excel.",
    rolesInvolved: ["Chủ đầu tư", "Tổng quản lý", "Cost Controller", "Kế toán"],
    features: [
      {
        name: "Báo cáo",
        description: "Danh sách báo cáo bạn được xem theo quyền.",
        howTo: ["Mở Báo cáo, chọn báo cáo, chọn kỳ và xem."],
      },
      {
        name: "Cảnh báo",
        description: "Cảnh báo chỉ hiện cho người có quyền nhận loại cảnh báo đó.",
        howTo: ["Mở Cảnh báo, xử lý theo mức độ."],
      },
    ],
    faq: [{ q: "Vì sao tôi không thấy báo cáo nào đó?", a: "Mỗi báo cáo có mã quyền riêng; nhờ quản trị cấp nếu cần." }],
  },
  {
    id: "master",
    perms: [],
    title: "Danh mục",
    route: "/master",
    iconName: "clipboard",
    summary: "Vật tư, nhóm hàng, nhà cung cấp, giá, kho, bộ phận, phòng, khoản mục, nhập từ Excel.",
    rolesInvolved: ["Thu mua", "Kế toán", "Quản trị"],
    features: [
      {
        name: "Nhập danh mục từ Excel",
        description: "Tải file, làm sạch tự động, xem trước lỗi rồi xác nhận ghi.",
        howTo: ["Mở Nhập từ Excel, chọn loại danh mục và tải file lên.", "Xem trước lỗi, sửa rồi xác nhận."],
      },
      {
        name: "Nhà cung cấp",
        description: "Tạo nhà cung cấp, đề xuất đổi tài khoản ngân hàng.",
        howTo: ["Mở Nhà cung cấp, chọn nhà cung cấp để xem hoặc đề xuất thay đổi."],
        tips: "Đổi tài khoản ngân hàng làm các đề nghị thanh toán trong 30 ngày cần thêm duyệt của Chủ đầu tư.",
      },
    ],
    faq: [{ q: "Mã tạm là gì?", a: "Mã dùng ngay khi nhận hàng hay mua chợ; quá 24 giờ chưa chuẩn hóa thì có cảnh báo, quá 72 giờ bị chặn dùng." }],
  },
  {
    id: "admin",
    perms: [],
    title: "Quản trị hệ thống",
    route: "/admin/users",
    iconName: "settings",
    summary: "Người dùng, vai trò và quyền, quy tắc duyệt, cài đặt, module, nhật ký, sức khỏe hệ thống.",
    rolesInvolved: ["Quản trị hệ thống"],
    features: [
      {
        name: "Vai trò và quyền",
        description: "Vai trò là nhóm quyền do quản trị cấu hình.",
        howTo: ["Mở Vai trò và quyền, chọn vai trò, tích mã quyền."],
      },
      {
        name: "Quy tắc duyệt",
        description: "Bậc duyệt theo loại chứng từ và hạn mức.",
        howTo: ["Mở Quy tắc duyệt, chỉnh bậc rồi lưu; thay đổi được ghi nhật ký."],
      },
      {
        name: "Cài đặt",
        description: "Ngưỡng và tham số như dung sai, ngưỡng đếm lại.",
        howTo: ["Mở Cài đặt, chọn khóa, nhập giá trị cho chuỗi hoặc riêng khách sạn."],
        tips: "Giá trị riêng của khách sạn ghi đè giá trị toàn chuỗi.",
      },
    ],
    faq: [{ q: "Làm sao tắt module Nhà hàng cho một khách sạn?", a: "Vào Module và tắt cho khách sạn đó; menu ẩn và hệ thống chặn ghi dữ liệu." }],
  },
];
