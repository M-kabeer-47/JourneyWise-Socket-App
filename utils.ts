export async function AsyncHandler(fn: Function) {
  try {
    return await fn();
  } catch (error) {
    return error;
  }
}