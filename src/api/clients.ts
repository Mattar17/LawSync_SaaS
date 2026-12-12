import { apiClient, apiRequest } from "./client";

export const EGYPTIAN_GOVERNORATES = [
  "القاهرة",
  "الجيزة",
  "الإسكندرية",
  "الدقهلية",
  "البحر الأحمر",
  "البحيرة",
  "الفيوم",
  "الغربية",
  "الإسماعيلية",
  "المنوفية",
  "المنيا",
  "القليوبية",
  "الوادي الجديد",
  "السويس",
  "أسوان",
  "أسيوط",
  "بني سويف",
  "بورسعيد",
  "دمياط",
  "الشرقية",
  "جنوب سيناء",
  "كفر الشيخ",
  "مطروح",
  "الأقصر",
  "قنا",
  "شمال سيناء",
  "سوهاج",
] as const;

export type EgyptianGovernorate = (typeof EGYPTIAN_GOVERNORATES)[number];

export const CLIENT_STATUSES = ["نشط", "متوقف"] as const;
export type ClientStatus = (typeof CLIENT_STATUSES)[number];

export const CLIENT_TYPES = [
  "فرد",
  "شركة تضامن",
  "شركة توصية بسيطة",
  "شركة مساهمة",
  "شركة ذات مسؤولية محدودة",
  "شركة الشخص الواحد",
  "جهة حكومية",
  "أخرى",
] as const;
export type ClientType = (typeof CLIENT_TYPES)[number];

export type Client = {
  id: string;
  office_id: string;
  name: string;
  client_type?: string | null;
  file_number?: string | null;
  phone_number?: string | null;
  national_id?: string | null;
  national_id_path?: string | null;
  passport_path?: string | null;
  address?: string | null;
  job?: string | null;
  governorate?: EgyptianGovernorate | null;
  file_opening_date?: string | null;
  client_state?: ClientStatus;
  notes?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
};

export type CreateClientInput = {
  name: string;
  client_type?: string;
  file_number?: string;
  phone_number?: string;
  national_id?: string;
  address?: string;
  job?: string;
  governorate?: EgyptianGovernorate;
  file_opening_date?: string;
  client_state?: ClientStatus;
  notes?: string;
};

export type UpdateClientInput = Partial<CreateClientInput>;

export type DocumentUploadResponse = {
  lawyer_id: string;
  client_id: string;
  documents: {
    national_id?: {
      path: string;
      fullPath: string;
      publicUrl: string;
      fileName: string;
      mimetype: string;
      size: number;
    };
    passport?: {
      path: string;
      fullPath: string;
      publicUrl: string;
      fileName: string;
      mimetype: string;
      size: number;
    };
  };
};

export type ClientDocumentItem = {
  path: string;
  signedUrl: string | null;
} | null;

export type ClientDocumentsResponse = {
  client_id: string;
  documents: {
    national_id: ClientDocumentItem;
    passport: ClientDocumentItem;
  };
};

// GET /offices/:officeId/clients
export async function getOfficeClients(officeId: string) {
  const res = await apiRequest<Client[]>(`/api/offices/${officeId}/clients`, {
    method: "GET",
  });
  return {
    ...res,
    data: res.data ?? [],
  };
}

// GET /offices/:officeId/clients/:clientId
export async function getClientById(officeId: string, clientId: string) {
  return apiRequest<Client>(`/api/offices/${officeId}/clients/${clientId}`, {
    method: "GET",
  });
}

// POST /offices/:officeId/clients
export async function createClient(officeId: string, data: CreateClientInput) {
  return apiRequest<Client>(`/api/offices/${officeId}/clients`, {
    method: "POST",
    data,
  });
}

// PATCH /offices/:officeId/clients/:clientId
export async function updateClient(
  officeId: string,
  clientId: string,
  data: UpdateClientInput,
) {
  return apiRequest<Client>(`/api/offices/${officeId}/clients/${clientId}`, {
    method: "PATCH",
    data,
  });
}

// DELETE /offices/:officeId/clients/:clientId
export async function deleteClient(officeId: string, clientId: string) {
  return apiRequest<{ success: boolean; message: string }>(
    `/api/offices/${officeId}/clients/${clientId}`,
    {
      method: "DELETE",
    },
  );
}

// POST /offices/:officeId/clients/:clientId/documents (multipart)
export async function uploadClientDocuments(
  officeId: string,
  clientId: string,
  formData: FormData,
) {
  try {
    const res = await apiClient.post(
      `/api/offices/${officeId}/clients/${clientId}/documents`,
      formData,
      {
        headers: { "Content-Type": "multipart/form-data" },
      },
    );
    return {
      success: true,
      data: res.data?.data || res.data,
      message: res.data?.message,
    };
  } catch (err: any) {
    return {
      success: false,
      message: err.response?.data?.message || err.message || "فشل رفع الوثائق",
    };
  }
}

// GET /offices/:officeId/clients/:clientId/documents
export async function getClientDocuments(officeId: string, clientId: string) {
  return apiRequest<ClientDocumentsResponse>(
    `/api/offices/${officeId}/clients/${clientId}/documents`,
    {
      method: "GET",
    },
  );
}

// DELETE /offices/:officeId/clients/:clientId/documents/:docType
export async function deleteClientDocument(
  officeId: string,
  clientId: string,
  docType: "national_id" | "passport",
) {
  return apiRequest<{ success: boolean; message: string }>(
    `/api/offices/${officeId}/clients/${clientId}/documents/${docType}`,
    {
      method: "DELETE",
    },
  );
}
