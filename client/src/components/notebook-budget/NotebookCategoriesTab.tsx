import { TabsContent } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Filter,
  Plus,
  Trash2,
  MoreVertical,
  ChevronDown,
  ChevronRight,
  ArrowDownRight,
  ArrowUpRight,
} from "lucide-react";
import { NotebookPanel, NotebookButton, NotebookInput } from "@/ui/notebook";
import type { Category, SubCategory, Transaction } from "@shared/schema";
import type { DeleteTarget } from "@/components/budget/DeleteConfirmDialog";

interface NotebookCategoriesTabProps {
  categories: Category[];
  subCategories: SubCategory[];
  transactions: Transaction[];
  displayedCategories: Category[];
  categoryViewType: "all" | "income" | "expense";
  setCategoryViewType: (v: "all" | "income" | "expense") => void;
  categoryDialogOpen: boolean;
  setCategoryDialogOpen: (open: boolean) => void;
  categoryForm: { name: string; type: "income" | "expense" };
  setCategoryForm: (form: { name: string; type: "income" | "expense" }) => void;
  subCategoryDialogOpen: boolean;
  setSubCategoryDialogOpen: (open: boolean) => void;
  subCategoryForm: { categoryId: number; name: string };
  setSubCategoryForm: (form: { categoryId: number; name: string }) => void;
  expandedCategory: number | null;
  setExpandedCategory: (id: number | null) => void;
  setDeleteTarget: (target: DeleteTarget | null) => void;
  setDeleteDialogOpen: (open: boolean) => void;
  handleCreateCategory: () => void;
  handleCreateSubCategory: () => void;
  getCategorySubCategories: (categoryId: number) => SubCategory[];
  formatCurrency: (amount: number) => string;
  t: (key: string) => string;
}

export function NotebookCategoriesTab({
  categories,
  subCategories,
  transactions,
  displayedCategories,
  categoryViewType,
  setCategoryViewType,
  categoryDialogOpen,
  setCategoryDialogOpen,
  categoryForm,
  setCategoryForm,
  subCategoryDialogOpen,
  setSubCategoryDialogOpen,
  subCategoryForm,
  setSubCategoryForm,
  expandedCategory,
  setExpandedCategory,
  setDeleteTarget,
  setDeleteDialogOpen,
  handleCreateCategory,
  handleCreateSubCategory,
  getCategorySubCategories,
  formatCurrency,
  t,
}: NotebookCategoriesTabProps) {
  return (
    <TabsContent value="categories" className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Categories panel */}
        <NotebookPanel elevation={1}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-xl font-bold text-[var(--nb-ink)]">Categories</h2>
              <p className="text-sm text-[var(--nb-ink-muted)]">Organize your income and expenses</p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {/* View filter */}
              <div className="flex rounded-md border border-[var(--nb-border)] overflow-hidden text-xs">
                {(["all", "expense", "income"] as const).map((v) => (
                  <button
                    key={v}
                    onClick={() => setCategoryViewType(v)}
                    className={`px-2 py-1 capitalize transition-colors ${
                      categoryViewType === v
                        ? "bg-[var(--nb-accent)] text-[var(--nb-ink)] font-semibold"
                        : "bg-[var(--nb-surface)] text-[var(--nb-ink-muted)] hover:bg-[var(--nb-accent)]/40"
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
              <Dialog open={categoryDialogOpen} onOpenChange={setCategoryDialogOpen}>
                <DialogTrigger asChild>
                  <NotebookButton
                    size="sm"
                    onClick={() => setCategoryForm({ name: "", type: "expense" })}
                  >
                    <Plus className="h-4 w-4 mr-1" />
                    Add
                  </NotebookButton>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>{t("budget.createCategory")}</DialogTitle>
                    <DialogDescription>Add a new category for income or expenses</DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="space-y-2">
                      <Label>Category Type *</Label>
                      <div className="flex gap-2">
                        <NotebookButton
                          type="button"
                          variant={categoryForm.type === "expense" ? "default" : "outline"}
                          className="flex-1"
                          onClick={() => setCategoryForm({ ...categoryForm, type: "expense" })}
                        >
                          <ArrowDownRight className="h-4 w-4 mr-2" />
                          Expense
                        </NotebookButton>
                        <NotebookButton
                          type="button"
                          variant={categoryForm.type === "income" ? "default" : "outline"}
                          className="flex-1"
                          onClick={() => setCategoryForm({ ...categoryForm, type: "income" })}
                        >
                          <ArrowUpRight className="h-4 w-4 mr-2" />
                          Income
                        </NotebookButton>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="nb-category-name">Category Name *</Label>
                      <NotebookInput
                        id="nb-category-name"
                        value={categoryForm.name}
                        onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                        placeholder={t("budget.categoryNamePlaceholder")}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && categoryForm.name.trim()) handleCreateCategory();
                        }}
                      />
                      <p className="text-xs text-[var(--nb-ink-muted)]">{t("budget.pressEnterToCreate")}</p>
                    </div>
                    <NotebookButton
                      onClick={handleCreateCategory}
                      className="w-full"
                      disabled={!categoryForm.name.trim()}
                    >
                      {t("budget.createCategory")}
                    </NotebookButton>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>

          {displayedCategories.length === 0 ? (
            <div className="text-center py-8 space-y-2">
              <Filter className="h-10 w-10 mx-auto text-[var(--nb-ink-muted)]/50" />
              <p className="text-sm text-[var(--nb-ink-muted)]">
                {categoryViewType === "all" ? "No categories yet" : `No ${categoryViewType} categories yet`}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {displayedCategories.map((category) => {
                const categorySubs = getCategorySubCategories(category.id);
                const categoryTransactions = transactions.filter((tx) => tx.categoryId === category.id);
                const categoryTotal = categoryTransactions.reduce((sum, tx) => sum + Math.abs(tx.amount), 0);
                const isExpanded = expandedCategory === category.id;

                return (
                  <div
                    key={category.id}
                    className="border border-[var(--nb-border)] rounded-md bg-[var(--nb-surface)]"
                  >
                    <div
                      className="flex items-center justify-between p-3 cursor-pointer hover:bg-[var(--nb-accent)]/20 transition-colors rounded-md"
                      onClick={() => setExpandedCategory(isExpanded ? null : category.id)}
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium text-[var(--nb-ink)]">{category.name}</span>
                          <Badge
                            variant={category.type === "income" ? "default" : "secondary"}
                            className="text-xs"
                          >
                            {category.type === "income" ? "Income" : "Expense"}
                          </Badge>
                          <Badge variant="outline" className="text-xs">
                            {categorySubs.length} sub{categorySubs.length !== 1 ? "s" : ""}
                          </Badge>
                          {categoryTotal > 0 && (
                            <Badge variant="outline" className="text-xs">
                              {formatCurrency(categoryTotal)}
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-[var(--nb-ink-muted)] mt-1">
                          {categoryTransactions.length}{" "}
                          {categoryTransactions.length === 1 ? "transaction" : "transactions"}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        {categorySubs.length > 0 && (
                          <span className="text-[var(--nb-ink-muted)]">
                            {isExpanded ? (
                              <ChevronDown className="h-4 w-4" />
                            ) : (
                              <ChevronRight className="h-4 w-4" />
                            )}
                          </span>
                        )}
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                            <NotebookButton variant="ghost" size="sm" className="h-7 w-7 p-0">
                              <MoreVertical className="h-4 w-4" />
                            </NotebookButton>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() => {
                                setSubCategoryForm({ categoryId: category.id, name: "" });
                                setSubCategoryDialogOpen(true);
                              }}
                            >
                              <Plus className="h-4 w-4 mr-2" />
                              Add Sub-Category
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => {
                                setDeleteTarget({ type: "category", id: category.id, name: category.name });
                                setDeleteDialogOpen(true);
                              }}
                              className="text-red-600"
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>

                    {isExpanded && categorySubs.length > 0 && (
                      <div className="border-t border-[var(--nb-border)] bg-[var(--nb-accent)]/10 p-2 space-y-1 rounded-b-md">
                        {categorySubs.map((sub) => {
                          const subTransactions = transactions.filter((tx) => tx.subCategoryId === sub.id);
                          const subTotal = subTransactions.reduce((sum, tx) => sum + Math.abs(tx.amount), 0);
                          return (
                            <div
                              key={sub.id}
                              className="flex items-center justify-between p-2 bg-[var(--nb-surface)] rounded text-sm border border-[var(--nb-border)]"
                            >
                              <div className="flex items-center gap-2">
                                <ChevronRight className="h-3 w-3 text-[var(--nb-ink-muted)]" />
                                <span className="text-[var(--nb-ink)]">{sub.name}</span>
                                {subTotal > 0 && (
                                  <Badge variant="outline" className="text-xs">
                                    {formatCurrency(subTotal)}
                                  </Badge>
                                )}
                              </div>
                              <NotebookButton
                                variant="ghost"
                                size="sm"
                                className="h-6 w-6 p-0 text-red-600"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setDeleteTarget({ type: "subcategory", id: sub.id, name: sub.name });
                                  setDeleteDialogOpen(true);
                                }}
                              >
                                <Trash2 className="h-3 w-3" />
                              </NotebookButton>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </NotebookPanel>

        {/* Sub-categories panel */}
        <NotebookPanel elevation={1}>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-xl font-bold text-[var(--nb-ink)]">Sub-Categories</h2>
              <p className="text-sm text-[var(--nb-ink-muted)]">Further organize expenses</p>
            </div>
            <Dialog open={subCategoryDialogOpen} onOpenChange={setSubCategoryDialogOpen}>
              <DialogTrigger asChild>
                <NotebookButton
                  size="sm"
                  onClick={() => setSubCategoryForm({ categoryId: categories[0]?.id || 0, name: "" })}
                  disabled={categories.length === 0}
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Add
                </NotebookButton>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{t("budget.createSubCategory")}</DialogTitle>
                  <DialogDescription>Add a sub-category under a category</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="nb-subcategory-category">Parent Category *</Label>
                    <Select
                      value={subCategoryForm.categoryId.toString()}
                      onValueChange={(value) =>
                        setSubCategoryForm({ ...subCategoryForm, categoryId: parseInt(value) })
                      }
                    >
                      <SelectTrigger id="nb-subcategory-category">
                        <SelectValue placeholder={t("budget.selectCategory")} />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map((cat) => (
                          <SelectItem key={cat.id} value={cat.id.toString()}>
                            {cat.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="nb-subcategory-name">Sub-Category Name *</Label>
                    <NotebookInput
                      id="nb-subcategory-name"
                      value={subCategoryForm.name}
                      onChange={(e) => setSubCategoryForm({ ...subCategoryForm, name: e.target.value })}
                      placeholder={t("budget.subCategoryNamePlaceholder")}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && subCategoryForm.name.trim() && subCategoryForm.categoryId) {
                          handleCreateSubCategory();
                        }
                      }}
                    />
                    <p className="text-xs text-[var(--nb-ink-muted)]">Press Enter to create quickly</p>
                  </div>
                  <NotebookButton
                    onClick={handleCreateSubCategory}
                    className="w-full"
                    disabled={!subCategoryForm.name.trim() || !subCategoryForm.categoryId}
                  >
                    {t("budget.createSubCategory")}
                  </NotebookButton>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {subCategories.length === 0 ? (
            <div className="text-center py-8 space-y-2">
              <Filter className="h-10 w-10 mx-auto text-[var(--nb-ink-muted)]/50" />
              <p className="text-sm text-[var(--nb-ink-muted)]">No sub-categories yet</p>
              {categories.length === 0 && (
                <p className="text-xs text-[var(--nb-ink-muted)]">{t("budget.createCategoryFirst")}</p>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              {subCategories.map((subCategory) => {
                const category = categories.find((c) => c.id === subCategory.categoryId);
                const subTransactions = transactions.filter((tx) => tx.subCategoryId === subCategory.id);
                const subTotal = subTransactions.reduce((sum, tx) => sum + Math.abs(tx.amount), 0);
                return (
                  <div
                    key={subCategory.id}
                    className="flex items-center justify-between p-3 border border-[var(--nb-border)] rounded-md bg-[var(--nb-surface)] hover:bg-[var(--nb-accent)]/20 transition-colors"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-[var(--nb-ink)]">{subCategory.name}</p>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <Badge variant="outline" className="text-xs">
                          {category?.name || "Unknown"}
                        </Badge>
                        {subTotal > 0 && (
                          <span className="text-xs text-[var(--nb-ink-muted)]">{formatCurrency(subTotal)}</span>
                        )}
                        <span className="text-xs text-[var(--nb-ink-muted)]">
                          {subTransactions.length}{" "}
                          {subTransactions.length === 1 ? "transaction" : "transactions"}
                        </span>
                      </div>
                    </div>
                    <NotebookButton
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0 text-red-600"
                      onClick={() => {
                        setDeleteTarget({ type: "subcategory", id: subCategory.id, name: subCategory.name });
                        setDeleteDialogOpen(true);
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </NotebookButton>
                  </div>
                );
              })}
            </div>
          )}
        </NotebookPanel>
      </div>
    </TabsContent>
  );
}
