import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useUserStore } from "@/zustandStore/userStore";
import {
  getClientById,
  getClientDocuments,
  deleteClientDocument,
  Client,
  ClientDocumentItem,
} from "@/api/clients";
import { getOfficeCases } from "@/api/cases";
import { Case } from "@/types/case";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ArrowRight,
  Phone,
  CreditCard,
  MapPin,
  Briefcase,
  FileText,
  Calendar,
  Trash2,
  Download,
  ExternalLink,
  User,
  Building,
} from "lucide-react";
import { toast } from "sonner";

export default function ClientDetailsPage() {
  const { clientId } = useParams<{ clientId: string }>();
  const navigate = useNavigate();
  const currentOffice = useUserStore((state) => state.currentOffice);

  const [client, setClient] = useState<Client | null>(null);
  const [nationalIdDoc, setNationalIdDoc] = useState<ClientDocumentItem>(null);
  const [passportDoc, setPassportDoc] = useState<ClientDocumentItem>(null);
  const [cases, setCases] = useState<Case[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchClientData = async () => {
    if (!currentOffice?.id || !clientId) return;
    setLoading(true);
    try {
      const [clientRes, docsRes, casesRes] = await Promise.all([
        getClientById(currentOffice.id, clientId),
        getClientDocuments(currentOffice.id, clientId).catch(() => null),
        getOfficeCases(currentOffice.id).catch(() => ({ success: true, data: [] })),
      ]);

      if (clientRes.success && clientRes.data) {
        setClient(clientRes.data);
      } else {
        toast.error(clientRes.message || "تعذر العثور على الموكل");
      }

      if (docsRes?.success && docsRes.data) {
        setNationalIdDoc(docsRes.data.documents.national_id);
        setPassportDoc(docsRes.data.documents.passport);
      }

      if (casesRes.success && casesRes.data) {
        // Filter cases where this client is client_name or opponent
        const linked = casesRes.data.filter(
          (c: Case) =>
            c.client_name?.trim() === clientRes.data?.name?.trim() ||
            c.client_national_id === clientRes.data?.national_id,
        );
        setCases(linked);
      }
    } catch {
      toast.error("حدث خطأ أثناء تحميل تفاصيل الموكل");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClientData();
  }, [currentOffice?.id, clientId]);

  const handleDeleteDoc = async (type: "national_id" | "passport") => {
    if (!currentOffice?.id || !clientId) return;
    try {
      const res = await deleteClientDocument(currentOffice.id, clientId, type);
      if (res.success) {
        toast.success("تم حذف الوثيقة بنجاح");
        if (type === "national_id") setNationalIdDoc(null);
        if (type === "passport") setPassportDoc(null);
      } else {
        toast.error(res.message || "فشل حذف الوثيقة");
      }
    } catch {
      toast.error("حدث خطأ أثناء حذف الوثيقة");
    }
  };

  if (loading) {
    return (
      <div dir="rtl" className="dashboard-page p-6 max-w-6xl mx-auto space-y-6">
        <Skeleton className="h-10 w-40 rounded-xl" />
        <Skeleton className="h-44 w-full rounded-2xl" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Skeleton className="h-64 rounded-2xl" />
          <Skeleton className="h-64 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!client) {
    return (
      <div dir="rtl" className="dashboard-page p-12 text-center">
        <h2 className="text-xl font-bold text-[#0e2038]">الموكل غير موجود</h2>
        <Button
          onClick={() => navigate("/dashboard/clients")}
          className="mt-4 bg-[#0e2038] text-[#b8975a] rounded-xl"
        >
          العودة لدليل الموكلين
        </Button>
      </div>
    );
  }

  return (
    <div dir="rtl" className="dashboard-page p-6 max-w-6xl mx-auto space-y-6">
      {/* Back button */}
      <div>
        <Button
          variant="ghost"
          onClick={() => navigate("/dashboard/clients")}
          className="text-xs font-bold text-[#64748b] hover:text-[#0e2038] flex items-center gap-1.5 -mr-2"
        >
          <ArrowRight className="size-4" />
          العودة لقائمة الموكلين
        </Button>
      </div>

      {/* Profile Header Banner */}
      <div className="bg-white rounded-2xl border border-[#dfe3ea] p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-4">
            <div className="size-16 rounded-2xl bg-[#0e2038] text-[#b8975a] flex items-center justify-center font-bold text-2xl shadow-md">
              {client.client_type?.includes("شركة") ? (
                <Building className="size-8" />
              ) : (
                <User className="size-8" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-black text-[#0e2038]">{client.name}</h1>
                <Badge
                  className={
                    client.client_state === "نشط"
                      ? "bg-[#dcfce7] text-[#15803d] hover:bg-[#dcfce7] border-0 text-xs px-2.5 py-0.5"
                      : "bg-[#fee2e2] text-[#b91c1c] hover:bg-[#fee2e2] border-0 text-xs px-2.5 py-0.5"
                  }
                >
                  {client.client_state || "نشط"}
                </Badge>
              </div>
              <p className="text-sm text-[#64748b] mt-1 flex items-center gap-2">
                <span>{client.client_type || "فرد"}</span>
                {client.job && <span>• {client.job}</span>}
                {client.governorate && <span>• {client.governorate}</span>}
              </p>
            </div>
          </div>

          {client.phone_number && (
            <a
              href={`tel:${client.phone_number}`}
              className="bg-[#f5eee1] text-[#b8975a] hover:bg-[#ebdcc4] transition px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2"
            >
              <Phone className="size-4" />
              <span>اتصال ({client.phone_number})</span>
            </a>
          )}
        </div>

        {/* Info Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t border-[#f1f5f9] text-xs">
          <div>
            <span className="text-[#94a3b8] block mb-1">الرقم القومي:</span>
            <span className="font-mono font-bold text-sm text-[#0e2038]">
              {client.national_id || "غير مسجل"}
            </span>
          </div>

          <div>
            <span className="text-[#94a3b8] block mb-1">رقم الملف:</span>
            <span className="font-bold text-sm text-[#0e2038]">
              {client.file_number || "—"}
            </span>
          </div>

          <div>
            <span className="text-[#94a3b8] block mb-1">تاريخ فتح الملف:</span>
            <span className="font-medium text-sm text-[#0e2038]">
              {client.file_opening_date || "—"}
            </span>
          </div>

          <div>
            <span className="text-[#94a3b8] block mb-1">العنوان:</span>
            <span className="font-medium text-sm text-[#0e2038] line-clamp-1">
              {client.address || "غير مسجل"}
            </span>
          </div>
        </div>

        {client.notes && (
          <div className="mt-4 p-3 bg-[#f8fafc] rounded-xl border border-[#e2e8f0] text-xs text-[#475569]">
            <span className="font-bold text-[#0e2038] ml-1">ملاحظات:</span>
            {client.notes}
          </div>
        )}
      </div>

      {/* Split View: Cases & Documents */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Linked Cases */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-[#dfe3ea] p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Briefcase className="size-5 text-[#b8975a]" />
              <h2 className="text-lg font-bold text-[#0e2038]">
                القضايا المرتبطة ({cases.length})
              </h2>
            </div>
            <Button
              size="sm"
              onClick={() => navigate("/dashboard/cases")}
              className="bg-[#0e2038] text-[#b8975a] text-xs rounded-xl"
            >
              إضافة قضية
            </Button>
          </div>

          {cases.length === 0 ? (
            <div className="text-center py-8 text-[#94a3b8] text-sm">
              لا توجد قضايا مسجلة باسم هذا الموكل حتى الآن.
            </div>
          ) : (
            <div className="space-y-3">
              {cases.map((c) => (
                <div
                  key={c.id}
                  onClick={() => navigate(`/cases/${c.id}`)}
                  className="p-4 rounded-xl border border-[#e2e8f0] hover:border-[#b8975a] transition cursor-pointer flex items-center justify-between"
                >
                  <div>
                    <h3 className="font-bold text-sm text-[#0e2038]">
                      دعوى رقم {c.case_number} لسنة {c.case_year}
                    </h3>
                    <p className="text-xs text-[#64748b] mt-1">
                      المحكمة: {c.court_name || "غير محدد"} • الخصم: {c.client_opponent_name || "—"}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge className="bg-[#f1f5f9] text-[#334155] border-0 text-xs">
                      {c.case_status || "قيد النظر"}
                    </Badge>
                    <ExternalLink className="size-4 text-[#94a3b8]" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Client Documents */}
        <div className="bg-white rounded-2xl border border-[#dfe3ea] p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <FileText className="size-5 text-[#b8975a]" />
            <h2 className="text-lg font-bold text-[#0e2038]">الوثائق الرسمية</h2>
          </div>

          {/* National ID card */}
          <div className="p-4 rounded-xl border border-[#e2e8f0] space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs text-[#0e2038]">بطاقة الرقم القومي</span>
              {nationalIdDoc?.signedUrl ? (
                <Badge className="bg-[#dcfce7] text-[#15803d] border-0 text-[10px]">مرفوعة</Badge>
              ) : (
                <Badge className="bg-[#fee2e2] text-[#b91c1c] border-0 text-[10px]">غير مرفوعة</Badge>
              )}
            </div>
            {nationalIdDoc?.signedUrl ? (
              <div className="flex items-center gap-2 pt-2">
                <a
                  href={nationalIdDoc.signedUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 text-center bg-[#f8fafc] hover:bg-[#f1f5f9] border border-[#cbd5e1] text-[#0e2038] py-1.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <Download className="size-3.5" />
                  معاينة / تحميل
                </a>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => handleDeleteDoc("national_id")}
                  className="size-8 text-red-500 hover:bg-red-50 rounded-lg"
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            ) : (
              <p className="text-[11px] text-[#94a3b8]">لم يتم رفع صورة بطاقة الرقم القومي بعد.</p>
            )}
          </div>

          {/* Passport */}
          <div className="p-4 rounded-xl border border-[#e2e8f0] space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs text-[#0e2038]">جواز السفر</span>
              {passportDoc?.signedUrl ? (
                <Badge className="bg-[#dcfce7] text-[#15803d] border-0 text-[10px]">مرفوع</Badge>
              ) : (
                <Badge className="bg-[#fee2e2] text-[#b91c1c] border-0 text-[10px]">غير مرفوع</Badge>
              )}
            </div>
            {passportDoc?.signedUrl ? (
              <div className="flex items-center gap-2 pt-2">
                <a
                  href={passportDoc.signedUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 text-center bg-[#f8fafc] hover:bg-[#f1f5f9] border border-[#cbd5e1] text-[#0e2038] py-1.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <Download className="size-3.5" />
                  معاينة / تحميل
                </a>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => handleDeleteDoc("passport")}
                  className="size-8 text-red-500 hover:bg-red-50 rounded-lg"
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            ) : (
              <p className="text-[11px] text-[#94a3b8]">لم يتم رفع جواز السفر بعد.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
