import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api } from '@/api/client';
import { useAuthStore } from '@/stores/authStore';
import type {
  ApiResponse,
  AuthTokens,
  ForgotPasswordRequest,
  LoginRequest,
  RegisterRequest,
  ResetPasswordRequest,
  User,
} from '@/types';

// ─── Query Keys ──────────────────────────────────────────────────────────────
export const authKeys = {
  all: ['auth'] as const,
  currentUser: () => [...authKeys.all, 'me'] as const,
};

// ─── useCurrentUser ──────────────────────────────────────────────────────────
export function useCurrentUser() {
  const { isAuthenticated } = useAuthStore();
  return useQuery({
    queryKey: authKeys.currentUser(),
    queryFn: () => api.get<ApiResponse<User>>('/auth/me').then((r) => r.data),
    enabled: isAuthenticated,
    staleTime: 1000 * 60 * 10,
  });
}

// ─── useLogin ────────────────────────────────────────────────────────────────
export function useLogin() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: LoginRequest) =>
      api.post<ApiResponse<{ user: User; tokens: AuthTokens }>>('/auth/login', data),
    onSuccess: (res) => {
      const { user, tokens } = res.data;
      setAuth(user, tokens.accessToken);
      queryClient.setQueryData(authKeys.currentUser(), user);
      toast.success(`Welcome back, ${user.fullName.split(' ')[0]}!`);
      navigate('/dashboard');
    },
    onError: (err: { message: string }) => {
      toast.error(err.message ?? 'Login failed. Please try again.');
    },
  });
}

// ─── useRegister ─────────────────────────────────────────────────────────────
export function useRegister() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);

  return useMutation({
    mutationFn: (data: RegisterRequest) =>
      api.post<ApiResponse<{ user: User; tokens: AuthTokens }>>('/auth/register', data),
    onSuccess: (res) => {
      const { user, tokens } = res.data;
      setAuth(user, tokens.accessToken);
      toast.success('Account created successfully!');
      navigate('/dashboard');
    },
    onError: (err: { message: string }) => {
      toast.error(err.message ?? 'Registration failed. Please try again.');
    },
  });
}

// ─── useLogout ───────────────────────────────────────────────────────────────
export function useLogout() {
  const navigate = useNavigate();
  const clearAuth = useAuthStore((s) => s.clearAuth);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => api.post('/auth/logout'),
    onSettled: () => {
      clearAuth();
      queryClient.clear();
      navigate('/login');
      toast.success('Logged out successfully');
    },
  });
}

// ─── useRefreshToken ─────────────────────────────────────────────────────────
export function useRefreshToken() {
  const setAccessToken = useAuthStore((s) => s.setAccessToken);

  return useMutation({
    mutationFn: () =>
      api.post<ApiResponse<{ accessToken: string }>>('/auth/refresh'),
    onSuccess: (res) => {
      setAccessToken(res.data.accessToken);
    },
  });
}

// ─── useForgotPassword ───────────────────────────────────────────────────────
export function useForgotPassword() {
  return useMutation({
    mutationFn: (data: ForgotPasswordRequest) =>
      api.post<ApiResponse<{ message: string }>>('/auth/forgot-password', data),
    onSuccess: () => {
      toast.success('Reset link sent! Check your email.');
    },
    onError: (err: { message: string }) => {
      toast.error(err.message ?? 'Failed to send reset email.');
    },
  });
}

// ─── useResetPassword ────────────────────────────────────────────────────────
export function useResetPassword() {
  const navigate = useNavigate();

  return useMutation({
    mutationFn: (data: ResetPasswordRequest) =>
      api.post<ApiResponse<{ message: string }>>('/auth/reset-password', data),
    onSuccess: () => {
      toast.success('Password reset successfully! Please log in.');
      navigate('/login');
    },
    onError: (err: { message: string }) => {
      toast.error(err.message ?? 'Failed to reset password. Link may have expired.');
    },
  });
}
