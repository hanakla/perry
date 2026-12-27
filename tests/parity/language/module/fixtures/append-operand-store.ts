export const shared: { v: string } = { v: "plain" };
export function patch(value: any): void {
  (shared as any).v = value;
}
