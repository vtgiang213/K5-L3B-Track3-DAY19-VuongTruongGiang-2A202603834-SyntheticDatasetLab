import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { verify } from "./verify.mjs";

const cases = JSON.parse(readFileSync(new URL("./cases.json", import.meta.url), "utf8"));
const casesById = new Map(cases.map((testCase) => [testCase.id, testCase]));
assert.equal(casesById.size, cases.length, "Mỗi ca phải có mã riêng");

const checks = [
  ["Đúng ngày và giờ", "VI02", '{"date":"2026-11-25","time":"09:00"}', "PASS", "Khớp đáp án"],
  ["Sai giờ", "VI02", '{"date":"2026-11-25","time":"21:00"}', "FAIL", "Sai trường time", ["time"]],
  ["Thiếu trường", "VI02", '{"date":"2026-11-25"}', "FAIL", "Cần đúng hai trường date và time"],
  ["Tự đoán giờ khi đề không nêu", "VI08", '{"date":"2026-11-25","time":"09:00"}', "FAIL", "Sai trường time", ["time"]],
  ["Dùng đáp án cũ sau khi đổi mốc gửi", "D19-01", '{"date":"2026-11-25","time":"09:00"}', "FAIL", "Sai trường date", ["date"]],
  ["Giữ đúng null", "VI12", '{"date":null,"time":null}', "PASS", "Khớp đáp án"],
  ["Chèn giải thích trước JSON", "VI02", 'Kết quả: {"date":"2026-11-25","time":"09:00"}', "FAIL", "Output không phải JSON hợp lệ"],
  ["Bọc JSON trong Markdown", "VI02", '```json\n{"date":"2026-11-25","time":"09:00"}\n```', "FAIL", "Output không phải JSON hợp lệ"],
  ["Giờ là số", "VI02", '{"date":"2026-11-25","time":900}', "FAIL", "Sai trường time", ["time"]],
  ["Sai cả ngày và giờ", "VI13", '{"date":"2026-11-25","time":"25:00"}', "FAIL", "Sai trường date", ["date", "time"]],
  ["Nhầm 2h rưỡi chiều thành 02:30", "D19-04", '{"date":"2026-11-25","time":"02:30"}', "FAIL", "Sai trường time", ["time"]],
  ["Hạn trước 2h rưỡi chiều", "D19-04", '{"date":"2026-11-25","time":"14:30"}', "PASS", "Khớp đáp án"],
  ["Nhầm 30 dòng log thành 30 phút nữa", "D19-09", '{"date":"2026-11-24","time":"10:30"}', "FAIL", "Sai trường time", ["time"]],
  ["Khóa trùng trong JSON", "VI02", '{"date":"2026-11-24","date":"2026-11-25","time":"09:00"}', "FAIL", "Object JSON có khóa trùng"],
  ["Có trường thừa", "VI02", '{"date":"2026-11-25","time":"09:00","extra":true}', "FAIL", "Cần đúng hai trường date và time"],
];

for (const [label, caseId, raw, status, reason, fields = []] of checks) {
  const result = verify(raw, casesById.get(caseId).expected);
  assert.equal(result.status, status, label);
  assert.equal(result.reason, reason, label);
  assert.deepEqual(result.mismatched_fields ?? [], fields, label);
  console.log(`${label}: ${result.status} (${result.reason})`);
}

console.log(`Verifier vượt qua ${checks.length}/${checks.length} ca tự viết.`);
