/** Phân phòng buồng phòng + đối soát (Q328): kiểu dùng chung server/client. */

export type HkAttendant = { id: string; name: string | null; code: string | null };

export type HkBoardRoom = {
  room_id: string;
  room_no: string;
  floor: string | null;
  status: string;
  attendant_id: string | null;
  attendant_name: string | null;
};

export type HkBoard = {
  date: string;
  today: string;
  editable: boolean;
  attendants: HkAttendant[];
  rooms: HkBoardRoom[];
};

export type HkReconcileRow = {
  attendant_id: string;
  attendant_name: string | null;
  employee_code: string | null;
  assigned: number;
  cleaned: number;
  pending: number;
  inspected: number;
  rework: number;
  cleaned_other_rooms: number;
  avg_minutes: number | null;
};

export type HkReconcile = {
  date: string;
  rows: HkReconcileRow[];
  unassigned_cleaned: number;
  cleaned_by_other: number;
};

export type HkMyRoom = {
  room_id: string;
  room_no: string;
  floor: string | null;
  status: string;
  assigned_by_name: string | null;
};

export type HkResult<T> = { ok: true; data: T } | { ok: false; error: string };
