import JSONSchema from "@jyostudio/overload/json-schema";

// 调用方和打包产物可能各有一份 JSONSchema 类，不能只依赖 instanceof。
export function isSchema(value: unknown): boolean {
    return value instanceof JSONSchema || (
        typeof value === "object" && value !== null &&
        "##INNER_TYPE_FN##" in value && typeof value["##INNER_TYPE_FN##"] === "function" &&
        "##INNER_THROW_FN##" in value && typeof value["##INNER_THROW_FN##"] === "function"
    );
}
