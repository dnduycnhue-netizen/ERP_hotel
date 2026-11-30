-- Q313 — Kiểm tra (CHỈ ĐỌC) trạng thái dọn dữ liệu UAT trước go-live.
-- Chạy: npx supabase db query --remote --yes -f docs/go-live/uat-cleanup-verify.sql
-- Mỗi câu trả về 1 bảng; không câu nào ghi dữ liệu. Kết quả mong đợi ghi ở cuối mỗi câu.

-- 1. Tài khoản còn hoạt động theo nhóm (mong đợi trước go-live: chỉ tài khoản thật; test/uat = 0).
select
  count(*) filter (where p.active and u.email like 'uat.%')  as uat_active,
  count(*) filter (where p.active and u.email like 'test%@erp.internal') as test_active,
  count(*) filter (where p.active and u.email not like 'uat.%' and u.email not like 'test%@erp.internal') as other_active
from public.profiles p join auth.users u on u.id = p.id;

-- 2. Tài khoản test/uat còn vai trò hiệu lực (valid_to rỗng hoặc >= hôm nay) ở bất kỳ khách sạn nào (mong đợi: 0).
select u.email, upr.property_id, r.code as role, upr.valid_to
from public.user_property_roles upr
join auth.users u on u.id = upr.user_id
join public.roles r on r.id = upr.role_id
where (u.email like 'uat.%' or u.email like 'test%@erp.internal')
  and (upr.valid_to is null or upr.valid_to >= (now() at time zone 'Asia/Ho_Chi_Minh')::date)
order by 1, 3;

-- 3. Vai trò toàn tổ chức (property_id rỗng) còn hiệu lực — mỗi dòng phải là người thật được chủ chọn.
select u.email, string_agg(r.code, ', ' order by r.code) as roles
from public.user_property_roles upr
join auth.users u on u.id = upr.user_id
join public.roles r on r.id = upr.role_id
where upr.property_id is null
  and (upr.valid_to is null or upr.valid_to >= (now() at time zone 'Asia/Ho_Chi_Minh')::date)
group by 1 order by 1;

-- 4. Khách sạn thật SONHOIAN: số chứng từ (mong đợi: stock_moves = 56 chẵn cặp đảo từ Q244, 1 đợt kiểm kê tồn đầu kỳ, còn lại 0
--    cho tới ngày cutover; sau cutover các số này tăng theo vận hành thật).
select 'stock_moves' as t, count(*) from public.stock_moves where property_id = '7e37858d-58ed-4924-bb8f-9d56be9c620b'
union all select 'purchase_orders', count(*) from public.purchase_orders where property_id = '7e37858d-58ed-4924-bb8f-9d56be9c620b'
union all select 'goods_receipts', count(*) from public.goods_receipts where property_id = '7e37858d-58ed-4924-bb8f-9d56be9c620b'
union all select 'stock_counts', count(*) from public.stock_counts where property_id = '7e37858d-58ed-4924-bb8f-9d56be9c620b'
union all select 'dish_sales', count(*) from public.dish_sales where property_id = '7e37858d-58ed-4924-bb8f-9d56be9c620b'
union all select 'supplier_invoices', count(*) from public.supplier_invoices where property_id = '7e37858d-58ed-4924-bb8f-9d56be9c620b'
union all select 'spirit_weigh_sessions', count(*) from public.spirit_weigh_sessions where property_id = '7e37858d-58ed-4924-bb8f-9d56be9c620b';

-- 5. Tồn kho ròng SONHOIAN còn dòng khác 0 (mong đợi: 0 dòng trước cutover).
select i.code, w.code as warehouse, sum(m.qty) as net_qty
from public.stock_moves m
join public.items i on i.id = m.item_id and i.org_id = m.org_id
join public.warehouses w on w.id = m.warehouse_id
where m.property_id = '7e37858d-58ed-4924-bb8f-9d56be9c620b'
group by 1, 2 having sum(m.qty) <> 0;

-- 6. Danh mục dùng chung (cấp tổ chức, thấy được ở cả 2 khách sạn): nhà cung cấp còn hoạt động mang dấu mẫu/giả lập
--    (mong đợi trước go-live: 0 hoặc đã được Duy chọn giữ).
select code, name, status from public.suppliers
where status = 'active' and (name ilike '%mẫu%' or name ilike '%giả lập%' or name ilike '%demo%' or code = 'NCC-T047')
order by code;

-- 7. Mặt hàng đã có vỏ/tỷ trọng (dữ liệu thử cân rượu — phải thay bằng số thật của từng loại chai).
select code, name, tare_g, density_g_ml from public.items
where tare_g is not null or density_g_ml is not null order by code;

-- 8. Ngoại lệ tách biệt nhiệm vụ còn hiệu lực (mong đợi: 0).
select e.rule_code, e.user_id, e.property_id, e.valid_to from public.sod_exceptions e
where e.valid_to >= (now() at time zone 'Asia/Ho_Chi_Minh')::date;
