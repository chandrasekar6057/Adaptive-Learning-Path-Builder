import Ajv, { type ErrorObject } from "ajv";
import addFormats from "ajv-formats";
import schema from "@/data/schemas/learning-path.schema.json";

const ajv = new Ajv({ allErrors: true, strict: false });
addFormats(ajv);
const validator = ajv.compile(schema as object);

export interface SchemaValidationResult {
  valid: boolean;
  errors: Array<{ path: string; message: string }>;
}

export function validateLearningPath(payload: unknown): SchemaValidationResult {
  const ok = validator(payload);
  if (ok) return { valid: true, errors: [] };
  const errors = (validator.errors ?? []).map((e: ErrorObject) => ({
    path: e.instancePath || "/",
    message: `${e.message ?? "invalid"}${e.params ? " " + JSON.stringify(e.params) : ""}`,
  }));
  return { valid: false, errors };
}
