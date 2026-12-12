import { apiClient, apiRequest } from "./client";
import type { TemplateCategory } from "./templates";

export type VerificationRequestItem = {
  id: string;
  lawyer_id: string;
  lawyer_card_path: string | null;
  status: "pending" | "accepted" | "rejected" | "canceled";
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
  lawyers: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    bio: string | null;
    picture_url: string | null;
    is_verified: boolean;
    created_at: string;
  } | null;
};

export async function getAllVerificationRequests(params?: {
  status?: string;
  page?: number;
  limit?: number;
}) {
  const parts: string[] = [];
  if (params?.status && params.status !== "all") {
    parts.push(`status=${encodeURIComponent(params.status)}`);
  }
  if (params?.page) {
    parts.push(`page=${encodeURIComponent(String(params.page))}`);
  }
  if (params?.limit) {
    parts.push(`limit=${encodeURIComponent(String(params.limit))}`);
  }
  const queryString = parts.join("&");
  const path = `/api/admin/verification_requests${queryString ? `?${queryString}` : ""}`;
  const res = await apiRequest<VerificationRequestItem[]>(path, { method: "GET" });
  return {
    ...res,
    data: res.data ?? [],
  };
}

export async function getLawyerCardUrl(requestId: string) {
  return apiRequest<{ signedUrl: string; expiresIn: number }>(
    `/api/admin/verification_requests/${requestId}`,
    { method: "GET" },
  );
}

export async function answerVerificationRequest(
  requestId: string,
  body:
    | { action: "accepted" }
    | { action: "rejected"; rejection_reason: string },
) {
  return apiRequest<{ request: any; is_verified: boolean }>(
    `/api/admin/verification_requests/${requestId}`,
    {
      method: "POST",
      data: body,
    },
  );
}

export type SubscriptionRequestItem = {
  id: string;
  lawyer_id: string;
  invoice_path: string | null;
  status: "pending" | "accepted" | "rejected" | "canceled";
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
  lawyers: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    bio: string | null;
    picture_url: string | null;
    is_verified: boolean;
    created_at: string;
  } | null;
};

export async function getAllSubscriptionRequests(params?: {
  status?: string;
  page?: number;
  limit?: number;
}) {
  const parts: string[] = [];
  if (params?.status && params.status !== "all") {
    parts.push(`status=${encodeURIComponent(params.status)}`);
  }
  if (params?.page) {
    parts.push(`page=${encodeURIComponent(String(params.page))}`);
  }
  if (params?.limit) {
    parts.push(`limit=${encodeURIComponent(String(params.limit))}`);
  }
  const queryString = parts.join("&");
  const path = `/api/admin/subscription_requests${queryString ? `?${queryString}` : ""}`;
  const res = await apiRequest<SubscriptionRequestItem[]>(path, { method: "GET" });
  return {
    ...res,
    data: res.data ?? [],
  };
}

export async function getSubscriptionInvoiceUrl(requestId: string) {
  return apiRequest<{ signedUrl: string; expiresIn: number }>(
    `/api/admin/subscription_requests/${requestId}`,
    { method: "GET" },
  );
}

export async function answerSubscriptionRequest(
  requestId: string,
  body:
    | { action: "accepted" }
    | { action: "rejected"; rejection_reason: string },
) {
  return apiRequest<{ request: any; is_subscribed?: boolean }>(
    `/api/admin/subscription_requests/${requestId}`,
    {
      method: "POST",
      data: body,
    },
  );
}

export type AdminTemplateItem = {
  id: string;
  title: string;
  raw_arabic_text?: string | null;
  handlebars_content?: string | null;
  placeholders: any[] | null;
  pdf_storage_path?: string | null;
  template_type?: string | null;
  is_app_template?: boolean;
  category_id?: string | null;
  category?: TemplateCategory | null;
  template_categories?: TemplateCategory | null;
  created_at: string;
};

export async function getAdminAppTemplates(categoryId?: string) {
  const query = categoryId ? `?categoryId=${encodeURIComponent(categoryId)}` : "";
  const res = await apiRequest<AdminTemplateItem[]>(`/api/admin/app-templates${query}`, {
    method: "GET",
  });
  return {
    ...res,
    data: res.data ?? [],
  };
}

export async function createAdminAppTemplate(formData: FormData) {
  try {
    const res = await apiClient.post("/api/admin/app-templates", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return {
      success: true,
      data: res.data?.data || res.data,
      message: res.data?.message,
    };
  } catch (err: any) {
    return {
      success: false,
      message: err.response?.data?.message || err.message || "فشل رفع القالب الرسمي",
    };
  }
}

export async function deleteAdminAppTemplate(id: string) {
  return apiRequest<{ success: boolean; message: string }>(`/api/admin/app-templates/${id}`, {
    method: "DELETE",
  });
}
