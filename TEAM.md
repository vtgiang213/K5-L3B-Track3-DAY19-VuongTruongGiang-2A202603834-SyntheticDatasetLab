# Team

## Thông tin nhóm

- Tên nhóm: VuongTruongGiang
- Lớp: L3B
- Nơi nộp: repo `K5-L3B-Track3-DAY19-VuongTruongGiang-2A202603834-SyntheticDatasetLab`
- Task: Chuẩn hóa cụm ngày giờ tiếng Việt theo mốc gửi, phát triển từ TasqFlow, dự án Build Phase.

## Thành viên

| STT | Họ và tên | MSSV | Vai |
| --- | --- | --- | --- |
| 1 | Vương Trường Giang | 2A202603834 | Environment, verifier, sinh và lọc dataset, README |

## VuongTruongGiang-2A202603834

### Phần việc phụ trách

Mình làm cả hai phần. Phần đề và đáp án nằm trong [`cases.json`](cases.json), phần chấm nằm trong [`verify.mjs`](verify.mjs) và các ca tự kiểm tra nằm trong [`smoke.mjs`](smoke.mjs). Chạy GPT để sinh, chấm và lưu dataset bằng [`generate.mjs`](generate.mjs).

### Đóng góp cụ thể

Mình lấy 7 ca từ dự án Build Phase, thêm 3 ca qua cuối ngày, tháng hoặc năm, rồi soạn thêm 7 tin nhắn giao việc giả lập. Nhóm ca mới có viết tắt, giờ nói miệng và số lượng dễ bị nhầm thành giờ. Verifier kiểm tra JSON (kể cả khóa trùng) và đối chiếu `date` cùng `time` với đáp án. Một ca thử dùng lại ngày 25/11 dù mốc gửi đã đổi sang 30/11. Verifier trả `FAIL` vì sai ngày. Cả 15 ca tự kiểm tra cho kết quả như dự kiến. Trong đó có ca bọc JSON trong Markdown, khóa trùng trong JSON, trả giờ bằng số và nhầm 2h rưỡi chiều thành 02:30.

Lần chạy chính trên đủ 17 ca sinh 51 lượt, giữ 39 (76.5%) và loại 12. 12 lượt bị loại rơi vào 4 ca (mỗi ca 3 lượt): `VI13` (“25 giờ ngày mai”), `D19-04` (“trc 2h ruoi chieu mai”), `D19-06` (“toi nay 8r”) và `D19-07` (“trua mai 12h kem 15”). Lần chạy trước đó trên 10 ca ban đầu giữ 27/30 lượt.

### Bằng chứng

- `node .\smoke.mjs` chạy lại 15 ca tự viết.
- [Số liệu và cấu hình](dataset/run-M4WOeX/summary.json), [mẫu được giữ](dataset/run-M4WOeX/accepted.jsonl) và [mẫu bị loại](dataset/run-M4WOeX/rejected.jsonl).
- [README](README.md) ghi cách đếm lại kết quả, cách chạy model và các giới hạn của bộ ca.
