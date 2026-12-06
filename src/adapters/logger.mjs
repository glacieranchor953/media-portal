export function logError(moduleName, error) {
  const context = { name: error?.name ?? 'Error', message: error?.message ?? String(error) };
  console.error(`[${moduleName}][ERROR] 浏览器能力调用失败 | context: ${JSON.stringify(context)}`);
}
