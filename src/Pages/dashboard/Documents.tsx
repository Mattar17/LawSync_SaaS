import { useState, useEffect, useMemo } from "react";
import {
  getAllTemplates,
  createTemplate,
  deleteTemplate,
  generateDocument,
  LegalTemplate,
} from "@/api/templates";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  FileText,
  FilePlus,
  Search,
  Sparkles,
  Download,
  Eye,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Layers,
  Building,
  Calendar,
  User,
  Trash2,
  RefreshCw,
  FolderOpen,
  Globe,
  Upload,
} from "lucide-react";
import { toast } from "sonner";

export default function DocumentsPage() {
  const [activeTab, setActiveTab] = useState<"app" | "personal">("app");
  const [templates, setTemplates] = useState<LegalTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  // Create Custom Template Modal
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [docFile, setDocFile] = useState<File | null>(null);
  const [creatingTemplate, setCreatingTemplate] = useState(false);

  // Stepper Generation Wizard
  const [wizardOpen, setWizardOpen] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  const [selectedTemplate, setSelectedTemplate] = useState<LegalTemplate | null>(null);
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [generating, setGenerating] = useState(false);

  // Generated Result
  const [previewHtml, setPreviewHtml] = useState<string>("");
  const [generatedDocxBase64, setGeneratedDocxBase64] = useState<string>("");
  const [generatedDocxUrl, setGeneratedDocxUrl] = useState<string>("");

  const fetchData = async () => {
    setLoading(true);
    try {
      const tmplData = await getAllTemplates();
      setTemplates(tmplData || []);
    } catch {
      toast.error("فشل تحميل النماذج القانونية");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filteredTemplates = useMemo(() => {
    return templates.filter((t) => {
      const isApp = t.is_app_template ?? (t.template_type === "app");
      const matchTab = activeTab === "app" ? isApp : !isApp;
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        t.title.toLowerCase().includes(q) ||
        (t.category && typeof t.category === "string" && t.category.toLowerCase().includes(q));
      return matchTab && matchSearch;
    });
  }, [templates, activeTab, searchQuery]);

  // Extract placeholder keys
  const getPlaceholderKeys = (t: LegalTemplate | null): string[] => {
    if (!t || !t.placeholders) return [];
    return t.placeholders
      .map((p) => (typeof p === "string" ? p : p.key))
      .filter(Boolean);
  };

  // Start Generation Wizard for a template
  const handleStartGeneration = (t: LegalTemplate) => {
    setSelectedTemplate(t);
    setStep(1);

    // Initialize form keys
    const initialValues: Record<string, string> = {};
    const keys = getPlaceholderKeys(t);
    keys.forEach((k) => {
      initialValues[k] = "";
    });
    setFormValues(initialValues);
    setPreviewHtml("");
    setGeneratedDocxBase64("");
    setGeneratedDocxUrl("");
    setWizardOpen(true);
  };

  // Generate Document (Word)
  const handleGenerate = async () => {
    if (!selectedTemplate) return;
    setGenerating(true);
    try {
      const res = await generateDocument(selectedTemplate.id, formValues);
      if (res.success) {
        setGeneratedDocxUrl(res.docxUrl || res.signedUrl || res.publicUrl || "");
        setGeneratedDocxBase64(res.docxBase64 || "");
        setPreviewHtml(res.html || "");
        setStep(2);
        toast.success("تم توليد مستند Word بنجاح!");
      } else {
        toast.error(res.message || "فشل توليد المستند");
      }
    } catch {
      toast.error("حدث خطأ أثناء توليد المستند");
    } finally {
      setGenerating(false);
    }
  };

  // Create new custom Word template
  const handleCreateTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      toast.error("يرجى إدخال عنوان القالب");
      return;
    }
    if (!docFile) {
      toast.error("يرجى اختيار ملف Word (.docx)");
      return;
    }

    setCreatingTemplate(true);
    try {
      const fd = new FormData();
      fd.append("title", newTitle);
      fd.append("file", docFile);

      const res = await createTemplate(fd);
      if (res.success) {
        toast.success("تم رفع القالب واستخراج الحقول بنجاح!");
        setCreateModalOpen(false);
        setNewTitle("");
        setDocFile(null);
        fetchData();
      } else {
        toast.error(res.message || "فشل رفع القالب");
      }
    } catch {
      toast.error("حدث خطأ أثناء رفع القالب");
    } finally {
      setCreatingTemplate(false);
    }
  };

  // Delete Template
  const handleDeleteTemplate = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("هل أنت متأكد من حذف هذا القالب؟")) return;
    try {
      const res = await deleteTemplate(id);
      if (res.success) {
        toast.success("تم حذف القالب");
        fetchData();
      } else {
        toast.error(res.message || "فشل حذف القالب");
      }
    } catch {
      toast.error("حدث خطأ أثناء حذف القالب");
    }
  };

  // Download Base64 helper
  const downloadBase64 = (base64Data: string, filename: string) => {
    const a = document.createElement("a");
    a.href = base64Data;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div dir="rtl" className="dashboard-page p-6 max-w-7xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl border border-[#dfe3ea] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-[#b8975a] font-bold text-sm mb-1">
            <FileText className="size-4" />
            <span>النماذج والصيغ القانونية</span>
          </div>
          <h1 className="text-2xl font-black text-[#0e2038]">المستندات والنماذج</h1>
          <p className="text-sm text-[#7c879b] mt-1">
            توليد المستندات، الدعاوى، والإعلانات القضائية بضغطة زر وتصديرها بصيغة Word (.docx)
          </p>
        </div>
        <Button
          onClick={() => setCreateModalOpen(true)}
          className="bg-[#0e2038] hover:bg-[#1a365d] text-[#b8975a] hover:text-white flex items-center gap-2 rounded-xl px-5 py-2.5 font-bold shadow-md transition"
        >
          <FilePlus className="size-4" />
          <span>إضافة قالب مخصص (Word)</span>
        </Button>
      </div>

      {/* Tabs and Search */}
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
        <div className="flex items-center gap-2 bg-[#f1f5f9] p-1.5 rounded-2xl border border-[#e2e8f0]">
          <button
            onClick={() => setActiveTab("app")}
            className={`flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === "app"
                ? "bg-white text-[#0e2038] shadow-sm"
                : "text-[#64748b] hover:text-[#0e2038]"
            }`}
          >
            <Globe className="size-4 text-[#b8975a]" />
            <span>قوالب النظام العامة</span>
          </button>
          <button
            onClick={() => setActiveTab("personal")}
            className={`flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === "personal"
                ? "bg-white text-[#0e2038] shadow-sm"
                : "text-[#64748b] hover:text-[#0e2038]"
            }`}
          >
            <FolderOpen className="size-4 text-[#b8975a]" />
            <span>قوالبي الخاصة</span>
          </button>
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 size-4 text-[#9ca3af]" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="البحث في القوالب..."
            className="pr-10 bg-white border-[#e5e7eb] rounded-xl text-sm"
          />
        </div>
      </div>

      {/* Templates Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="bg-white p-5 rounded-2xl border border-[#dfe3ea] space-y-3">
              <Skeleton className="h-6 w-3/4 rounded-lg" />
              <Skeleton className="h-4 w-1/2 rounded-lg" />
              <Skeleton className="h-10 w-full rounded-xl mt-4" />
            </div>
          ))}
        </div>
      ) : filteredTemplates.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#dfe3ea] p-12 text-center flex flex-col items-center justify-center">
          <div className="size-16 rounded-full bg-[#f5eee1] flex items-center justify-center text-[#b8975a] mb-4">
            <FileText className="size-8" />
          </div>
          <h3 className="text-lg font-bold text-[#0e2038]">
            {activeTab === "app" ? "لا توجد قوالب نظام عامة حالياً" : "لم تقم برفع أي قوالب خاصة بعد"}
          </h3>
          <p className="text-sm text-[#7c879b] mt-1 max-w-md">
            {activeTab === "personal"
              ? "يمكنك رفع قوالب مكتبك بصيغة Word (.docx) وسيقوم النظام باستخراج الحقول والمتغيرات تلقائياً لتوليدها لاحقاً."
              : "ستظهر هنا النماذج الرسمية المعتمدة فور إضافتها."}
          </p>
          {activeTab === "personal" && (
            <Button
              onClick={() => setCreateModalOpen(true)}
              className="mt-5 bg-[#0e2038] text-[#b8975a] rounded-xl"
            >
              <FilePlus className="size-4 ml-2" />
              رفع أول قالب لمكتبك
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredTemplates.map((t) => {
            const placeholders = getPlaceholderKeys(t);
            return (
              <div
                key={t.id}
                className="bg-white rounded-2xl border border-[#dfe3ea] hover:border-[#b8975a] transition shadow-sm hover:shadow-md p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h3 className="text-base font-bold text-[#0e2038] line-clamp-1">{t.title}</h3>
                    <Badge className="bg-[#f5eee1] text-[#b8975a] hover:bg-[#f5eee1] border-0 text-xs shrink-0">
                      {t.is_app_template ? "معتمد" : "خاص"}
                    </Badge>
                  </div>

                  <p className="text-xs text-[#64748b] mb-4">
                    عدد الحقول المتغيرة: <span className="font-bold text-[#0e2038]">{placeholders.length}</span> حقول
                  </p>

                  {/* Placeholder tags preview */}
                  <div className="flex flex-wrap gap-1.5 mb-4 max-h-20 overflow-hidden">
                    {placeholders.slice(0, 4).map((k) => (
                      <span
                        key={k}
                        className="text-[11px] bg-[#f8fafc] text-[#475569] border border-[#e2e8f0] px-2 py-0.5 rounded-md"
                      >
                        {k}
                      </span>
                    ))}
                    {placeholders.length > 4 && (
                      <span className="text-[11px] text-[#94a3b8] px-1 py-0.5">
                        +{placeholders.length - 4} أخرى
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-[#f1f5f9]">
                  <Button
                    onClick={() => handleStartGeneration(t)}
                    className="flex-1 bg-[#0e2038] hover:bg-[#1a365d] text-[#b8975a] font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 py-2.5"
                  >
                    <Sparkles className="size-3.5" />
                    <span>بدء تعبئة وتوليد المستند</span>
                  </Button>

                  {!t.is_app_template && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={(e) => handleDeleteTemplate(t.id, e)}
                      title="حذف القالب"
                      className="size-9 rounded-xl text-red-500 hover:bg-red-50"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Generation Wizard Modal */}
      <Dialog open={wizardOpen} onOpenChange={setWizardOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-xl font-black text-[#0e2038] flex items-center gap-2">
              <Sparkles className="size-5 text-[#b8975a]" />
              <span>توليد مستند: {selectedTemplate?.title}</span>
            </DialogTitle>
          </DialogHeader>

          {/* Stepper Indicator */}
          <div className="flex items-center justify-between py-3 border-y border-[#f1f5f9] text-xs">
            <div
              className={`flex items-center gap-1.5 font-bold ${
                step >= 1 ? "text-[#b8975a]" : "text-[#94a3b8]"
              }`}
            >
              <span className="size-5 rounded-full bg-[#f5eee1] text-[#b8975a] flex items-center justify-center text-[10px]">
                1
              </span>
              <span>تعبئة المتغيرات</span>
            </div>
            <div className="h-0.5 flex-1 mx-2 bg-[#f1f5f9]" />
            <div
              className={`flex items-center gap-1.5 font-bold ${
                step >= 2 ? "text-[#b8975a]" : "text-[#94a3b8]"
              }`}
            >
              <span className="size-5 rounded-full bg-[#f5eee1] text-[#b8975a] flex items-center justify-center text-[10px]">
                2
              </span>
              <span>المعاينة والتحميل</span>
            </div>
          </div>

          {/* Step 1: Manual Form Inputs */}
          {step === 1 && (
            <div className="space-y-4 py-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-[#0e2038]">تعبئة المتغيرات والحقول:</h4>
                <span className="text-xs text-[#64748b]">
                  {Object.keys(formValues).length} حقول مطلوبة
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[50vh] overflow-y-auto px-1">
                {Object.keys(formValues).map((key) => (
                  <div key={key} className="space-y-1">
                    <Label className="text-xs font-bold text-[#1e293b]">
                      {key.replace(/_/g, " ")}
                    </Label>
                    <Input
                      value={formValues[key] || ""}
                      onChange={(e) => setFormValues({ ...formValues, [key]: e.target.value })}
                      placeholder={`أدخل ${key.replace(/_/g, " ")}...`}
                      className="rounded-xl text-sm"
                    />
                  </div>
                ))}
              </div>

              <DialogFooter className="gap-2 pt-4">
                <Button variant="outline" onClick={() => setWizardOpen(false)} className="rounded-xl">
                  إلغاء
                </Button>
                <Button
                  onClick={handleGenerate}
                  disabled={generating}
                  className="bg-[#0e2038] text-[#b8975a] font-bold rounded-xl flex items-center gap-2"
                >
                  {generating ? (
                    <>
                      <RefreshCw className="size-4 animate-spin ml-2" />
                      <span>جاري توليد ملف Word...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="size-4 ml-2" />
                      <span>توليد مستند Word (.docx)</span>
                    </>
                  )}
                </Button>
              </DialogFooter>
            </div>
          )}

          {/* Step 2: Final Download & Preview */}
          {step === 2 && (
            <div className="space-y-5 py-3">
              <div className="p-4 bg-[#f0fdf4] border border-[#bbf7d0] rounded-2xl flex items-center gap-3">
                <CheckCircle2 className="size-6 text-[#16a34a] shrink-0" />
                <div>
                  <h4 className="font-bold text-sm text-[#166534]">تم توليد مستند Word بنجاح!</h4>
                  <p className="text-xs text-[#15803d]">
                    المستند جاهز الآن للتحميل بصيغة Word (.docx) لتعديله أو طباعته مباشرة.
                  </p>
                </div>
              </div>

              {/* Word Preview & Download Options */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-[#0e2038]">خيارات المستند المولد:</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {generatedDocxUrl ? (
                    <a
                      href={`https://view.officeapps.live.com/op/view.aspx?src=${encodeURIComponent(generatedDocxUrl)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="bg-[#0e2038] hover:bg-[#1a365d] text-[#b8975a] hover:text-white rounded-xl py-3 px-4 flex items-center justify-center gap-2 font-bold text-center shadow-sm transition text-sm"
                    >
                      <Eye className="size-4" />
                      <span>معاينة المستند</span>
                    </a>
                  ) : null}

                  {generatedDocxBase64 ? (
                    <Button
                      onClick={() =>
                        downloadBase64(generatedDocxBase64, `${selectedTemplate?.title || "مستند"}.docx`)
                      }
                      className="bg-[#2563eb] hover:bg-[#1d4ed8] text-white rounded-xl py-3 px-4 flex items-center justify-center gap-2 font-bold shadow-sm"
                    >
                      <Download className="size-4" />
                      <span>تحميل ملف Word (.docx)</span>
                    </Button>
                  ) : generatedDocxUrl ? (
                    <a
                      href={generatedDocxUrl}
                      download={`${selectedTemplate?.title || "مستند"}.docx`}
                      target="_blank"
                      rel="noreferrer"
                      className="bg-[#2563eb] hover:bg-[#1d4ed8] text-white rounded-xl py-3 px-4 flex items-center justify-center gap-2 font-bold text-center shadow-sm text-sm"
                    >
                      <Download className="size-4" />
                      <span>تحميل ملف Word (.docx)</span>
                    </a>
                  ) : null}
                </div>
              </div>

              {/* Live Preview Frame */}
              {previewHtml && (
                <div className="space-y-2">
                  <span className="text-xs font-bold text-[#0e2038]">معاينة المستند:</span>
                  <div
                    className="max-h-64 overflow-y-auto p-4 bg-white border border-[#e2e8f0] rounded-xl text-xs"
                    dangerouslySetInnerHTML={{ __html: previewHtml }}
                  />
                </div>
              )}

              <DialogFooter className="pt-2">
                <Button
                  onClick={() => setWizardOpen(false)}
                  className="bg-[#0e2038] text-[#b8975a] rounded-xl font-bold w-full"
                >
                  إغلاق
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Upload Custom Template Dialog */}
      <Dialog open={createModalOpen} onOpenChange={setCreateModalOpen}>
        <DialogContent className="max-w-md rounded-2xl" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-[#0e2038] flex items-center gap-2">
              <Upload className="size-5 text-[#b8975a]" />
              <span>رفع قالب قانوني جديد (Word)</span>
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleCreateTemplate} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-[#1e293b]">عنوان القالب *</Label>
              <Input
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="مثال: صحيفة دعوى إثبات قرابة"
                className="rounded-xl text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-[#1e293b]">ملف القالب بصيغة .docx *</Label>
              <Input
                type="file"
                required
                accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                className="rounded-xl text-sm cursor-pointer file:cursor-pointer"
              />
              <p className="text-[11px] text-[#94a3b8] mt-1">
                ضع المتغيرات داخل الملف بين أقواس مثل: &#123;&#123;اسم_الموكل&#125;&#125; أو &#123;&#123;رقم_الدعوى&#125;&#125; وسيقوم الذكاء الاصطناعي باستخراجها تلقائياً.
              </p>
            </div>

            <DialogFooter className="gap-2 pt-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateModalOpen(false)}
                className="rounded-xl text-sm"
              >
                إلغاء
              </Button>
              <Button
                type="submit"
                disabled={creatingTemplate}
                className="bg-[#0e2038] hover:bg-[#1a365d] text-[#b8975a] font-bold rounded-xl text-sm"
              >
                {creatingTemplate ? "جاري الرفع والتحليل..." : "رفع واستخراج الحقول"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
