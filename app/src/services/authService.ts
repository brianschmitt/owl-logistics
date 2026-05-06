import demoConfig from '../config/demo.json';
import { DemoUser } from '../types';
import { getBackendUrl } from './backendConfig';

let authToken: string | null = null;

export function getAuthToken(): string | null {
  return authToken;
}

export function setAuthToken(token: string | null) {
  authToken = token;
}

export const authService = {
  async login(userId: string, pin: string): Promise<DemoUser | null> {
    try {
      const res = await fetch(`${getBackendUrl()}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, pin }),
      });
      if (!res.ok) return null;
      const data = await res.json();
      authToken = data.token;
      return data.user;
    } catch {
      // Fallback to local validation if backend unavailable
      const user = demoConfig.users.find(
        (u) => u.id === userId || u.name.toLowerCase() === userId.toLowerCase()
      );
      if (user && pin === user.pin) return user;
      return null;
    }
  },

  logout() {
    authToken = null;
  },

  getUsers(): DemoUser[] {
    return demoConfig.users;
  },
};
