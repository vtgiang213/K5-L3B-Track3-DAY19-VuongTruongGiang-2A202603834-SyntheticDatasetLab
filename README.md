# Lab 19 · Chuẩn hóa ngày giờ tiếng Việt

Bài làm cá nhân của Vương Trường Giang, lớp L3B. Bài này lấy một phần từ TasqFlow, dự án Build Phase. Khi gặp cụm như “mai 9h”, model phải dựa vào lúc gửi tin nhắn để điền ngày và giờ cụ thể theo giờ Việt Nam (UTC+07:00).

## Vì sao TasqFlow cần chức năng này

Nhân viên chăm sóc khách hàng thường hẹn lịch demo hoặc hứa gửi báo giá ngay trong nhóm Telegram. Một lời hẹn kiểu “mai 9h em gửi báo giá” có thể nhanh chóng bị trôi khi nhóm tiếp tục trao đổi. Khi TasqFlow phát hiện một cam kết, hệ thống đưa tin nhắn gốc và thời hạn lên thẻ để nhân viên kiểm tra trước khi xác nhận. Bước chuẩn hóa biến “mai 9h” thành một ngày giờ cụ thể để cam kết có thể được hiển thị và theo dõi theo hạn.

Với tin nhắn đó, nếu gửi ngày 30/11 thì hạn là 09:00 ngày 01/12. Nếu hiểu sai mốc gửi hoặc quên chuyển tháng, thẻ sẽ hiện sai hạn và nhân viên có thể gửi báo giá muộn. Nếu tin nhắn chỉ nói “ngày mai”, bước chuẩn hóa giữ ngày đã biết và để giờ chưa xác định. Lab kiểm tra bước lấy và chuẩn hóa mốc thời gian từ cụm ngắn hoặc tin nhắn giao việc. Phần phát hiện cam kết, tạo thẻ và xác nhận của nhân viên thuộc luồng TasqFlow.

## Bài toán và verifier

Model nhận `text` và `sent_at`, rồi trả một object JSON có đúng hai trường `date` (`YYYY-MM-DD` hoặc `null`) và `time` (`HH:MM` hoặc `null`). Ví dụ, “mai 9h” tại `2026-11-24T10:00:00+07:00` có đáp án `{"date":"2026-11-25","time":"09:00"}`. Nếu chỉ nêu ngày, giờ là `null`. Nếu chưa thể chốt ngày giờ, hoặc ngày giờ ghi trong tin nhắn không hợp lệ, cả hai trường đều là `null`. Với hạn chót dạng “trước X” hoặc “trc X”, bài lab lấy chính mốc X làm đáp án. Ví dụ, “gui bao cao trc 2h ruoi chieu mai” gửi ngày 24/11 có hạn 14:30 ngày 25/11.

[`cases.json`](cases.json) có 17 ca kèm đáp án để chấm. 10 ca ban đầu gồm 7 ca từ dự án Build Phase và 3 ca qua cuối ngày, tháng hoặc năm. 7 ca mới mô phỏng tin nhắn giao việc có viết tắt, không dấu, giờ nói miệng, lịch hẹn mơ hồ và số lượng dễ nhầm với giờ. [`generate.mjs`](generate.mjs) gửi đầu vào cho model, lưu nguyên văn câu trả lời và ghi lại `instructions` vào `summary.json` cho các lần chạy mới. [`verify.mjs`](verify.mjs) kiểm tra JSON (kể cả khóa trùng) và đối chiếu cả hai trường với đáp án đã gán cho từng ca. Khi thêm ca mới, cần điền đáp án để verifier chấm được. [`smoke.mjs`](smoke.mjs) chạy 15 ca tự viết, gồm bọc JSON trong Markdown, khóa trùng trong JSON, trả giờ dạng số, sai cả ngày lẫn giờ, nhầm “2h rưỡi chiều” thành 02:30 và nhầm 30 dòng log thành 30 phút. Khi giá trị không khớp, verifier ghi tất cả trường sai trong `mismatched_fields`.

## Kết quả lần chạy chính

GPT-4.1 mini (`gpt-4.1-mini-2025-04-14`) chạy đủ 17 ca, mỗi ca 3 lượt, với temperature 0.7. **Sinh 51 lượt, giữ 39 (76.5%), loại 12, không có lỗi gọi API.**

- **10 ca ban đầu (27/30):** 9 ca đúng cả 3 lượt. Ca `VI13` (“25 giờ ngày mai”) trượt cả 3 lượt khi trả `{"date":"2026-11-25","time":null}` thay vì `{"date":null,"time":null}`.
- **7 ca giao việc mới (12/21):** 4 ca đúng cả 3 lượt (`D19-05`, `D19-08`, `D19-09`, `D19-10`). 3 ca trượt cả 3 lượt: `D19-04` (`gui bao cao trc 2h ruoi chieu mai`, trả `13:30` hoặc `12:00` thay vì `14:30`), `D19-06` (`toi nay 8r chot file nha`, trả `08:00` thay vì `20:30`) và `D19-07` (`trua mai 12h kem 15 an com xong hop`, trả `12:00` thay vì `11:45`).

- [Các mẫu được giữ](dataset/run-M4WOeX/accepted.jsonl)
- [Các mẫu bị loại và lý do](dataset/run-M4WOeX/rejected.jsonl)
- [Số liệu và cấu hình lần chạy](dataset/run-M4WOeX/summary.json)

Các lần chạy trước đó gồm [lần chạy 10 ca đầu](dataset/run-KXZg5p/summary.json) (30 lượt: giữ 27, loại 3) và [lần chạy thử một lượt](dataset/run-nH3Gid/summary.json) vẫn được lưu lại trong `dataset/`.

## Chạy lại

Trong PowerShell ở thư mục repo, dùng Node.js 22 trở lên để chạy kiểm tra và đếm lại kết quả đã lưu:

```powershell
node .\smoke.mjs
(Get-Content .\dataset\run-M4WOeX\accepted.jsonl | Measure-Object -Line).Lines
(Get-Content .\dataset\run-M4WOeX\rejected.jsonl | Measure-Object -Line).Lines
```

Để sinh thêm bằng GPT, đặt các biến sau. Với bộ đề hiện tại, mặc định script chạy 17 ca × 3 lượt và lưu vào một thư mục mới. Để thử một ca trước, đặt `$env:LAB_CASE = 'D19-04'` và `$env:LAB_TRIALS = '1'`.

```powershell
$env:LAB_ENDPOINT = 'https://api.openai.com/v1/chat/completions'
$env:LAB_MODEL = 'gpt-4.1-mini'
$env:LAB_API_KEY = Read-Host 'Nhập OpenAI API key' -MaskInput
node .\generate.mjs
```

## Giới hạn

Ở lần chạy đã lưu, GPT trả lời 3 lượt cho mỗi đầu vào. 39 lượt được giữ đến từ 13 đầu vào khác nhau. Hai ca “25 giờ ngày mai” và “31/02/2026” được giữ trong bộ đề để thử cách model xử lý ngày giờ không hợp lệ. Các tin nhắn mới là ví dụ giả lập, soạn theo cách nhắn công việc thường gặp.

Mỗi ca chỉ có một cụm thời gian và một mốc gửi. Bài chưa thử các tình huống đổi lịch, hủy lịch hoặc đối chiếu nhiều tin nhắn. Tỷ lệ 76.5% chỉ tính trên lần chạy này và có thể thay đổi khi chạy lại. Bài chưa đo chi phí API.

## Công cụ hỗ trợ

Codex hỗ trợ viết code và soạn tài liệu. Số liệu trong bài lấy từ lần chạy GPT đã lưu. [Rubric](RUBRIC.md) · [Hướng dẫn lab](guide/index.html)
