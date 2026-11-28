/** Structured error fields. Match on `code`, never on `message`. */
export interface IErrorMeta {
  code?: string;
  email?: string;
  retryAfterSeconds?: number;
}

export interface IBaseResponse {
  success?: boolean;
  status?: string;
  statusCode: number;
  message: string;
  errors?: string[];
  meta?: IErrorMeta;
  timestamp: string;
  path: string;
}

export interface IQueryParams {
  startDate?: string;
  endDate?: string;
  /** Inclusive `YYYY-MM-DD` bounds, used by `/events/calendar`. */
  start?: string;
  end?: string;
  staff?: string;
  status?: string;
  ref?: string;
  name?: string;
  role?: string;
  expired?: boolean;
  enabled?: boolean;
  type?: string;
  search?: string;
  tag?: string;
  groupId?: string;
  filter?: "upcoming" | "past" | "all";
  categoryId?: string;

  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";

  category?: string;
  purchaseRef?: string;
  viewed?: boolean;
  paymentType?: string;
}

export interface IPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
  nextPage: number | null;
  prevPage: number | null;
  links: {
    first: string;
    prev: string | null;
    next: string | null;
    last: string;
  };
}
