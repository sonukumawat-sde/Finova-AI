import api, { clearAuth } from '@/services/api';

export interface NotificationPreferences {
  email: boolean;
  whatsapp: boolean;
}

export interface User {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  phoneVerified?: boolean;
  currency: 'INR' | 'USD' | 'EUR' | 'GBP' | 'AED';
  timezone?: string;
  theme?: 'light' | 'dark' | 'system';
  notificationPreferences?: NotificationPreferences;
  role?: string;
}

export interface AuthResponse {
  success: boolean;
  user: User;
}

export interface WhatsAppConfig {
  configured: boolean;
  phone: string | null;
  phoneVerified: boolean;
  whatsappEnabled: boolean;
  webhookUrl: string;
}

export interface LinkWhatsAppResponse {
  phone: string;
  phoneVerified: boolean;
  otpSent: boolean;
  devOtp?: string;
  notificationPreferences: NotificationPreferences;
}

export class AuthService {
  static async register(payload: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    currency?: User['currency'];
  }): Promise<AuthResponse> {
    const { data } = await api.post<AuthResponse>('/auth/register', payload);
    localStorage.setItem('user', JSON.stringify(data.user));
    return data;
  }

  static async login(payload: { email: string; password: string }): Promise<AuthResponse> {
    const { data } = await api.post<AuthResponse>('/auth/login', payload);
    localStorage.setItem('user', JSON.stringify(data.user));
    return data;
  }

  static async logout(): Promise<void> {
    try {
      await api.post('/auth/logout');
    } finally {
      clearAuth();
    }
  }

  static async getMe(): Promise<User> {
    const { data } = await api.get<{ success: boolean; data: User }>('/auth/me');
    localStorage.setItem('user', JSON.stringify(data.data));
    return data.data;
  }

  static async getProfile(): Promise<User> {
    const { data } = await api.get<{ success: boolean; data: User }>('/users/profile');
    localStorage.setItem('user', JSON.stringify(data.data));
    return data.data;
  }

  static async updateProfile(
    payload: Partial<Pick<User, 'name' | 'phone' | 'currency' | 'timezone' | 'theme'>>
  ): Promise<User> {
    const { data } = await api.patch<{ success: boolean; data: User }>('/users/profile', payload);
    localStorage.setItem('user', JSON.stringify(data.data));
    return data.data;
  }

  static async updatePreferences(
    notificationPreferences: Partial<NotificationPreferences>
  ): Promise<NotificationPreferences> {
    const { data } = await api.patch<{
      success: boolean;
      data: { notificationPreferences: NotificationPreferences };
    }>('/users/preferences', { notificationPreferences });
    return data.data.notificationPreferences;
  }

  static async updatePassword(payload: {
    currentPassword: string;
    newPassword: string;
  }): Promise<void> {
    await api.patch('/users/password', payload);
  }

  static async getWhatsAppConfig(): Promise<WhatsAppConfig> {
    const { data } = await api.get<{ success: boolean; data: WhatsAppConfig }>(
      '/users/whatsapp/config'
    );
    return data.data;
  }

  static async linkWhatsApp(phone: string): Promise<LinkWhatsAppResponse> {
    const { data } = await api.post<{ success: boolean; data: LinkWhatsAppResponse }>(
      '/users/whatsapp/link',
      { phone }
    );
    return data.data;
  }

  static async verifyWhatsAppOTP(
    otp: string
  ): Promise<{ phone: string; phoneVerified: boolean; notificationPreferences: NotificationPreferences }> {
    const { data } = await api.post('/users/whatsapp/verify', { otp });
    return data.data;
  }

  static async deleteAccount(): Promise<void> {
    await api.delete('/users/account');
    clearAuth();
  }
}

export default AuthService;
