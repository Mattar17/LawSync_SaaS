import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useUserStore } from "@/zustandStore/userStore";
import {
  getOfficeClients,
  createClient,
  updateClient,
  deleteClient,
  uploadClientDocuments,
  Client,
  CreateClientInput,
  EGYPTIAN_GOVERNORATES,
  CLIENT_TYPES,
  CLIENT_STATUSES,
  EgyptianGovernorate,
  ClientStatus,
} from "@/api/clients";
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Users,
  UserPlus,
  Search,
  Phone,
  CreditCard,
  MapPin,
  Briefcase,
  FileText,
  Trash2,
  Edit3,
  ExternalLink,
  UploadCloud,
  FileCheck,
} from "lucide-react";
import { toast } from "sonner";

export default function ClientsPage() {
  const navigate = useNavigate();
  const currentOffice = useUserStore((state) => state.currentOffice);

  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  // Create / Edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [formData, setFormData] = useState<CreateClientInput>({
    name: "",
    phone_number: "",
    national_id: "",
    client_type: "فرد",
    governorate: "القاهرة",
    address: "",
    job: "",
    client_state: "نشط",
    notes: "",
  });
  const [saving, setSaving] = useState(false);

  // Delete modal state
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [clientToDelete, setClientToDelete] = useState<Client | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Document upload modal state
  const [docModalOpen, setDocModalOpen] = useState(false);
  const [selectedClientForUpload, setSelectedClientForUpload] = useState<Client | null>(null);
  const [nationalIdFile, setNationalIdFile] = useState<File | null>(null);
  const [passportFile, setPassportFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const fetchClients = async () => {
    if (!currentOffice?.id) return;
    setLoading(true);
    try {
      const res = await getOfficeClients(currentOffice.id);
      if (res.success && res.data) {
        setClients(res.data);
      } else {
        toast.error(res.message || "فشل تحميل بيانات الموكلين");
      }
    } catch {
      toast.error("حدث خطأ أثناء تحميل بيانات الموكلين");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClients();
  }, [currentOffice?.id]);

  const filteredClients = useMemo(() => {
    return clients.filter((c) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        c.name.toLowerCase().includes(q) ||
        (c.phone_number && c.phone_number.includes(q)) ||
        (c.national_id && c.national_id.includes(q)) ||
        (c.address && c.address.toLowerCase().includes(q));

      const matchesStatus =
        statusFilter === "all" || c.client_state === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [clients, searchQuery, statusFilter]);

  const handleOpenCreate = () => {
    setEditingClient(null);
    setFormData({
      name: "",
      phone_number: "",
      national_id: "",
      client_type: "فرد",
      governorate: "القاهرة",
      address: "",
      job: "",
      client_state: "نشط",
      notes: "",
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (client: Client) => {
    setEditingClient(client);
    setFormData({
      name: client.name,
      phone_number: client.phone_number || "",
      national_id: client.national_id || "",
      client_type: client.client_type || "فرد",
      governorate: (client.governorate as EgyptianGovernorate) || "القاهرة",
      address: client.address || "",
      job: client.job || "",
      client_state: client.client_state || "نشط",
      notes: client.notes || "",
    });
    setModalOpen(true);
  };

  const handleSaveClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentOffice?.id) return;
    if (!formData.name.trim()) {
      toast.error("يرجى إدخال اسم الموكل");
      return;
    }

    setSaving(true);
    try {
      if (editingClient) {
        const res = await updateClient(currentOffice.id, editingClient.id, formData);
        if (res.success) {
          toast.success("تم تحديث بيانات الموكل بنجاح");
          setModalOpen(false);
          fetchClients();
        } else {
          toast.error(res.message || "فشل تحديث بيانات الموكل");
        }
      } else {
        const res = await createClient(currentOffice.id, formData);
        if (res.success) {
          toast.success("تمت إضافة الموكل بنجاح");
          setModalOpen(false);
          fetchClients();
        } else {
          toast.error(res.message || "فشل إضافة الموكل");
        }
      }
    } catch {
      toast.error("حدث خطأ أثناء حفظ بيانات الموكل");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteClient = async () => {
    if (!currentOffice?.id || !clientToDelete) return;
    setDeleting(true);
    try {
      const res = await deleteClient(currentOffice.id, clientToDelete.id);
      if (res.success) {
        toast.success("تم حذف الموكل بنجاح");
        setDeleteDialogOpen(false);
        setClientToDelete(null);
        fetchClients();
      } else {
        toast.error(res.message || "فشل حذف الموكل");
      }
    } catch {
      toast.error("حدث خطأ أثناء حذف الموكل");
    } finally {
      setDeleting(false);
    }
  };

  const handleUploadDocuments = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentOffice?.id || !selectedClientForUpload) return;
    if (!nationalIdFile && !passportFile) {
      toast.error("يرجى اختيار ملف واحد على الأقل للرفع");
      return;
    }

    setUploading(true);
    try {
      const fd = new FormData();
      if (nationalIdFile) fd.append("national_id", nationalIdFile);
      if (passportFile) fd.append("passport", passportFile);

      const res = await uploadClientDocuments(currentOffice.id, selectedClientForUpload.id, fd);
      if (res.success) {
        toast.success("تم رفع وثائق الموكل بنجاح");
        setDocModalOpen(false);
        setNationalIdFile(null);
        setPassportFile(null);
        fetchClients();
      } else {
        toast.error(res.message || "فشل رفع الوثائق");
      }
    } catch {
      toast.error("حدث خطأ أثناء رفع الوثائق");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div dir="rtl" className="dashboard-page p-6 max-w-7xl mx-auto space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl border border-[#dfe3ea] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-[#b8975a] font-bold text-sm mb-1">
            <Users className="size-4" />
            <span>إدارة الموكلين</span>
          </div>
          <h1 className="text-2xl font-black text-[#0e2038]">دليل الموكلين</h1>
          <p className="text-sm text-[#7c879b] mt-1">
            إدارة موكلي المكتب، بيانات الاتصال، الوثائق الرسمية، ومتابعة قضاياهم
          </p>
        </div>
        <Button
          onClick={handleOpenCreate}
          className="bg-[#0e2038] hover:bg-[#1a365d] text-[#b8975a] hover:text-white flex items-center gap-2 rounded-xl px-5 py-2.5 font-bold shadow-md transition"
        >
          <UserPlus className="size-4" />
          <span>إضافة موكل جديد</span>
        </Button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-white p-4 rounded-xl border border-[#dfe3ea]">
        <div className="relative w-full sm:w-96">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 size-4 text-[#9ca3af]" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="البحث بالاسم، الهاتف، الرقم القومي، أو العنوان..."
            className="pr-10 bg-[#f9fafb] border-[#e5e7eb] rounded-xl text-sm"
          />
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-xs font-semibold text-[#64748b]">الحالة:</span>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-36 bg-[#f9fafb] rounded-xl border-[#e5e7eb] text-sm font-medium">
              <SelectValue placeholder="الحالة" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">الكل ({clients.length})</SelectItem>
              <SelectItem value="نشط">نشط</SelectItem>
              <SelectItem value="متوقف">متوقف</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Clients Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="bg-white p-5 rounded-2xl border border-[#dfe3ea] space-y-3">
              <Skeleton className="h-6 w-3/4 rounded-lg" />
              <Skeleton className="h-4 w-1/2 rounded-lg" />
              <Skeleton className="h-4 w-2/3 rounded-lg" />
              <div className="flex justify-between pt-3 border-t">
                <Skeleton className="h-8 w-20 rounded-lg" />
                <Skeleton className="h-8 w-20 rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredClients.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#dfe3ea] p-12 text-center flex flex-col items-center justify-center">
          <div className="size-16 rounded-full bg-[#f5eee1] flex items-center justify-center text-[#b8975a] mb-4">
            <Users className="size-8" />
          </div>
          <h3 className="text-lg font-bold text-[#0e2038]">لا يوجد موكلين مسجلين</h3>
          <p className="text-sm text-[#7c879b] mt-1 max-w-md">
            {searchQuery
              ? "لم يتم العثور على أي موكل يطابق معايير البحث الحالية."
              : "لم تقم بإضافة أي موكلين إلى مكتبك بعد. ابدأ بإضافة أول موكل الآن."}
          </p>
          {!searchQuery && (
            <Button
              onClick={handleOpenCreate}
              className="mt-5 bg-[#0e2038] text-[#b8975a] hover:bg-[#1a365d] rounded-xl"
            >
              <UserPlus className="size-4 ml-2" />
              إضافة موكل الآن
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredClients.map((client) => (
            <div
              key={client.id}
              className="bg-white rounded-2xl border border-[#dfe3ea] hover:border-[#b8975a] transition-all duration-200 shadow-sm hover:shadow-md p-5 flex flex-col justify-between"
            >
              <div>
                {/* Card Header */}
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div>
                    <h3 className="text-base font-bold text-[#0e2038] hover:text-[#b8975a] transition line-clamp-1">
                      {client.name}
                    </h3>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs bg-[#f1f5f9] text-[#475569] px-2 py-0.5 rounded-md font-medium">
                        {client.client_type || "فرد"}
                      </span>
                      {client.governorate && (
                        <span className="text-xs text-[#64748b] flex items-center gap-1">
                          <MapPin className="size-3 text-[#94a3b8]" />
                          {client.governorate}
                        </span>
                      )}
                    </div>
                  </div>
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

                {/* Details */}
                <div className="space-y-2 py-3 border-y border-[#f1f5f9] text-xs text-[#475569]">
                  {client.phone_number && (
                    <div className="flex items-center justify-between">
                      <span className="text-[#94a3b8] flex items-center gap-1.5">
                        <Phone className="size-3.5" />
                        الهاتف:
                      </span>
                      <a
                        href={`tel:${client.phone_number}`}
                        className="font-semibold text-[#0e2038] hover:underline dir-ltr text-right"
                      >
                        {client.phone_number}
                      </a>
                    </div>
                  )}

                  {client.national_id && (
                    <div className="flex items-center justify-between">
                      <span className="text-[#94a3b8] flex items-center gap-1.5">
                        <CreditCard className="size-3.5" />
                        الرقم القومي:
                      </span>
                      <span className="font-mono font-medium text-[#1e293b]">
                        {client.national_id}
                      </span>
                    </div>
                  )}

                  {client.address && (
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[#94a3b8] flex items-center gap-1.5 shrink-0">
                        <MapPin className="size-3.5" />
                        العنوان:
                      </span>
                      <span className="truncate text-left max-w-[200px]" title={client.address}>
                        {client.address}
                      </span>
                    </div>
                  )}

                  {/* Documents status */}
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[#94a3b8] flex items-center gap-1.5">
                      <FileCheck className="size-3.5" />
                      الوثائق:
                    </span>
                    <span className="text-xs font-medium text-[#0e2038]">
                      {client.national_id_path || client.passport_path ? (
                        <span className="text-[#16a34a] bg-[#f0fdf4] px-2 py-0.5 rounded">
                          مرفقة
                        </span>
                      ) : (
                        <span className="text-[#94a3b8]">غير مرفوعة</span>
                      )}
                    </span>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-between gap-2 pt-4 mt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate(`/dashboard/clients/${client.id}`)}
                  className="rounded-xl text-xs font-bold text-[#0e2038] border-[#e2e8f0] hover:bg-[#f8fafc] flex-1 flex items-center justify-center gap-1.5"
                >
                  <ExternalLink className="size-3.5" />
                  <span>عرض التفاصيل</span>
                </Button>

                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    setSelectedClientForUpload(client);
                    setDocModalOpen(true);
                  }}
                  title="رفع الوثائق"
                  className="rounded-xl text-[#0e2038] hover:bg-[#f1f5f9] size-8"
                >
                  <UploadCloud className="size-4 text-[#2563eb]" />
                </Button>

                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleOpenEdit(client)}
                  title="تعديل"
                  className="rounded-xl text-[#0e2038] hover:bg-[#f1f5f9] size-8"
                >
                  <Edit3 className="size-4" />
                </Button>

                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    setClientToDelete(client);
                    setDeleteDialogOpen(true);
                  }}
                  title="حذف"
                  className="rounded-xl text-[#ef4444] hover:bg-[#fee2e2] size-8"
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Client Dialog */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-[#0e2038]">
              {editingClient ? "تعديل بيانات الموكل" : "إضافة موكل جديد"}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSaveClient} className="space-y-4 pt-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5 sm:col-span-2">
                <Label className="text-xs font-semibold text-[#1e293b]">
                  اسم الموكل بالكامل <span className="text-red-500">*</span>
                </Label>
                <Input
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="مثال: أحمد محمد علي"
                  className="rounded-xl text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-[#1e293b]">رقم الهاتف</Label>
                <Input
                  value={formData.phone_number || ""}
                  onChange={(e) => setFormData({ ...formData, phone_number: e.target.value })}
                  placeholder="010XXXXXXXX"
                  className="rounded-xl text-sm text-left dir-ltr"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-[#1e293b]">الرقم القومي (14 رقم)</Label>
                <Input
                  value={formData.national_id || ""}
                  onChange={(e) => setFormData({ ...formData, national_id: e.target.value })}
                  placeholder="29XXXXXXXXXXXX"
                  maxLength={14}
                  className="rounded-xl text-sm font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-[#1e293b]">نوع الموكل</Label>
                <Select
                  value={formData.client_type || "فرد"}
                  onValueChange={(val) => setFormData({ ...formData, client_type: val })}
                >
                  <SelectTrigger className="rounded-xl text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CLIENT_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-[#1e293b]">المحافظة</Label>
                <Select
                  value={formData.governorate || "القاهرة"}
                  onValueChange={(val) =>
                    setFormData({ ...formData, governorate: val as EgyptianGovernorate })
                  }
                >
                  <SelectTrigger className="rounded-xl text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="max-h-56">
                    {EGYPTIAN_GOVERNORATES.map((g) => (
                      <SelectItem key={g} value={g}>
                        {g}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label className="text-xs font-semibold text-[#1e293b]">العنوان بالتفصيل</Label>
                <Input
                  value={formData.address || ""}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="مثال: 15 شارع النصر، المعادي، القاهرة"
                  className="rounded-xl text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-[#1e293b]">المهنة / الوظيفة</Label>
                <Input
                  value={formData.job || ""}
                  onChange={(e) => setFormData({ ...formData, job: e.target.value })}
                  placeholder="مثال: محاسب قانوني"
                  className="rounded-xl text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-[#1e293b]">حالة الموكل</Label>
                <Select
                  value={formData.client_state || "نشط"}
                  onValueChange={(val) =>
                    setFormData({ ...formData, client_state: val as ClientStatus })
                  }
                >
                  <SelectTrigger className="rounded-xl text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CLIENT_STATUSES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label className="text-xs font-semibold text-[#1e293b]">ملاحظات إضافية</Label>
                <Textarea
                  value={formData.notes || ""}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="أي تفاصيل أو ملاحظات خاصة بالموكل..."
                  rows={3}
                  className="rounded-xl text-sm resize-none"
                />
              </div>
            </div>

            <DialogFooter className="gap-2 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
                className="rounded-xl text-sm"
              >
                إلغاء
              </Button>
              <Button
                type="submit"
                disabled={saving}
                className="bg-[#0e2038] hover:bg-[#1a365d] text-[#b8975a] font-bold rounded-xl text-sm"
              >
                {saving ? "جاري الحفظ..." : editingClient ? "تحديث الموكل" : "إضافة الموكل"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Alert */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent className="rounded-2xl" dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-lg font-bold text-[#0e2038]">
              هل أنت متأكد من حذف الموكل؟
            </AlertDialogTitle>
            <AlertDialogDescription className="text-sm text-[#64748b]">
              سيتم حذف بيانات الموكل "{clientToDelete?.name}" نهائياً من المكتب. لا يمكن التراجع عن هذا الإجراء.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel className="rounded-xl text-sm">إلغاء</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteClient}
              disabled={deleting}
              className="bg-[#ef4444] hover:bg-[#dc2626] text-white rounded-xl text-sm font-bold"
            >
              {deleting ? "جاري الحذف..." : "تأكيد الحذف"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Document Upload Dialog */}
      <Dialog open={docModalOpen} onOpenChange={setDocModalOpen}>
        <DialogContent className="max-w-md rounded-2xl" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-[#0e2038]">
              رفع وثائق الموكل: {selectedClientForUpload?.name}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUploadDocuments} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-[#1e293b]">صورة بطاقة الرقم القومي</Label>
              <Input
                type="file"
                accept="image/*,application/pdf"
                onChange={(e) => setNationalIdFile(e.target.files?.[0] || null)}
                className="rounded-xl text-sm cursor-pointer file:cursor-pointer"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-[#1e293b]">صورة جواز السفر (اختياري)</Label>
              <Input
                type="file"
                accept="image/*,application/pdf"
                onChange={(e) => setPassportFile(e.target.files?.[0] || null)}
                className="rounded-xl text-sm cursor-pointer file:cursor-pointer"
              />
            </div>
            <DialogFooter className="gap-2 pt-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDocModalOpen(false)}
                className="rounded-xl text-sm"
              >
                إلغاء
              </Button>
              <Button
                type="submit"
                disabled={uploading}
                className="bg-[#0e2038] hover:bg-[#1a365d] text-[#b8975a] font-bold rounded-xl text-sm"
              >
                {uploading ? "جاري الرفع..." : "رفع الوثائق"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
