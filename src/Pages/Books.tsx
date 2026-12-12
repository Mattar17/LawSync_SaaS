import { useState, useEffect, useMemo } from "react";
import useBooks from "@/hooks/useBooks";
import CategoryCard from "@/components/books/CategoryCard";
import BookCard from "@/components/books/BookCard";
import AddTile from "@/components/books/AddTile";
import CreateCategoryDialog from "@/components/books/CreateCategoryDialog";
import UploadBookDialog from "@/components/books/UploadBookDialog";
import EditBookDialog from "@/components/books/EditBookDialog";
import { Book } from "@/api/books";
import {
  getAllLawCategories,
  getLawTextsByCategory,
  LawCategory,
  LawText,
} from "@/api/laws";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  BookOpen,
  Scale,
  Search,
  ArrowRight,
  Download,
  ExternalLink,
  FileText,
  Bookmark,
  Gavel,
} from "lucide-react";
import { toast } from "sonner";

export default function BooksPage() {
  const [activeTab, setActiveTab] = useState<"books" | "laws">("books");

  // Books Hook
  const {
    categories,
    loadingCategories,
    creatingCategory,
    deletingCategoryId,

    selectedCategory,
    books,
    loadingBooks,
    uploadingBook,
    deletingBookId,
    updatingBookId,
    openingBookId,

    openCategory,
    closeCategory,

    handleCreateCategory,
    handleDeleteCategory,
    handleUploadBook,
    handleDeleteBook,
    handleUpdateBookInfo,
    handleOpenBook,
  } = useBooks();

  const [createCategoryOpen, setCreateCategoryOpen] = useState(false);
  const [uploadBookOpen, setUploadBookOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);

  // Laws State
  const [lawCategories, setLawCategories] = useState<LawCategory[]>([]);
  const [selectedLawCategory, setSelectedLawCategory] = useState<LawCategory | null>(null);
  const [lawTexts, setLawTexts] = useState<LawText[]>([]);
  const [loadingLaws, setLoadingLaws] = useState(false);
  const [lawSearchQuery, setLawSearchQuery] = useState("");

  useEffect(() => {
    getAllLawCategories()
      .then((res) => {
        if (res.success && res.data) setLawCategories(res.data);
      })
      .catch(() => {});
  }, []);

  const handleSelectLawCategory = async (cat: LawCategory) => {
    setSelectedLawCategory(cat);
    setLoadingLaws(true);
    try {
      const res = await getLawTextsByCategory(cat.id);
      if (res.success && res.data) {
        setLawTexts(res.data);
      }
    } catch {
      toast.error("فشل تحميل نصوص القانون");
    } finally {
      setLoadingLaws(false);
    }
  };

  const filteredLawTexts = useMemo(() => {
    if (!lawSearchQuery.trim()) return lawTexts;
    const q = lawSearchQuery.toLowerCase().trim();
    return lawTexts.filter(
      (t) =>
        t.article_number.toLowerCase().includes(q) ||
        t.content.toLowerCase().includes(q),
    );
  }, [lawTexts, lawSearchQuery]);

  return (
    <div className="dashboard-page p-6 max-w-7xl mx-auto space-y-6" dir="rtl">
      {/* Header */}
      <div className="bg-white p-6 rounded-2xl border border-[#dfe3ea] shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 text-[#b8975a] font-bold text-sm mb-1">
            <BookOpen className="size-4" />
            <span>المكتبة القانونية والتشريعات</span>
          </div>
          <h1 className="text-2xl font-black text-[#0e2038]">المكتبة القانونية</h1>
          <p className="text-sm text-[#7c879b] mt-1">
            تصفح أمهات الكتب القانونية، المراجع، وموسوعة القوانين والتشريعات المصرية المحدثة
          </p>
        </div>

        {/* Tab switchers */}
        <div className="flex items-center gap-2 bg-[#f1f5f9] p-1.5 rounded-2xl border border-[#e2e8f0]">
          <button
            onClick={() => {
              setActiveTab("books");
              setSelectedLawCategory(null);
            }}
            className={`flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === "books"
                ? "bg-white text-[#0e2038] shadow-sm"
                : "text-[#64748b] hover:text-[#0e2038]"
            }`}
          >
            <BookOpen className="size-4 text-[#b8975a]" />
            <span>الكتب والمراجع</span>
          </button>

          <button
            onClick={() => {
              setActiveTab("laws");
              closeCategory();
            }}
            className={`flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === "laws"
                ? "bg-white text-[#0e2038] shadow-sm"
                : "text-[#64748b] hover:text-[#0e2038]"
            }`}
          >
            <Scale className="size-4 text-[#b8975a]" />
            <span>موسوعة القوانين</span>
          </button>
        </div>
      </div>

      {/* BOOKS SECTION */}
      {activeTab === "books" && (
        <div className="space-y-6">
          {selectedCategory ? (
            <div>
              <div className="flex items-center gap-3 mb-6">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={closeCategory}
                  className="rounded-xl flex items-center gap-2 text-xs font-bold"
                >
                  <ArrowRight className="size-4" />
                  <span>العودة للأقسام</span>
                </Button>
                <h2 className="text-lg font-bold text-[#0e2038]">
                  قسم: {selectedCategory.name}
                </h2>
              </div>

              {loadingBooks ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-44 rounded-2xl" />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  <AddTile
                    label="رفع كتاب جديد"
                    onClick={() => setUploadBookOpen(true)}
                  />
                  {books.map((b) => (
                    <BookCard
                      key={b.id}
                      book={b}
                      onOpen={handleOpenBook}
                      onEdit={setEditingBook}
                      onDelete={handleDeleteBook}
                      isDeleting={deletingBookId === b.id}
                      isOpening={openingBookId === b.id}
                    />
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-[#0e2038]">
                  أقسام الكتب والمراجع ({categories.length})
                </h2>
              </div>

              {loadingCategories ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-32 rounded-2xl" />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  <AddTile
                    label="إضافة تصنيف جديد"
                    onClick={() => setCreateCategoryOpen(true)}
                  />
                  {categories.map((c) => (
                    <CategoryCard
                      key={c.id}
                      category={c}
                      onOpen={openCategory}
                      onDelete={handleDeleteCategory}
                      isDeleting={deletingCategoryId === c.id}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* LAWS ENCYCLOPEDIA SECTION */}
      {activeTab === "laws" && (
        <div className="space-y-6">
          {selectedLawCategory ? (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div className="flex items-center gap-3">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedLawCategory(null)}
                    className="rounded-xl flex items-center gap-2 text-xs font-bold"
                  >
                    <ArrowRight className="size-4" />
                    <span>العودة لقائمة القوانين</span>
                  </Button>
                  <h2 className="text-lg font-bold text-[#0e2038]">
                    {selectedLawCategory.name}
                  </h2>
                </div>

                <div className="relative w-full sm:w-80">
                  <Search className="absolute right-3 top-1/2 -translate-y-1/2 size-4 text-[#9ca3af]" />
                  <Input
                    value={lawSearchQuery}
                    onChange={(e) => setLawSearchQuery(e.target.value)}
                    placeholder="ابحث برقم المادة أو نصها..."
                    className="pr-10 bg-white border-[#e5e7eb] rounded-xl text-sm"
                  />
                </div>
              </div>

              {loadingLaws ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-32 rounded-2xl" />
                  ))}
                </div>
              ) : filteredLawTexts.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#dfe3ea] p-12 text-center text-[#7c879b]">
                  {lawSearchQuery
                    ? "لا توجد مواد تطابق البحث في هذا القانون."
                    : "لا توجد مواد قانونية مسجلة في هذا القسم بعد."}
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredLawTexts.map((text) => (
                    <div
                      key={text.id}
                      className="bg-white rounded-2xl border border-[#dfe3ea] p-5 shadow-sm space-y-2 hover:border-[#b8975a] transition"
                    >
                      <div className="flex items-center justify-between">
                        <Badge className="bg-[#f5eee1] text-[#b8975a] hover:bg-[#f5eee1] border-0 text-xs px-3 py-1 font-bold">
                          المادة: {text.article_number}
                        </Badge>
                      </div>
                      <p className="text-sm text-[#1e293b] leading-relaxed whitespace-pre-line pt-2">
                        {text.content}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-[#0e2038]">
                  موسوعة القوانين والتشريعات ({lawCategories.length})
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {lawCategories.map((cat) => (
                  <div
                    key={cat.id}
                    onClick={() => handleSelectLawCategory(cat)}
                    className="bg-white p-5 rounded-2xl border border-[#dfe3ea] hover:border-[#b8975a] hover:shadow-md transition cursor-pointer flex flex-col justify-between"
                  >
                    <div className="space-y-2">
                      <div className="size-10 rounded-xl bg-[#0e2038] text-[#b8975a] flex items-center justify-center">
                        <Gavel className="size-5" />
                      </div>
                      <h3 className="font-bold text-sm text-[#0e2038] line-clamp-2">
                        {cat.name}
                      </h3>
                    </div>
                    <div className="flex items-center justify-between pt-4 mt-2 border-t border-[#f1f5f9] text-xs font-bold text-[#b8975a]">
                      <span>تصفح المواد</span>
                      <ArrowRight className="size-3.5 rotate-180" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Dialogs */}
      <CreateCategoryDialog
        open={createCategoryOpen}
        onOpenChange={setCreateCategoryOpen}
        creating={creatingCategory}
        onCreate={handleCreateCategory}
      />
      <UploadBookDialog
        open={uploadBookOpen}
        onOpenChange={setUploadBookOpen}
        uploading={uploadingBook}
        categories={categories}
        defaultCategoryId={selectedCategory?.id}
        onUpload={handleUploadBook}
      />
      <EditBookDialog
        book={editingBook}
        categories={categories}
        onOpenChange={(open) => !open && setEditingBook(null)}
        updating={updatingBookId === editingBook?.id}
        onSave={handleUpdateBookInfo}
      />
    </div>
  );
}
