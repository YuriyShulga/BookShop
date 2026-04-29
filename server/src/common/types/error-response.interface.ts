export interface ErrorResponseBody {
  statusCode: number;
  error: string;
  errorCode: string;
  message: string | string[];
  path: string;
  timestamp: string;
}
