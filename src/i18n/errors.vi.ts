// Mã lỗi RPC (docs/09-API-RPC.md mục 10) → câu tiếng Việt hiển thị cho người dùng.
// Server trả mã dạng `ERR_...`; `ERR_FORBIDDEN:<ma.quyen>` kèm mã quyền thiếu.
// Không hard-code chuỗi lỗi trong component — dùng `getRpcErrorMessage` ở đây.

export const rpcErrorMessages: Record<string, string> = {
  ERR_FORBIDDEN: "Bạn chưa được cấp quyền thực hiện thao tác này.",
  ERR_CONFIG_INVALID: "Thông tin cấu hình không hợp lệ. Hãy kiểm tra lại.",
  ERR_CONFIG_SCOPE: "Phạm vi cấu hình không thuộc tổ chức đã chọn.",
  ERR_CONFIG_ITEM_GROUP:
    "Nhóm hàng không tồn tại hoặc không thuộc tổ chức đã chọn.",
  ERR_CONFIG_APPROVER:
    "Người duyệt không hoạt động hoặc chưa có quyền duyệt bắt buộc.",
  ERR_CONFIG_NOT_FOUND: "Không tìm thấy quy tắc cấu hình.",
  ERR_SELF_GRANT:
    "Không được tự cấp hoặc tự sửa quyền cho chính mình. Nhờ quản trị viên khác thực hiện.",
  ERR_LAST_ADMIN:
    "Phải còn ít nhất 2 người quản trị. Không thể gỡ người quản trị cuối cùng.",
  ERR_SYSTEM_ROLE: "Không được sửa hoặc xóa vai trò hệ thống.",
  ERR_IMMUTABLE_LEDGER:
    "Sổ cái không được sửa hoặc xóa. Hãy ghi bút toán đảo rồi ghi bút toán mới.",
  ERR_DOC_POSTED:
    "Chứng từ đã ghi sổ nên không sửa hoặc xóa được. Chỉ được đảo chứng từ.",
  ERR_INVALID_STATUS:
    "Chứng từ đang ở trạng thái không phù hợp với thao tác này.",
  ERR_NEGATIVE_STOCK: "Không đủ tồn kho để xuất.",
  ERR_PERIOD_CLOSED: "Kỳ kế toán đã khóa, không ghi thêm được.",
  ERR_EXPORT_NOT_LOCKED:
    "Khoảng ngày yêu cầu chứa dữ liệu chưa khóa sổ. Hãy khóa sổ kỳ kế toán hoặc ngày nghiệp vụ rồi xuất lại, hoặc thu hẹp khoảng ngày.",
  ERR_DAY_LOCKED: "Ngày nghiệp vụ đã khóa, không ghi thêm được.",
  ERR_FIFO_BACKDATED_FORBIDDEN:
    "Phương pháp FIFO không cho phép ghi nhận giao dịch lùi ngày.",
  ERR_FIFO_LAYER_CONSUMED:
    "Lớp hàng nhập này đã được xuất kho, không thể trả lại hoặc đảo chứng từ.",
  ERR_ALREADY_REVERSED:
    "Bút toán này đã được đảo trước đó, không thể đảo lần hai.",
  ERR_PERIOD_ALREADY_CLOSED: "Kỳ kế toán này đã được đóng trước đó.",
  ERR_WAREHOUSE_NOT_FOUND: "Không tìm thấy kho được yêu cầu.",
  ERR_LOCK_NOT_FOUND: "Không tìm thấy thông tin khóa ngày.",
  ERR_PERIOD_NOT_FOUND: "Không tìm thấy kỳ kế toán.",
  ERR_ITEM_HAS_STOCK_MOVES:
    "Vật tư đã có phát sinh giao dịch kho, không thể xóa (chỉ có thể chuyển sang ngừng hoạt động).",
  ERR_ITEM_UOM_CHANGE_FORBIDDEN:
    "Không thể đổi đơn vị tính lưu kho của vật tư đã có giao dịch kho.",
  ERR_COUNT_FREEZE:
    "Kho đang kiểm kê nên tạm dừng ghi nhận xuất nhập ở kho này.",
  ERR_COUNT_ALREADY_OPEN:
    "Kho này đã có đợt kiểm kê đang mở. Hãy hoàn thành hoặc hủy đợt đó trước.",
  ERR_COUNT_INCOMPLETE:
    "Đợt kiểm kê còn dòng chưa đếm đủ. Hãy đếm hết các dòng trước khi nộp.",
  ERR_COUNT_NOT_LOCKED:
    "Tháng này còn kho chưa khóa đợt kiểm kê tháng. Hãy hoàn thành kiểm kê trước khi đóng kỳ.",
  ERR_PO_UNRESOLVED:
    "Còn đơn mua nhận dở dang quá 30 ngày. Hãy xử lý xong trước khi đóng kỳ.",
  ERR_ADVANCE_OVERDUE:
    "Còn tạm ứng quá hạn chưa quyết toán. Hãy quyết toán xong trước khi đóng kỳ.",
  ERR_REASON_CODE_INVALID: "Mã lý do chênh lệch không hợp lệ.",
  ERR_OVER_CEILING_NO_REASON:
    "Giá vượt giá trần. Hãy nhập lý do vượt trần rồi gửi lại.",
  ERR_NOT_APPROVER: "Bạn không phải người duyệt được giao cho bước này.",
  ERR_PRICE_NOT_SET:
    "Đơn hàng còn dòng chưa có đơn giá. Hãy nhập giá cho các dòng giá tay trước khi gửi duyệt.",
  ERR_MODULE_DISABLED:
    "Module này đang tắt ở khách sạn này. Hãy nhờ quản trị bật lại trong Quản trị → Module.",
  ERR_ESTIMATE_REQUIRED:
    "Đơn mua chợ còn dòng chưa có giá. Hãy nhập tổng tiền ước tính trước khi gửi duyệt.",
  ERR_BANQUET_HALL_CONFLICT:
    "Sảnh này đã có tiệc khác trong khung giờ đã chọn. Hãy đổi sảnh hoặc đổi giờ.",
  ERR_CHANNEL_NOT_ALLOWED: "Mặt hàng này không được mua theo kênh đã chọn.",
  ERR_ITEM_NOT_FOUND: "Không tìm thấy mặt hàng.",
  ERR_PRICE_LINE_NOT_FOUND: "Không tìm thấy dòng hợp đồng khung.",
  ERR_SUPPLIER_NOT_FOUND: "Không tìm thấy nhà cung cấp.",
  ERR_QUOTE_NOT_FOUND: "Không tìm thấy báo giá.",
  ERR_QUOTE_LOCKED: "Báo giá đã được chọn hoặc đã rút nên không sửa được.",
  ERR_QUOTE_NOT_OWNER:
    "Báo giá này do người khác nhập nên bạn không sửa được giá.",
  ERR_QUOTE_MIN_SUPPLIERS:
    "Mặt hàng này chưa đủ 3 nhà cung cấp có báo giá. Muốn chọn vẫn phải ghi lý do (ít nhất 10 ký tự).",
  ERR_QUOTE_ALREADY_SELECTED:
    "Mặt hàng này hôm nay đã có một báo giá được chọn.",
  ERR_LINEN_NOT_FOUND: "Không tìm thấy phiếu gửi giặt.",
  ERR_LINEN_OVER:
    "Số đếm (đạt + hỏng) của một mặt hàng lớn hơn số đã gửi. Vui lòng đếm lại.",
  ERR_SOD_LINEN_RECEIVE:
    "Bạn là người đã gửi phiếu giặt này nên không được tự nhận lại (tách biệt nhiệm vụ).",
  ERR_MAINT_NOT_FOUND: "Không tìm thấy phiếu sửa chữa.",
  ERR_SOD_MAINT_CLOSE:
    "Bạn là người đã đánh dấu hoàn thành phiếu này nên không được tự đóng (tách biệt nhiệm vụ).",
  ERR_METER_NOT_FOUND: "Không tìm thấy đồng hồ hoặc chỉ số.",
  ERR_METER_READING_LOWER:
    "Chỉ số thấp hơn lần ghi trước. Nếu đồng hồ vừa thay hoặc quay vòng, hãy tích \"Đồng hồ thay mới / quay vòng\" và ghi lý do.",
  ERR_METER_DUPLICATE_SLOT: "Buổi này hôm nay đã có chỉ số cho đồng hồ.",
  ERR_COMP_NOT_FOUND: "Không tìm thấy món tặng.",
  ERR_SOD_COMP_APPROVE:
    "Bạn là người ghi món tặng này nên không được tự duyệt (tách biệt nhiệm vụ).",
  ERR_KEYCOUNT_NOT_FOUND: "Không tìm thấy phiếu kiểm kê.",
  ERR_KEYCOUNT_NO_ITEMS:
    "Kho này chưa có Key Items nào có tồn hoặc phát sinh gần đây để kiểm kê.",
  ERR_KEYCOUNT_INCOMPLETE: "Còn mặt hàng chưa nhập số đếm.",
  ERR_KEYCOUNT_REASON_REQUIRED: "Còn mặt hàng lệch chưa chọn lý do.",
  ERR_BUFFET_DISH_NOT_IN_SESSION: "Món này không nằm trong thực đơn của phiên buffet.",
  ERR_BUFFET_LEFTOVER_OVER: "Số phần còn thừa không được lớn hơn số phần đã nấu.",
  ERR_HK_ATTENDANT_INVALID: "Người này không có quyền dọn phòng nên không giao phòng được.",
  ERR_BUDGET_LOCKED: "Tháng đã qua bị khóa, không lập hay sao chép ngân sách vào được.",
  ERR_LINEN_COUNT_EXISTS: "Hôm nay đã có kết quả đếm tồn đồ vải. Nếu đếm nhầm, nhờ quản lý hủy lần đếm rồi đếm lại.",
  ERR_SPIRIT_NOT_FOUND: "Không tìm thấy phiên cân rượu.",
  ERR_SPIRIT_INCOMPLETE:
    "Còn mặt hàng rượu chưa được cân. Hãy lưu đủ mọi mặt hàng trước khi nộp.",
  ERR_ROOM_NOT_FOUND: "Không tìm thấy phòng hoặc bạn không được xem phòng này.",
  ERR_SOD_ROOM_INSPECT:
    "Bạn là người đã đặt phòng này là Sạch nên không được tự kiểm (tách biệt nhiệm vụ).",
  ERR_SOD_QUOTE_SELECT:
    "Bạn đã nhập báo giá này nên không được tự chọn (tách biệt nhiệm vụ).",
  ERR_PHOTO_REQUIRED: "Thiếu ảnh bắt buộc. Hãy chụp ảnh rồi gửi lại.",
  ERR_LOT_REQUIRED: "Mặt hàng theo lô bắt buộc phải có số lô và hạn sử dụng.",
  ERR_ATTACHMENT_IMMUTABLE:
    "Ảnh chứng từ không được sửa hoặc xóa. Hãy tải ảnh mới thay thế.",
  ERR_ATTACHMENT_INVALID_SHA: "Mã SHA-256 của ảnh không hợp lệ.",
  ERR_ATTACHMENT_PATH_MISMATCH:
    "Đường dẫn ảnh không thuộc khách sạn đang chọn.",
  ERR_PIN_INVALID: "Mã PIN không đúng. Vui lòng thử lại.",
  ERR_INVALID_PIN: "Mã PIN phải gồm 4–6 chữ số.",
  ERR_REASON_REQUIRED: "Vui lòng nhập lý do cho thao tác này.",
  ERR_ADVANCE_OVERDUE_BLOCK:
    "Bạn đang có tạm ứng quá hạn chưa quyết toán nên chưa được ứng thêm.",
  ERR_TEMP_ITEM_EXPIRED:
    "Mã tạm đã quá 72 giờ nên không dùng được nữa. Hãy chuẩn hóa mã trước khi dùng.",
  ERR_POS_IMPORT_REQUIRED:
    "Chưa tải file POS của ca này nên chưa đối soát được.",
  ERR_ALREADY_IMPORTED: "File POS này đã được nạp trước đó.",
  ERR_SERVICE_NOT_ACCEPTED:
    "Kỳ dịch vụ chưa được nghiệm thu nên chưa thanh toán được.",
  ERR_UOM_UNKNOWN:
    "Đơn vị chưa được khai báo quy đổi. Hãy bổ sung quy đổi trước khi dùng.",
  ERR_AGREEMENT_OVERLAP:
    "Đã có hợp đồng khung khác của cùng nhà cung cấp còn hiệu lực trong khoảng thời gian này cho cùng vật tư và đơn vị tính.",
  ERR_INVALID_VALUE:
    "Dữ liệu không hợp lệ. Hãy kiểm tra lại các trường đã nhập.",
  ERR_DUPLICATE_CODE: "Mã đã tồn tại. Hãy chọn mã khác.",
  ERR_TRANSIT_WAREHOUSE_MISSING:
    "Khách sạn chưa có kho trung chuyển nên chưa xuất/chuyển hàng được. Hãy liên hệ quản trị để bổ sung kho chuẩn.",
  ERR_INSUFFICIENT_STOCK:
    "Tồn kho minibar tổng không đủ để bổ sung. Hãy kiểm tra tồn kho tổng trước.",
  ERR_SUPPLIER_HAS_BANK_ACCOUNTS:
    "Nhà cung cấp đã có tài khoản ngân hàng nên không thể xóa. Hãy tạm ngưng hoặc cấm nhà cung cấp thay vì xóa.",
  // Mã bổ sung (rà soát 12/11/2026): mã RPC có trong migration nhưng chưa có câu tiếng Việt.
  ERR_UNAUTHENTICATED: "Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại.",
  ERR_WRITE_GUARD:
    "Dữ liệu này chỉ được ghi qua chức năng của hệ thống, không sửa trực tiếp được.",
  ERR_INVALID_INPUT: "Dữ liệu gửi lên không hợp lệ. Hãy kiểm tra lại.",
  ERR_INVALID_DOCUMENT_NUMBER_INPUT:
    "Không sinh được số chứng từ vì thông tin loại chứng từ hoặc ngày không hợp lệ.",
  ERR_INVALID_MOVE_INPUT: "Dòng nhập xuất kho không hợp lệ. Hãy kiểm tra lại.",
  ERR_INVALID_MOVE_TYPE: "Loại nhập xuất kho không hợp lệ.",
  ERR_ZERO_QUANTITY_MOVE: "Số lượng nhập xuất kho phải khác 0.",
  ERR_UNIT_COST_REQUIRED: "Thiếu đơn giá vốn cho dòng nhập kho.",
  ERR_RETURN_COST_REQUIRED: "Thiếu giá vốn gốc để ghi nhận trả hàng.",
  ERR_SOURCE_DOC_REQUIRED: "Thiếu chứng từ gốc cho bút toán này.",
  ERR_ORIGINAL_MOVE_NOT_FOUND: "Không tìm thấy bút toán gốc cần đảo.",
  ERR_REVERSAL_TARGET_REQUIRED: "Cần chỉ rõ bút toán gốc để đảo.",
  ERR_REVERSAL_QTY_MISMATCH:
    "Số lượng đảo không khớp với số lượng của bút toán gốc.",
  ERR_LOT_MISMATCH: "Số lô không khớp với bút toán gốc.",
  ERR_ITEM_ORG_MISMATCH: "Vật tư không thuộc tổ chức của chứng từ.",
  ERR_PROPERTY_ENTITY_MISMATCH:
    "Khách sạn và pháp nhân không khớp nhau. Hãy kiểm tra lại.",
  ERR_WAREHOUSE_PROPERTY_MISMATCH: "Kho không thuộc khách sạn đã chọn.",
  ERR_BANK_ACCOUNT_MISSING: "Nhà cung cấp chưa có tài khoản ngân hàng hợp lệ.",
  ERR_ROLE_NOT_FOUND: "Không tìm thấy vai trò.",
  ERR_ROLE_ASSIGNED:
    "Vai trò đang được gán cho người dùng nên không thể thực hiện thao tác này.",
  ERR_ROLE_PROPERTY_ORG_MISMATCH:
    "Khách sạn không thuộc cùng tổ chức với vai trò.",
  ERR_ROLE_SCOPE_ORG_MISMATCH:
    "Phạm vi của vai trò không thuộc tổ chức đã chọn.",
  ERR_ROLE_SCOPE_PROPERTY_MISMATCH:
    "Phạm vi của vai trò không khớp với khách sạn đã chọn.",
  ERR_BOOTSTRAP_ALREADY_INITIALIZED: "Hệ thống đã được khởi tạo trước đó.",
  ERR_BOOTSTRAP_INVALID_INPUT: "Thông tin khởi tạo hệ thống không hợp lệ.",
  ERR_BOOTSTRAP_PERMISSIONS_MISSING:
    "Thiếu danh mục quyền để khởi tạo hệ thống.",
  ERR_BOOTSTRAP_USERS_INVALID:
    "Danh sách người dùng khởi tạo không hợp lệ.",
  ERR_NOTIFICATION_SENDER_UNAVAILABLE:
    "Chưa cấu hình dịch vụ gửi thông báo. Hãy liên hệ quản trị viên.",
  ERR_NOTIFICATION_SEND_FAILED:
    "Gửi thông báo không thành công. Hệ thống sẽ thử lại.",
  ERR_NOTIFICATION_TIMEOUT:
    "Gửi thông báo quá thời gian chờ. Hệ thống sẽ thử lại.",
  ERR_COUNT_INDEPENDENT:
    "Đợt kiểm kê cần ít nhất một người đếm độc lập, không phải người nhập hoặc xuất kho tại kho này.",
  ERR_SOD_COUNT_INDEPENDENT:
    "Đợt kiểm kê cần ít nhất một người đếm độc lập, không phải người nhập hoặc xuất kho tại kho này.",
  ERR_BREAKDOWN_MASS_EXCEEDED:
    "Tổng khối lượng thành phẩm vượt khối lượng nguyên liệu thô. Kiểm tra lại số cân.",
  ERR_BREAKDOWN_UOM:
    "Thành phẩm phải cùng đơn vị tính với nguyên liệu thô (ví dụ cùng là Kg).",
  ERR_BREAKDOWN_YIELD_OVER_100: "Tổng tỷ lệ yield chuẩn không được vượt 100%.",
  ERR_INTERCO_NOT_FOUND: "Không tìm thấy phiếu chuyển hàng liên khách sạn.",
  ERR_INTERCO_SAME_ENTITY: "Hai kho cùng một pháp nhân: hãy dùng điều chuyển thường trong khách sạn.",
  ERR_INTERCO_OTHER_ORG: "Khách sạn nhận không thuộc cùng tổ chức nên không chuyển hàng được.",
  ERR_INTERCO_OVER_RECEIVED: "Số nhận một dòng vượt số đã gửi. Hãy đếm lại.",
  ERR_SOD_INTERCO_SEND: "Bạn không được duyệt phiếu chuyển hàng do chính mình lập. Nhờ người khác duyệt.",
  ERR_INTERCO_SETTLE_OVER: "Số tiền vượt số còn phải trả cho pháp nhân đối tác.",
  ERR_SOD_INTERCO_SETTLE: "Bạn không được xác nhận khoản thanh toán do chính mình ghi nhận. Nhờ người của pháp nhân nhận tiền xác nhận.",
  ERR_UNIFORM_NOT_FOUND: "Không tìm thấy phiếu cấp đồng phục.",
  ERR_UNIFORM_DEDUCTION_OVER: "Khoản trừ không được vượt giá trị đền bù của phiếu (số lượng nhân giá trị mỗi cái).",
  ERR_LAUNDRY_NOT_FOUND: "Không tìm thấy mẻ giặt nội bộ.",
  ERR_GARBAGE_NOT_FOUND: "Không tìm thấy dòng nhật ký rác thải.",
  ERR_USALI_ALLOCATION_OVER_100: "Tổng tỷ lệ phân bổ của một bộ phận không được vượt 100%.",
  ERR_USALI_DEPARTMENT_UNKNOWN:
    "Bộ phận USALI không tồn tại. Hãy gán bộ phận USALI cho trung tâm chi phí trong Danh mục trước.",
  ERR_USALI_ALLOCATION_CHAIN:
    "Chỉ phân bổ một cấp: bộ phận nhận chi phí không được đồng thời là bộ phận phân bổ đi nơi khác (và ngược lại).",
  ERR_SOD_YIELD:
    "Bạn không được duyệt biên bản pha lóc do chính mình lập. Nhờ người khác duyệt.",
  ERR_SOD_PRODUCTION:
    "Bạn không được duyệt phiếu sản xuất lô do chính mình lập. Nhờ người khác duyệt.",
  ERR_SOD_INVOICE_GR:
    "Người nhập hóa đơn không được là người nhận hàng của chính các dòng hóa đơn này. Nhờ người khác nhập hoặc khớp hóa đơn.",
  ERR_SOD_PAYMENT_APPROVER:
    "Bạn không được duyệt thanh toán này: bạn đã nhập hóa đơn trong đề nghị, hoặc đã yêu cầu đổi tài khoản ngân hàng của nhà cung cấp trong 30 ngày gần đây. Nhờ người khác duyệt.",
} as const;

export const rpcErrorFallback =
  "Đã xảy ra lỗi. Vui lòng thử lại; nếu lỗi tiếp diễn, hãy liên hệ quản trị viên.";

/**
 * Dịch mã lỗi RPC sang câu tiếng Việt.
 * - `ERR_FORBIDDEN:po.approve` → câu chung + mã quyền thiếu để UI báo rõ.
 * - Mã chưa có trong bảng → câu chung, không lộ mã kỹ thuật ra giao diện.
 */
export function getRpcErrorMessage(code: string | null | undefined): string {
  if (!code) {
    return rpcErrorFallback;
  }
  const [base, detail] = code.split(":");
  if (base === "ERR_FORBIDDEN") {
    return detail
      ? `Bạn chưa được cấp quyền ${detail} để thực hiện thao tác này.`
      : rpcErrorMessages.ERR_FORBIDDEN;
  }
  if (base === "ERR_EXPORT_NOT_LOCKED") {
    const dates = detail?.trim();
    return dates
      ? `Khoảng ngày yêu cầu chứa dữ liệu chưa khóa sổ (${dates}). Hãy khóa sổ kỳ kế toán hoặc ngày nghiệp vụ rồi xuất lại, hoặc thu hẹp khoảng ngày.`
      : rpcErrorMessages.ERR_EXPORT_NOT_LOCKED;
  }
  if (base.startsWith("ERR_SOD_") && !(base in rpcErrorMessages)) {
    return "Thao tác vi phạm quy tắc tách biệt nhiệm vụ: người thực hiện bước trước không được thực hiện bước này.";
  }
  return rpcErrorMessages[base] ?? rpcErrorFallback;
}
