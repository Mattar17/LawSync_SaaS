import { apiClient, apiRequest } from "./client";

export type PlaceholderItem =
  | string
  | {
      key: string;
      label?: string;
      type?: string;
    };

export type TemplateCategory = {
  id: string;
  name: string;
  description?: string | null;
  created_at?: string;
  updated_at?: string;
  templatesCount?: number;
};

export type LegalTemplate = {
  id: string;
  title: string;
  raw_arabic_text?: string;
  handlebars_content?: string;
  placeholders: PlaceholderItem[] | null;
  template_type?: string;
  is_app_template?: boolean;
  category_id?: string | null;
  category?: TemplateCategory | string | null;
  created_at: string;
};

export type GenerateDocumentResponse = {
  templateId?: string;
  title?: string;
  storagePath?: string;
  docxStoragePath?: string;
  docxUrl?: string;
  publicUrl?: string;
  signedUrl?: string;
  docxBase64?: string;
  html?: string;
  success?: boolean;
  message?: string;
  data?: {
    templateId?: string;
    title?: string;
    storagePath?: string;
    docxStoragePath?: string;
    docxUrl?: string;
    publicUrl?: string;
    signedUrl?: string;
    docxBase64?: string;
    html?: string;
  };
};

/**
 * Creates a template via FormData (uploading DOCX) or raw Arabic text
 */
export async function createTemplate(data: { title: string; rawArabicText?: string } | FormData) {
  if (data instanceof FormData) {
    try {
      const res = await apiClient.post("/api/templates", data, {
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
        message: err.response?.data?.message || err.message || "فشل إنشاء القالب",
      };
    }
  }

  return apiRequest<LegalTemplate>("/api/templates", {
    method: "POST",
    data,
  });
}

/**
 * Deletes a template by ID
 */
export async function deleteTemplate(id: string) {
  return apiRequest<{ success: boolean; message: string }>(`/api/templates/${id}`, {
    method: "DELETE",
  });
}

/**
 * Fetches all template categories
 */
export async function getTemplateCategories() {
  return apiRequest<TemplateCategory[]>("/api/template-categories");
}

/**
 * Fetches all available legal templates (normalizes grouped or array responses)
 */
export async function getAllTemplates(categoryId?: string): Promise<LegalTemplate[]> {
  const query = categoryId ? `?categoryId=${encodeURIComponent(categoryId)}` : "";
  const res = await apiRequest<any>(`/api/templates${query}`);
  if (!res.success || !res.data) return [];

  const data = res.data;

  // Grouped response { myTemplates: [...], appTemplates: [...] }
  if (data.myTemplates || data.appTemplates) {
    const mine = (Array.isArray(data.myTemplates) ? data.myTemplates : []).map((t: any) => ({
      ...t,
      is_app_template: false,
    }));
    const app = (Array.isArray(data.appTemplates) ? data.appTemplates : []).map((t: any) => ({
      ...t,
      is_app_template: true,
    }));
    return [...mine, ...app];
  }

  // Flat array response
  if (Array.isArray(data)) return data;

  return [];
}

/**
 * Generates Word (.docx) document or compiled HTML preview
 */
export async function generateDocument(
  templateId: string,
  formValues: Record<string, string>,
  options?: {
    preview?: boolean;
    customHtml?: string;
    logoFile?: File | null;
  },
): Promise<GenerateDocumentResponse> {
  const queryParams: string[] = [];
  if (options?.preview) queryParams.push("preview=true");
  const query = queryParams.length > 0 ? `?${queryParams.join("&")}` : "";

  if (options?.logoFile) {
    const formData = new FormData();
    formData.append("form", JSON.stringify(formValues));
    formData.append("formValues", JSON.stringify(formValues));

    if (options.customHtml) formData.append("customHtml", options.customHtml);
    if (options.preview) formData.append("preview", "true");

    Object.entries(formValues).forEach(([k, v]) => {
      formData.append(k, String(v));
    });

    formData.append("logo", options.logoFile);

    try {
      const res = await apiClient.post(`/api/documents/${templateId}${query}`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const d = res.data?.data || res.data;
      return {
        success: true,
        ...d,
        data: d,
        docxUrl: d?.docxUrl,
        docxStoragePath: d?.docxStoragePath,
        signedUrl: d?.signedUrl,
        publicUrl: d?.publicUrl,
        docxBase64: d?.docxBase64,
        html: d?.html,
      };
    } catch (err: any) {
      return {
        success: false,
        message: err.response?.data?.message || err.message || "فشل توليد المستند",
      };
    }
  }

  const res = await apiRequest<GenerateDocumentResponse>(`/api/documents/${templateId}${query}`, {
    method: "POST",
    data: {
      form: formValues,
      formValues,
      customHtml: options?.customHtml,
      preview: options?.preview,
    },
  });

  const d: any = res.data || {};
  return {
    success: res.success,
    message: res.message,
    ...d,
    data: d,
    docxUrl: d?.docxUrl,
    docxStoragePath: d?.docxStoragePath,
    signedUrl: d?.signedUrl,
    publicUrl: d?.publicUrl,
    docxBase64: d?.docxBase64,
    html: d?.html,
  };
}
