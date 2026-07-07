const API_BASE_URL = 'http://YOUR_BACKEND_IP:5000/api';

export type AuthResponse = {
  workerId: string;
  face_registered: boolean;
  biometric_enabled: boolean;
  accessToken: string;
  refreshToken: string;
};

type RequestOptions = {
  method: 'POST' | 'GET' | 'PUT' | 'DELETE';
  body?: unknown;
  token?: string;
};

async function request<T>(path: string, options: RequestOptions): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method,
    headers: {
      'Content-Type': 'application/json',
      ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data?.message || 'Request failed');
  }

  return data as T;
}

export async function login(workerId: string, password: string) {
  return request<AuthResponse>('/auth/login', {
    method: 'POST',
    body: {
      workerId,
      password,
    },
  });
}

export async function refreshSession(refreshToken: string) {
  return request<AuthResponse>('/auth/refresh', {
    method: 'POST',
    body: {
      refreshToken,
    },
  });
}