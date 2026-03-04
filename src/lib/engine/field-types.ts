import { FieldType } from "@/lib/types";

export interface FieldTypeConfig {
  inputType: string;
  validate: (value: unknown, opts: FieldValidationOpts) => string | null;
  format: (value: unknown, opts?: Record<string, unknown>) => string;
}

interface FieldValidationOpts {
  required?: boolean;
  min?: number;
  max?: number;
  max_length?: number;
  precision?: number;
  options?: { value: string; label: string }[];
}

function isEmpty(v: unknown): boolean {
  return v === undefined || v === null || v === "";
}

function validateRequired(
  value: unknown,
  required?: boolean
): string | null {
  if (required && isEmpty(value)) return "必須項目です";
  return null;
}

function validateNumberRange(
  value: number,
  min?: number,
  max?: number
): string | null {
  if (min !== undefined && value < min) return `${min}以上を入力してください`;
  if (max !== undefined && value > max) return `${max}以下を入力してください`;
  return null;
}

function formatNumber(v: unknown): string {
  if (isEmpty(v)) return "";
  const n = Number(v);
  if (isNaN(n)) return String(v);
  return n.toLocaleString("ja-JP");
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[\d\-+() ]+$/;
const URL_RE = /^https?:\/\/.+/;

export const fieldTypeRegistry: Record<FieldType, FieldTypeConfig> = {
  text: {
    inputType: "text",
    validate(value, opts) {
      const req = validateRequired(value, opts.required);
      if (req) return req;
      if (isEmpty(value)) return null;
      const s = String(value);
      if (opts.max_length && s.length > opts.max_length)
        return `${opts.max_length}文字以内で入力してください`;
      return null;
    },
    format: (v) => (isEmpty(v) ? "" : String(v)),
  },

  textarea: {
    inputType: "textarea",
    validate(value, opts) {
      const req = validateRequired(value, opts.required);
      if (req) return req;
      if (isEmpty(value)) return null;
      const s = String(value);
      if (opts.max_length && s.length > opts.max_length)
        return `${opts.max_length}文字以内で入力してください`;
      return null;
    },
    format(v) {
      if (isEmpty(v)) return "";
      const s = String(v);
      return s.length > 100 ? s.slice(0, 100) + "..." : s;
    },
  },

  integer: {
    inputType: "number",
    validate(value, opts) {
      const req = validateRequired(value, opts.required);
      if (req) return req;
      if (isEmpty(value)) return null;
      const n = Number(value);
      if (isNaN(n) || !Number.isInteger(n)) return "整数を入力してください";
      return validateNumberRange(n, opts.min, opts.max);
    },
    format: formatNumber,
  },

  decimal: {
    inputType: "number",
    validate(value, opts) {
      const req = validateRequired(value, opts.required);
      if (req) return req;
      if (isEmpty(value)) return null;
      const n = Number(value);
      if (isNaN(n)) return "数値を入力してください";
      return validateNumberRange(n, opts.min, opts.max);
    },
    format(v, opts) {
      if (isEmpty(v)) return "";
      const n = Number(v);
      if (isNaN(n)) return String(v);
      const precision = (opts?.precision as number) ?? 2;
      return n.toLocaleString("ja-JP", {
        minimumFractionDigits: precision,
        maximumFractionDigits: precision,
      });
    },
  },

  currency: {
    inputType: "number",
    validate(value, opts) {
      const req = validateRequired(value, opts.required);
      if (req) return req;
      if (isEmpty(value)) return null;
      const n = Number(value);
      if (isNaN(n)) return "数値を入力してください";
      return validateNumberRange(n, opts.min, opts.max);
    },
    format(v) {
      if (isEmpty(v)) return "";
      const n = Number(v);
      if (isNaN(n)) return String(v);
      return `¥${n.toLocaleString("ja-JP")}`;
    },
  },

  percent: {
    inputType: "number",
    validate(value, opts) {
      const req = validateRequired(value, opts.required);
      if (req) return req;
      if (isEmpty(value)) return null;
      const n = Number(value);
      if (isNaN(n)) return "数値を入力してください";
      const min = opts.min ?? 0;
      const max = opts.max ?? 100;
      return validateNumberRange(n, min, max);
    },
    format(v) {
      if (isEmpty(v)) return "";
      return `${v}%`;
    },
  },

  date: {
    inputType: "date",
    validate(value, opts) {
      const req = validateRequired(value, opts.required);
      if (req) return req;
      if (isEmpty(value)) return null;
      if (isNaN(Date.parse(String(value)))) return "有効な日付を入力してください";
      return null;
    },
    format(v) {
      if (isEmpty(v)) return "";
      return String(v).slice(0, 10);
    },
  },

  datetime: {
    inputType: "datetime-local",
    validate(value, opts) {
      const req = validateRequired(value, opts.required);
      if (req) return req;
      if (isEmpty(value)) return null;
      if (isNaN(Date.parse(String(value)))) return "有効な日時を入力してください";
      return null;
    },
    format(v) {
      if (isEmpty(v)) return "";
      const s = String(v);
      return s.replace("T", " ").slice(0, 16);
    },
  },

  time: {
    inputType: "time",
    validate(value, opts) {
      const req = validateRequired(value, opts.required);
      if (req) return req;
      if (isEmpty(value)) return null;
      if (!/^\d{2}:\d{2}(:\d{2})?$/.test(String(value)))
        return "有効な時刻を入力してください";
      return null;
    },
    format(v) {
      if (isEmpty(v)) return "";
      return String(v).slice(0, 5);
    },
  },

  select: {
    inputType: "select",
    validate(value, opts) {
      const req = validateRequired(value, opts.required);
      if (req) return req;
      if (isEmpty(value)) return null;
      if (opts.options && !opts.options.some((o) => o.value === String(value)))
        return "有効な選択肢を選んでください";
      return null;
    },
    format(v, opts) {
      if (isEmpty(v)) return "";
      const options = opts?.options as { value: string; label: string }[] | undefined;
      const opt = options?.find((o) => o.value === String(v));
      return opt ? opt.label : String(v);
    },
  },

  boolean: {
    inputType: "checkbox",
    validate(value, opts) {
      const req = validateRequired(value, opts.required);
      if (req) return req;
      return null;
    },
    format(v) {
      if (v === true || v === "true") return "はい";
      if (v === false || v === "false") return "いいえ";
      return "";
    },
  },

  email: {
    inputType: "email",
    validate(value, opts) {
      const req = validateRequired(value, opts.required);
      if (req) return req;
      if (isEmpty(value)) return null;
      if (!EMAIL_RE.test(String(value)))
        return "有効なメールアドレスを入力してください";
      return null;
    },
    format: (v) => (isEmpty(v) ? "" : String(v)),
  },

  phone: {
    inputType: "tel",
    validate(value, opts) {
      const req = validateRequired(value, opts.required);
      if (req) return req;
      if (isEmpty(value)) return null;
      if (!PHONE_RE.test(String(value)))
        return "有効な電話番号を入力してください";
      return null;
    },
    format: (v) => (isEmpty(v) ? "" : String(v)),
  },

  url: {
    inputType: "url",
    validate(value, opts) {
      const req = validateRequired(value, opts.required);
      if (req) return req;
      if (isEmpty(value)) return null;
      if (!URL_RE.test(String(value))) return "有効なURLを入力してください";
      return null;
    },
    format: (v) => (isEmpty(v) ? "" : String(v)),
  },
};
