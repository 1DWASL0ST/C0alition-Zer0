import {getToken} from './tokenStore';
import {API_URL} from '../config/server';

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export async function request<T>(path: string, method = 'GET', body?: unknown, auth = true): Promise<T> {
  const token = auth ? await getToken() : null;
  if (auth && !token) throw new ApiError(401, 'Войдите в аккаунт');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(token ? {Authorization: `Bearer ${token}`} : {}),
        ...(body === undefined ? {} : {'Content-Type': 'application/json'}),
      },
      ...(body === undefined ? {} : {body: JSON.stringify(body)}),
      signal: controller.signal,
    });
    const text = await response.text();
    let data: any;
    try { data = text ? JSON.parse(text) : undefined; } catch { data = undefined; }
    if (!response.ok) throw new ApiError(response.status, data?.error || text || `HTTP ${response.status}`);
    if (text && data === undefined) throw new ApiError(502, 'Сервер вернул неожиданный формат ответа');
    return data as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(0, controller.signal.aborted ? 'Сервер не ответил за 15 секунд' : 'Нет связи с сервером. Проверьте адрес и подключение.');
  } finally { clearTimeout(timeout); }
}
