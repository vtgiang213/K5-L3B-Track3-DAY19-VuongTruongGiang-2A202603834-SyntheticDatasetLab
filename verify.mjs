function hasDuplicateTopLevelKeys(raw) {
  const seen = new Set();
  let depth = 0;

  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    if (ch === "{" || ch === "[") {
      depth += 1;
      continue;
    }
    if (ch === "}" || ch === "]") {
      depth -= 1;
      continue;
    }
    if (ch !== '"') {
      continue;
    }

    const start = i;
    i += 1;
    while (i < raw.length) {
      if (raw[i] === "\\") {
        i += 2;
        continue;
      }
      if (raw[i] === '"') {
        break;
      }
      i += 1;
    }

    if (depth !== 1) {
      continue;
    }

    let next = i + 1;
    while (next < raw.length && /\s/.test(raw[next])) {
      next += 1;
    }
    if (raw[next] === ":") {
      const key = JSON.parse(raw.slice(start, i + 1));
      if (seen.has(key)) {
        return true;
      }
      seen.add(key);
    }
  }

  return false;
}

export function verify(raw, expected) {
  if (typeof raw !== "string") {
    return { status: "FAIL", reason: "Output phải là chuỗi" };
  }

  let actual;
  try {
    actual = JSON.parse(raw);
  } catch {
    return { status: "FAIL", reason: "Output không phải JSON hợp lệ" };
  }

  if (actual === null || typeof actual !== "object" || Array.isArray(actual)) {
    return { status: "FAIL", reason: "Output phải là một object JSON" };
  }

  if (hasDuplicateTopLevelKeys(raw)) {
    return { status: "FAIL", reason: "Object JSON có khóa trùng" };
  }

  if (Object.keys(actual).sort().join(",") !== "date,time") {
    return { status: "FAIL", reason: "Cần đúng hai trường date và time" };
  }

  const mismatchedFields = ["date", "time"].filter((field) => actual[field] !== expected[field]);
  if (mismatchedFields.length > 0) {
    return {
      status: "FAIL",
      reason: `Sai trường ${mismatchedFields[0]}`,
      mismatched_fields: mismatchedFields,
    };
  }

  return { status: "PASS", reason: "Khớp đáp án" };
}
