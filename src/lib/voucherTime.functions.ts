import { createServerFn } from "@tanstack/react-start";
export const voucherTime = createServerFn({ method: "POST" }).handler(async () => Date.now());
