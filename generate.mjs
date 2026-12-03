import { appendFile, mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { verify } from "./verify.mjs";

const instructions = [
  "Đọc cụm thời gian trong trường text hoặc tìm mốc hẹn, hạn chót trong tin nhắn giao việc ngắn. Dựa vào sent_at và dùng giờ Việt Nam (UTC+07:00).",
  "Bỏ qua các con số chỉ số lượng hoặc nội dung công việc. Với hạn chót như trước X hoặc trc X, trả đúng mốc X.",
  "Chỉ trả một object JSON có đúng hai trường date (YYYY-MM-DD hoặc null) và time (HH:MM, 24 giờ, hoặc null).",
  "Nếu xác định được ngày nhưng cụm không nêu giờ, đặt time là null.",
  "Nếu không xác định được ngày hoặc giờ nào, hoặc ngày giờ ghi trong tin nhắn không hợp lệ, đặt cả date và time là null.",
].join(" ");

async function callModel(config, input) {
  const headers = { "Content-Type": "application/json" };
  if (config.apiKey) {
    headers.Authorization = `Bearer ${config.apiKey}`;
  }

  const response = await fetch(config.endpoint, {
    method: "POST",
    headers,
    redirect: "error",
    signal: AbortSignal.timeout(120_000),
    body: JSON.stringify({
      model: config.model,
      temperature: config.temperature,
      messages: [
        { role: "system", content: instructions },
        { role: "user", content: JSON.stringify(input) },
      ],
    }),
  });
  if (!response.ok) {
    throw new Error(`API trả HTTP ${response.status}`);
  }

  const payload = await response.json();
  const raw = payload.choices?.[0]?.message?.content;
  if (typeof raw !== "string") {
    throw new Error("API không trả nội dung văn bản trong choices[0].message.content");
  }

  return { raw, model: payload.model ?? config.model };
}

function readConfig() {
  const model = process.env.LAB_MODEL?.trim();
  const trials = Number(process.env.LAB_TRIALS ?? "3");
  const temperature = Number(process.env.LAB_TEMPERATURE ?? "0.7");
  if (!model) {
    throw new Error("Đặt LAB_MODEL thành tên model đang có trên máy chủ.");
  }
  if (!Number.isSafeInteger(trials) || trials < 1) {
    throw new Error("LAB_TRIALS phải là số nguyên dương.");
  }
  if (!Number.isFinite(temperature) || temperature < 0 || temperature > 2) {
    throw new Error("LAB_TEMPERATURE phải nằm trong khoảng 0 đến 2.");
  }

  const endpoint = new URL(
    process.env.LAB_ENDPOINT ?? "http://127.0.0.1:11434/v1/chat/completions",
  );
  if (endpoint.protocol !== "https:" && endpoint.protocol !== "http:") {
    throw new Error("LAB_ENDPOINT phải dùng HTTP hoặc HTTPS.");
  }
  if (endpoint.username || endpoint.password) {
    throw new Error("Đặt thông tin xác thực trong LAB_API_KEY.");
  }
  return { endpoint, model, trials, temperature, apiKey: process.env.LAB_API_KEY };
}

async function main() {
  const config = readConfig();
  const cases = JSON.parse(await readFile(new URL("./cases.json", import.meta.url), "utf8"));
  const selected = process.env.LAB_CASE
    ? cases.filter((testCase) => testCase.id === process.env.LAB_CASE)
    : cases;
  if (selected.length === 0) {
    throw new Error("Không tìm thấy ca cần chạy. Kiểm tra LAB_CASE trong cases.json.");
  }

  const datasetDir = fileURLToPath(new URL("./dataset/", import.meta.url));
  await mkdir(datasetDir, { recursive: true });
  const runDir = await mkdtemp(join(datasetDir, "run-"));
  const acceptedPath = join(runDir, "accepted.jsonl");
  const rejectedPath = join(runDir, "rejected.jsonl");
  await Promise.all([writeFile(acceptedPath, ""), writeFile(rejectedPath, "")]);

  const summary = {
    model: config.model,
    temperature: config.temperature,
    trials_per_case: config.trials,
    instructions,
    case_ids: selected.map((testCase) => testCase.id),
    planned: selected.length * config.trials,
    generated: 0,
    accepted: 0,
    rejected: 0,
    request_error: null,
  };

  try {
    for (const testCase of selected) {
      for (let trial = 1; trial <= config.trials; trial += 1) {
        console.log(`Đang chạy ${testCase.id}, lượt ${trial}/${config.trials}`);
        const { raw, model } = await callModel(config, testCase.input).catch((error) => {
          summary.request_error = { case_id: testCase.id, trial, message: error.message };
          throw error;
        });
        const verdict = verify(raw, testCase.expected);
        const record = {
          case_id: testCase.id,
          trial,
          model,
          input: testCase.input,
          expected: testCase.expected,
          raw_output: raw,
          ...verdict,
        };
        const accepted = verdict.status === "PASS";
        await appendFile(accepted ? acceptedPath : rejectedPath, `${JSON.stringify(record)}\n`);
        summary.generated += 1;
        if (accepted) {
          summary.accepted += 1;
        } else {
          summary.rejected += 1;
        }
      }
    }
  } finally {
    await writeFile(join(runDir, "summary.json"), `${JSON.stringify(summary, null, 2)}\n`);
    console.log(`Đã lưu ${summary.generated}/${summary.planned} lượt. Giữ ${summary.accepted}, loại ${summary.rejected}.`);
    console.log(`Kết quả: ${runDir}`);
  }
}

main().catch((error) => {
  console.error(`Lỗi: ${error.message}`);
  process.exitCode = 1;
});
