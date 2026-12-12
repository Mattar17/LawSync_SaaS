import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  getAllVerificationRequests,
  getLawyerCardUrl,
  answerVerificationRequest,
  getAllSubscriptionRequests,
  getSubscriptionInvoiceUrl,
  answerSubscriptionRequest,
  getAdminAppTemplates,
  createAdminAppTemplate,
  deleteAdminAppTemplate,
  VerificationRequestItem,
  SubscriptionRequestItem,
  AdminTemplateItem,
} from "@/api/admin";
import {
  getAllCategories,
  createCategory,
  deleteCategory,
  uploadBook,
  BookCategory,
} from "@/api/books";
import {
  getAllLawCategories,
  createLawCategory,
  createLawText,
  LawCategory,
} from "@/api/laws";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ShieldCheck,
  CreditCard,
  FileText,
  BookOpen,
  Scale,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Plus,
  Trash2,
  Upload,
  User,
  Clock,
  ArrowRight,
} from "lucide-react";
import { toast } from "sonner";

type AdminTab = "verifications" | "subscriptions" | "templates" | "books" | "laws";

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<AdminTab>("verifications");

  // 1. Verifications state
  const [verifications, setVerifications] = useState<VerificationRequestItem[]>([]);
  const [loadingVerif, setLoadingVerif] = useState(false);
  const [viewCardUrl, setViewCardUrl] = useState<string | null>(null);

  // 2. Subscriptions state
  const [subscriptions, setSubscriptions] = useState<SubscriptionRequestItem[]>([]);
  const [loadingSub, setLoadingSub] = useState(false);
  const [viewInvoiceUrl, setViewInvoiceUrl] = useState<string | null>(null);

  // 3. Templates state
  const [adminTemplates, setAdminTemplates] = useState<AdminTemplateItem[]>([]);
  const [loadingTmpl, setLoadingTmpl] = useState(false);
  const [tmplModalOpen, setTmplModalOpen] = useState(false);
  const [tmplTitle, setTmplTitle] = useState("");
  const [tmplFile, setTmplFile] = useState<File | null>(null);
  const [uploadingTmpl, setUploadingTmpl] = useState(false);

  // 4. Books State
  const [bookCategories, setBookCategories] = useState<BookCategory[]>([]);
  const [selectedBookCategory, setSelectedBookCategory] = useState("");
  const [newBookTitle, setNewBookTitle] = useState("");
  const [newBookDesc, setNewBookDesc] = useState("");
  const [bookPdfFile, setBookPdfFile] = useState<File | null>(null);
  const [newCatName, setNewCatName] = useState("");
  const [uploadingBook, setUploadingBook] = useState(false);

  // 5. Laws State
  const [lawCategories, setLawCategories] = useState<LawCategory[]>([]);
  const [newLawCatName, setNewLawCatName] = useState("");
  const [selectedLawCat, setSelectedLawCat] = useState<number | null>(null);
  const [articleNumber, setArticleNumber] = useState("");
  const [articleContent, setArticleContent] = useState("");
  const [savingLawText, setSavingLawText] = useState(false);

  // Rejection modal
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectTarget, setRejectTarget] = useState<{ type: "verification" | "subscription"; id: string } | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [submittingAction, setSubmittingAction] = useState(false);

  // Load Verifications
  const loadVerifications = async () => {
    setLoadingVerif(true);
    try {
      const res = await getAllVerificationRequests();
      if (res.success && res.data) setVerifications(res.data);
    } catch {
      toast.error("فشل تحميل طلبات التوثيق");
    } finally {
      setLoadingVerif(false);
    }
  };

  // Load Subscriptions
  const loadSubscriptions = async () => {
    setLoadingSub(true);
    try {
      const res = await getAllSubscriptionRequests();
      if (res.success && res.data) setSubscriptions(res.data);
    } catch {
      toast.error("فشل تحميل طلبات الاشتراكات");
    } finally {
      setLoadingSub(false);
    }
  };

  // Load Templates
  const loadTemplates = async () => {
    setLoadingTmpl(true);
    try {
      const res = await getAdminAppTemplates();
      if (res.success && res.data) setAdminTemplates(res.data);
    } catch {
      toast.error("فشل تحميل نماذج النظام");
    } finally {
      setLoadingTmpl(false);
    }
  };

  // Load Books & Laws
  const loadBooksAndLaws = async () => {
    try {
      const [bCats, lCats] = await Promise.all([
        getAllCategories(),
        getAllLawCategories(),
      ]);
      if (bCats.success && bCats.data) setBookCategories(bCats.data);
      if (lCats.success && lCats.data) setLawCategories(lCats.data);
    } catch {}
  };

  useEffect(() => {
    if (activeTab === "verifications") loadVerifications();
    else if (activeTab === "subscriptions") loadSubscriptions();
    else if (activeTab === "templates") loadTemplates();
    else if (activeTab === "books" || activeTab === "laws") loadBooksAndLaws();
  }, [activeTab]);

  // Handle Verification Actions
  const handleAcceptVerification = async (id: string) => {
    try {
      const res = await answerVerificationRequest(id, { action: "accepted" });
      if (res.success) {
        toast.success("تم قبول طلب التوثيق وتفعيل شارة المحامي المعتمد");
        loadVerifications();
      } else {
        toast.error(res.message || "فشل قبول الطلب");
      }
    } catch {
      toast.error("حدث خطأ");
    }
  };

  // Handle Subscription Actions
  const handleAcceptSubscription = async (id: string) => {
    try {
      const res = await answerSubscriptionRequest(id, { action: "accepted" });
      if (res.success) {
        toast.success("تم قبول الاشتراك وتفعيل حساب المحامي بنجاح");
        loadSubscriptions();
      } else {
        toast.error(res.message || "فشل قبول الاشتراك");
      }
    } catch {
      toast.error("حدث خطأ");
    }
  };

  // Confirm Rejection
  const handleConfirmRejection = async () => {
    if (!rejectTarget || !rejectionReason.trim()) {
      toast.error("يرجى كتابة سبب الرفض");
      return;
    }
    setSubmittingAction(true);
    try {
      if (rejectTarget.type === "verification") {
        const res = await answerVerificationRequest(rejectTarget.id, {
          action: "rejected",
          rejection_reason: rejectionReason,
        });
        if (res.success) {
          toast.success("تم رفض طلب التوثيق");
          setRejectModalOpen(false);
          loadVerifications();
        }
      } else {
        const res = await answerSubscriptionRequest(rejectTarget.id, {
          action: "rejected",
          rejection_reason: rejectionReason,
        });
        if (res.success) {
          toast.success("تم رفض طلب الاشتراك");
          setRejectModalOpen(false);
          loadSubscriptions();
        }
      }
    } catch {
      toast.error("فشل تنفيذ الإجراء");
    } finally {
      setSubmittingAction(false);
    }
  };

  // Upload App Template
  const handleUploadAppTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tmplTitle.trim() || !tmplFile) {
      toast.error("يرجى إدخال العنوان واختيار ملف Word (.docx)");
      return;
    }
    setUploadingTmpl(true);
    try {
      const fd = new FormData();
      fd.append("title", tmplTitle);
      fd.append("file", tmplFile);
      const res = await createAdminAppTemplate(fd);
      if (res.success) {
        toast.success("تم رفع القالب الرسمي العام واستخراج الحقول بنجاح!");
        setTmplModalOpen(false);
        setTmplTitle("");
        setTmplFile(null);
        loadTemplates();
      } else {
        toast.error(res.message || "فشل رفع القالب");
      }
    } catch {
      toast.error("حدث خطأ أثناء الرفع");
    } finally {
      setUploadingTmpl(false);
    }
  };

  // Upload Book
  const handleUploadBookSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBookCategory || !newBookTitle.trim() || !bookPdfFile) {
      toast.error("يرجى تعبئة كافة الحقول واختيار ملف PDF");
      return;
    }
    setUploadingBook(true);
    try {
      const res = await uploadBook(selectedBookCategory, {
        title: newBookTitle,
        description: newBookDesc,
        file: bookPdfFile,
      });
      if (res.success) {
        toast.success("تم رفع الكتاب إلى المكتبة بنجاح!");
        setNewBookTitle("");
        setNewBookDesc("");
        setBookPdfFile(null);
      } else {
        toast.error(res.message || "فشل رفع الكتاب");
      }
    } catch {
      toast.error("حدث خطأ أثناء رفع الكتاب");
    } finally {
      setUploadingBook(false);
    }
  };

  // Add Law Article
  const handleAddLawTextSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLawCat || !articleNumber.trim() || !articleContent.trim()) {
      toast.error("يرجى اختيار القانون ورقم المادة ونصها");
      return;
    }
    setSavingLawText(true);
    try {
      const res = await createLawText({
        category_id: selectedLawCat,
        article_number: articleNumber,
        content: articleContent,
      });
      if (res.success) {
        toast.success("تمت إضافة المادة القانونية بنجاح!");
        setArticleNumber("");
        setArticleContent("");
      } else {
        toast.error(res.message || "فشل إضافة المادة");
      }
    } catch {
      toast.error("حدث خطأ أثناء إضافة المادة");
    } finally {
      setSavingLawText(false);
    }
  };

  return (
    <div dir="rtl" className="dashboard-page p-6 max-w-7xl mx-auto space-y-6">
      {/* Top Header */}
      <div className="bg-white p-6 rounded-2xl border border-[#dfe3ea] shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 text-[#b8975a] font-bold text-sm mb-1">
            <ShieldCheck className="size-4" />
            <span>لوحة تحكم الإدارة</span>
          </div>
          <h1 className="text-2xl font-black text-[#0e2038]">إدارة المنصة</h1>
          <p className="text-sm text-[#7c879b] mt-1">
            مراجعة طلبات التوثيق والاشتراكات، إدارة قوالب النظام، والمكتبة القانونية
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => navigate("/dashboard")}
          className="rounded-xl text-xs font-bold"
        >
          العودة للوحة المحامي
        </Button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 bg-[#f1f5f9] p-1.5 rounded-2xl border border-[#e2e8f0]">
        {[
          { id: "verifications", label: "طلبات التوثيق", icon: ShieldCheck },
          { id: "subscriptions", label: "طلبات الاشتراكات", icon: CreditCard },
          { id: "templates", label: "قوالب النظام العامة", icon: FileText },
          { id: "books", label: "إدارة الكتب والمراجع", icon: BookOpen },
          { id: "laws", label: "إدارة موسوعة القوانين", icon: Scale },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as AdminTab)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
                active
                  ? "bg-white text-[#0e2038] shadow-sm"
                  : "text-[#64748b] hover:text-[#0e2038]"
              }`}
            >
              <Icon className={`size-4 ${active ? "text-[#b8975a]" : ""}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. VERIFICATIONS TAB */}
      {activeTab === "verifications" && (
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-[#0e2038]">طلبات توثيق كارنيهات المحاماة</h2>
          {loadingVerif ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-28 rounded-2xl" />
              ))}
            </div>
          ) : verifications.length === 0 ? (
            <div className="bg-white p-12 rounded-2xl border text-center text-[#7c879b]">
              لا توجد طلبات توثيق معلقة حالياً.
            </div>
          ) : (
            <div className="space-y-3">
              {verifications.map((v) => (
                <div
                  key={v.id}
                  className="bg-white p-5 rounded-2xl border border-[#dfe3ea] shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"
                >
                  <div className="flex items-center gap-3">
                    <div className="size-12 rounded-xl bg-[#0e2038] text-[#b8975a] flex items-center justify-center font-bold">
                      <User className="size-6" />
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-[#0e2038]">{v.lawyers?.name || "محامي"}</h3>
                      <p className="text-xs text-[#64748b] mt-0.5">
                        {v.lawyers?.email} • هاتف: {v.lawyers?.phone || "—"}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge
                          className={
                            v.status === "pending"
                              ? "bg-amber-100 text-amber-800 border-0 text-[10px]"
                              : v.status === "accepted"
                              ? "bg-green-100 text-green-800 border-0 text-[10px]"
                              : "bg-red-100 text-red-800 border-0 text-[10px]"
                          }
                        >
                          {v.status === "pending" ? "قيد المراجعة" : v.status === "accepted" ? "معتمد" : "مرفوض"}
                        </Badge>
                        <span className="text-[11px] text-[#94a3b8] flex items-center gap-1">
                          <Clock className="size-3" />
                          {new Date(v.created_at).toLocaleDateString("ar-EG")}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={async () => {
                        const res = await getLawyerCardUrl(v.id);
                        if (res.success && res.data?.signedUrl) {
                          window.open(res.data.signedUrl, "_blank");
                        }
                      }}
                      className="rounded-xl text-xs flex items-center gap-1.5"
                    >
                      <ExternalLink className="size-3.5" />
                      <span>معاينة الكارنيه</span>
                    </Button>

                    {v.status === "pending" && (
                      <>
                        <Button
                          size="sm"
                          onClick={() => handleAcceptVerification(v.id)}
                          className="bg-[#16a34a] hover:bg-[#15803d] text-white rounded-xl text-xs font-bold"
                        >
                          <CheckCircle2 className="size-3.5 ml-1" />
                          قبول
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setRejectTarget({ type: "verification", id: v.id });
                            setRejectionReason("");
                            setRejectModalOpen(true);
                          }}
                          className="text-red-500 hover:bg-red-50 rounded-xl text-xs"
                        >
                          <XCircle className="size-3.5 ml-1" />
                          رفض
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 2. SUBSCRIPTIONS TAB */}
      {activeTab === "subscriptions" && (
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-[#0e2038]">طلبات تجديد وتفعيل الاشتراكات</h2>
          {loadingSub ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-28 rounded-2xl" />
              ))}
            </div>
          ) : subscriptions.length === 0 ? (
            <div className="bg-white p-12 rounded-2xl border text-center text-[#7c879b]">
              لا توجد طلبات اشتراكات معلقة حالياً.
            </div>
          ) : (
            <div className="space-y-3">
              {subscriptions.map((s) => (
                <div
                  key={s.id}
                  className="bg-white p-5 rounded-2xl border border-[#dfe3ea] shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"
                >
                  <div className="flex items-center gap-3">
                    <div className="size-12 rounded-xl bg-[#0e2038] text-[#b8975a] flex items-center justify-center font-bold">
                      <CreditCard className="size-6" />
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-[#0e2038]">{s.lawyers?.name || "محامي"}</h3>
                      <p className="text-xs text-[#64748b] mt-0.5">{s.lawyers?.email}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge
                          className={
                            s.status === "pending"
                              ? "bg-amber-100 text-amber-800 border-0 text-[10px]"
                              : s.status === "accepted"
                              ? "bg-green-100 text-green-800 border-0 text-[10px]"
                              : "bg-red-100 text-red-800 border-0 text-[10px]"
                          }
                        >
                          {s.status === "pending" ? "قيد المراجعة" : s.status === "accepted" ? "مفعل" : "مرفوض"}
                        </Badge>
                        <span className="text-[11px] text-[#94a3b8] flex items-center gap-1">
                          <Clock className="size-3" />
                          {new Date(s.created_at).toLocaleDateString("ar-EG")}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={async () => {
                        const res = await getSubscriptionInvoiceUrl(s.id);
                        if (res.success && res.data?.signedUrl) {
                          window.open(res.data.signedUrl, "_blank");
                        }
                      }}
                      className="rounded-xl text-xs flex items-center gap-1.5"
                    >
                      <ExternalLink className="size-3.5" />
                      <span>معاينة إيصال التحويل</span>
                    </Button>

                    {s.status === "pending" && (
                      <>
                        <Button
                          size="sm"
                          onClick={() => handleAcceptSubscription(s.id)}
                          className="bg-[#16a34a] hover:bg-[#15803d] text-white rounded-xl text-xs font-bold"
                        >
                          <CheckCircle2 className="size-3.5 ml-1" />
                          تفعيل الاشتراك
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setRejectTarget({ type: "subscription", id: s.id });
                            setRejectionReason("");
                            setRejectModalOpen(true);
                          }}
                          className="text-red-500 hover:bg-red-50 rounded-xl text-xs"
                        >
                          <XCircle className="size-3.5 ml-1" />
                          رفض
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 3. APP TEMPLATES TAB */}
      {activeTab === "templates" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-bold text-[#0e2038]">
              قوالب النظام العامة المعتمدة ({adminTemplates.length})
            </h2>
            <Button
              onClick={() => setTmplModalOpen(true)}
              className="bg-[#0e2038] text-[#b8975a] font-bold rounded-xl text-xs"
            >
              <Plus className="size-4 ml-1" />
              رفع قالب رسمي (Word)
            </Button>
          </div>

          {loadingTmpl ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-32 rounded-2xl" />
              ))}
            </div>
          ) : adminTemplates.length === 0 ? (
            <div className="bg-white p-12 rounded-2xl border text-center text-[#7c879b]">
              لا توجد قوالب نظام مسجلة حالياً.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {adminTemplates.map((t) => (
                <div
                  key={t.id}
                  className="bg-white p-5 rounded-2xl border border-[#dfe3ea] shadow-sm flex flex-col justify-between"
                >
                  <div>
                    <h3 className="font-bold text-sm text-[#0e2038]">{t.title}</h3>
                    <p className="text-xs text-[#64748b] mt-1">
                      عدد الحقول: {t.placeholders?.length || 0}
                    </p>
                  </div>
                  <div className="flex justify-end pt-3 mt-3 border-t">
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={async () => {
                        if (!confirm("هل أنت متأكد من حذف هذا القالب؟")) return;
                        await deleteAdminAppTemplate(t.id);
                        toast.success("تم الحذف");
                        loadTemplates();
                      }}
                      className="size-8 text-red-500 hover:bg-red-50 rounded-lg"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 4. BOOKS MANAGEMENT TAB */}
      {activeTab === "books" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Create Category */}
          <div className="bg-white p-6 rounded-2xl border border-[#dfe3ea] shadow-sm space-y-4">
            <h3 className="font-bold text-sm text-[#0e2038]">إضافة تصنيف كتب جديد</h3>
            <div className="flex gap-2">
              <Input
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="اسم التصنيف (مثل: القانون المدني)..."
                className="rounded-xl text-sm"
              />
              <Button
                onClick={async () => {
                  if (!newCatName.trim()) return;
                  await createCategory({ name: newCatName });
                  toast.success("تمت إضافة التصنيف");
                  setNewCatName("");
                  loadBooksAndLaws();
                }}
                className="bg-[#0e2038] text-[#b8975a] rounded-xl text-xs shrink-0"
              >
                إضافة
              </Button>
            </div>

            <div className="pt-2">
              <span className="text-xs font-semibold text-[#64748b] block mb-2">التصنيفات الحالية:</span>
              <div className="flex flex-wrap gap-1.5">
                {bookCategories.map((c) => (
                  <span
                    key={c.id}
                    className="text-xs bg-[#f8fafc] border border-[#e2e8f0] px-3 py-1 rounded-xl text-[#334155] flex items-center gap-1.5"
                  >
                    <span>{c.name}</span>
                    <button
                      onClick={async () => {
                        await deleteCategory(c.id);
                        toast.success("تم حذف التصنيف");
                        loadBooksAndLaws();
                      }}
                      className="text-red-400 hover:text-red-600 mr-1"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Upload Book */}
          <div className="bg-white p-6 rounded-2xl border border-[#dfe3ea] shadow-sm space-y-4">
            <h3 className="font-bold text-sm text-[#0e2038]">رفع كتاب PDF إلى المكتبة</h3>
            <form onSubmit={handleUploadBookSubmit} className="space-y-3">
              <div className="space-y-1">
                <Label className="text-xs">اختر التصنيف *</Label>
                <Select value={selectedBookCategory} onValueChange={setSelectedBookCategory}>
                  <SelectTrigger className="rounded-xl text-sm">
                    <SelectValue placeholder="اختر التصنيف..." />
                  </SelectTrigger>
                  <SelectContent>
                    {bookCategories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label className="text-xs">عنوان الكتاب *</Label>
                <Input
                  required
                  value={newBookTitle}
                  onChange={(e) => setNewBookTitle(e.target.value)}
                  placeholder="عنوان الكتاب أو المرجع..."
                  className="rounded-xl text-sm"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs">ملف الكتاب (PDF) *</Label>
                <Input
                  type="file"
                  required
                  accept="application/pdf"
                  onChange={(e) => setBookPdfFile(e.target.files?.[0] || null)}
                  className="rounded-xl text-sm cursor-pointer file:cursor-pointer"
                />
              </div>

              <Button
                type="submit"
                disabled={uploadingBook}
                className="w-full bg-[#0e2038] text-[#b8975a] font-bold rounded-xl text-sm mt-2"
              >
                {uploadingBook ? "جاري الرفع..." : "رفع الكتاب الآن"}
              </Button>
            </form>
          </div>
        </div>
      )}

      {/* 5. LAWS MANAGEMENT TAB */}
      {activeTab === "laws" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Create Law Category */}
          <div className="bg-white p-6 rounded-2xl border border-[#dfe3ea] shadow-sm space-y-4">
            <h3 className="font-bold text-sm text-[#0e2038]">إضافة تشريع / قانون جديد</h3>
            <div className="flex gap-2">
              <Input
                value={newLawCatName}
                onChange={(e) => setNewLawCatName(e.target.value)}
                placeholder="اسم القانون (مثل: قانون العمل رقم 12 لسنة 2003)..."
                className="rounded-xl text-sm"
              />
              <Button
                onClick={async () => {
                  if (!newLawCatName.trim()) return;
                  await createLawCategory({ name: newLawCatName });
                  toast.success("تمت إضافة القانون");
                  setNewLawCatName("");
                  loadBooksAndLaws();
                }}
                className="bg-[#0e2038] text-[#b8975a] rounded-xl text-xs shrink-0"
              >
                إضافة
              </Button>
            </div>

            <div className="pt-2">
              <span className="text-xs font-semibold text-[#64748b] block mb-2">القوانين المتاحة:</span>
              <div className="flex flex-wrap gap-1.5">
                {lawCategories.map((c) => (
                  <span
                    key={c.id}
                    className="text-xs bg-[#f8fafc] border border-[#e2e8f0] px-3 py-1 rounded-xl text-[#334155]"
                  >
                    {c.name}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Add Article */}
          <div className="bg-white p-6 rounded-2xl border border-[#dfe3ea] shadow-sm space-y-4">
            <h3 className="font-bold text-sm text-[#0e2038]">إضافة مادة قانونية</h3>
            <form onSubmit={handleAddLawTextSubmit} className="space-y-3">
              <div className="space-y-1">
                <Label className="text-xs">اختر القانون *</Label>
                <Select
                  value={selectedLawCat ? String(selectedLawCat) : ""}
                  onValueChange={(val) => setSelectedLawCat(Number(val))}
                >
                  <SelectTrigger className="rounded-xl text-sm">
                    <SelectValue placeholder="اختر القانون..." />
                  </SelectTrigger>
                  <SelectContent className="max-h-56">
                    {lawCategories.map((c) => (
                      <SelectItem key={c.id} value={String(c.id)}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label className="text-xs">رقم المادة (مثل: 12 أو 12 مكرر) *</Label>
                <Input
                  required
                  value={articleNumber}
                  onChange={(e) => setArticleNumber(e.target.value)}
                  placeholder="رقم المادة..."
                  className="rounded-xl text-sm"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs">نص المادة *</Label>
                <Textarea
                  required
                  rows={4}
                  value={articleContent}
                  onChange={(e) => setArticleContent(e.target.value)}
                  placeholder="اكتب النص الكامل للمادة القانونية..."
                  className="rounded-xl text-sm resize-none"
                />
              </div>

              <Button
                type="submit"
                disabled={savingLawText}
                className="w-full bg-[#0e2038] text-[#b8975a] font-bold rounded-xl text-sm mt-2"
              >
                {savingLawText ? "جاري الحفظ..." : "حفظ المادة القانونية"}
              </Button>
            </form>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      <Dialog open={rejectModalOpen} onOpenChange={setRejectModalOpen}>
        <DialogContent className="max-w-md rounded-2xl" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-[#0e2038]">
              سبب رفض الطلب
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 pt-2">
            <Label className="text-xs font-semibold">اكتب سبب الرفض الموجه للمحامي:</Label>
            <Textarea
              rows={3}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="مثال: الصورة غير واضحة، يرجى إعادة رفع صورة واضحة للكارنيه..."
              className="rounded-xl text-sm resize-none"
            />
          </div>
          <DialogFooter className="gap-2 pt-3">
            <Button variant="outline" onClick={() => setRejectModalOpen(false)} className="rounded-xl text-sm">
              إلغاء
            </Button>
            <Button
              onClick={handleConfirmRejection}
              disabled={submittingAction}
              className="bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl text-sm"
            >
              {submittingAction ? "جاري الرفض..." : "تأكيد الرفض"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Upload App Template Modal */}
      <Dialog open={tmplModalOpen} onOpenChange={setTmplModalOpen}>
        <DialogContent className="max-w-md rounded-2xl" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-[#0e2038]">
              رفع قالب نظام معتمد (.docx)
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUploadAppTemplate} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">عنوان القالب *</Label>
              <Input
                required
                value={tmplTitle}
                onChange={(e) => setTmplTitle(e.target.value)}
                placeholder="مثال: إنذار رسمي على يد محضر"
                className="rounded-xl text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">ملف القالب (.docx) *</Label>
              <Input
                type="file"
                required
                accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={(e) => setTmplFile(e.target.files?.[0] || null)}
                className="rounded-xl text-sm cursor-pointer file:cursor-pointer"
              />
            </div>
            <DialogFooter className="gap-2 pt-3">
              <Button type="button" variant="outline" onClick={() => setTmplModalOpen(false)} className="rounded-xl text-sm">
                إلغاء
              </Button>
              <Button
                type="submit"
                disabled={uploadingTmpl}
                className="bg-[#0e2038] text-[#b8975a] font-bold rounded-xl text-sm"
              >
                {uploadingTmpl ? "جاري الرفع..." : "رفع واعتماد القالب"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
