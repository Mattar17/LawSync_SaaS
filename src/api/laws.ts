import { apiRequest } from "./client";

export type LawCategory = {
  id: number;
  name: string;
};

export type LawText = {
  id: number;
  category_id: number;
  article_number: string;
  content: string;
  law_categories?: {
    id: number;
    name: string;
  } | null;
};

// Law Categories
export async function getAllLawCategories() {
  const res = await apiRequest<LawCategory[]>("/api/laws/categories", {
    method: "GET",
  });
  return {
    ...res,
    data: res.data ?? [],
  };
}

export async function getLawCategoryById(categoryId: number) {
  return apiRequest<LawCategory>(`/api/laws/categories/${categoryId}`, {
    method: "GET",
  });
}

export async function createLawCategory(form: { name: string }) {
  return apiRequest<LawCategory>("/api/laws/categories", {
    method: "POST",
    data: form,
  });
}

export async function updateLawCategory(categoryId: number, form: { name: string }) {
  return apiRequest<LawCategory>(`/api/laws/categories/${categoryId}`, {
    method: "PATCH",
    data: form,
  });
}

export async function deleteLawCategory(categoryId: number) {
  return apiRequest<void>(`/api/laws/categories/${categoryId}`, {
    method: "DELETE",
  });
}

// Law Texts (مواد القانون)
export async function getLawTextsByCategory(categoryId: number) {
  const res = await apiRequest<LawText[]>(`/api/laws/categories/${categoryId}/texts`, {
    method: "GET",
  });
  return {
    ...res,
    data: res.data ?? [],
  };
}

export async function getAllLawTexts(params?: { categoryId?: number; search?: string }) {
  const parts: string[] = [];
  if (params?.categoryId) parts.push(`categoryId=${encodeURIComponent(String(params.categoryId))}`);
  if (params?.search) parts.push(`search=${encodeURIComponent(params.search)}`);
  const qs = parts.join("&");

  const res = await apiRequest<LawText[]>(`/api/laws/texts${qs ? `?${qs}` : ""}`, {
    method: "GET",
  });
  return {
    ...res,
    data: res.data ?? [],
  };
}

export async function createLawText(form: {
  category_id: number;
  article_number: string;
  content: string;
}) {
  return apiRequest<LawText>("/api/laws/texts", {
    method: "POST",
    data: form,
  });
}

export async function updateLawText(
  textId: number,
  form: {
    article_number?: string;
    content?: string;
    category_id?: number;
  },
) {
  return apiRequest<LawText>(`/api/laws/texts/${textId}`, {
    method: "PATCH",
    data: form,
  });
}

export async function deleteLawText(textId: number) {
  return apiRequest<void>(`/api/laws/texts/${textId}`, {
    method: "DELETE",
  });
}
