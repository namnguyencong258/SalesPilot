export type ApiResponse<T> = {
  success: boolean;
  data?: T;
  meta?: Record<string, unknown>;
  error?: {
    code: string;
    message: string;
  };
};

export type UserRole = "admin" | "manager" | "viewer";
