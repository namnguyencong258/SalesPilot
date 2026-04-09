import axios from "axios";

type ApiErrorShape = {
  error?: {
    message?: string;
  };
  message?: string;
};

export function getErrorMessage(error: unknown, fallback = "Unexpected error") {
  if (axios.isAxiosError<ApiErrorShape>(error)) {
    const apiMessage = error.response?.data?.error?.message ?? error.response?.data?.message;
    if (apiMessage) return apiMessage;
    if (error.message) return error.message;
  }

  if (error instanceof Error && error.message) return error.message;
  return fallback;
}
