import type { TranslationKey } from "@/lib/i18n";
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
import "./NotebookCategoriesTab.css";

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
  t: (key: TranslationKey) => string;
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
    <TabsContent value="categories" className="nb-cat-tabs-content">
      <div className="nb-cat-grid">
        {/* Categories panel */}
        <NotebookPanel elevation={1}>
          <div className="nb-cat-panel-header">
            <div>
              <h2 className="nb-cat-panel-title">Categories</h2>
              <p className="nb-cat-panel-subtitle">Organize your income and expenses</p>
            </div>
            <div className="nb-cat-panel-actions">
              {/* View filter */}
              <div className="nb-cat-view-filter">
                {(["all", "expense", "income"] as const).map((v) => (
                  <button
                    key={v}
                    onClick={() => setCategoryViewType(v)}
                    className={
                      categoryViewType === v
                        ? "nb-cat-view-filter__btn nb-cat-view-filter__btn--active"
                        : "nb-cat-view-filter__btn nb-cat-view-filter__btn--inactive"
                    }
                  >
                    {v}
                  </button>
                ))}
              </div>
              <Dialog open={categoryDialogOpen} onOpenChange={setCategoryDialogOpen}>
                <DialogTrigger asChild>
                  <NotebookButton
                    onClick={() => setCategoryForm({ name: "", type: "expense" })}
                  >
                    <Plus className="icon-xs" />
                    Add
                  </NotebookButton>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>{t("budget.createCategory")}</DialogTitle>
                    <DialogDescription>Add a new category for income or expenses</DialogDescription>
                  </DialogHeader>
                  <div className="nb-cat-dialog-form">
                    <div className="nb-cat-dialog-field">
                      <Label>Category Type *</Label>
                      <div className="nb-cat-type-btns">
                        <NotebookButton
                          type="button"
                          variant={categoryForm.type === "expense" ? "default" : "outline"}
                          className="nb-cat-type-btn"
                          onClick={() => setCategoryForm({ ...categoryForm, type: "expense" })}
                        >
                          <ArrowDownRight className="icon-xs" />
                          Expense
                        </NotebookButton>
                        <NotebookButton
                          type="button"
                          variant={categoryForm.type === "income" ? "default" : "outline"}
                          className="nb-cat-type-btn"
                          onClick={() => setCategoryForm({ ...categoryForm, type: "income" })}
                        >
                          <ArrowUpRight className="icon-xs" />
                          Income
                        </NotebookButton>
                      </div>
                    </div>
                    <div className="nb-cat-dialog-field">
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
                      <p className="nb-cat-dialog-hint">{t("budget.pressEnterToCreate")}</p>
                    </div>
                    <NotebookButton
                      onClick={handleCreateCategory}
                      className="nb-cat-dialog-submit"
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
            <div className="nb-cat-empty">
              <Filter className="nb-cat-empty__icon icon-xl" />
              <p className="nb-cat-empty__text">
                {categoryViewType === "all" ? "No categories yet" : `No ${categoryViewType} categories yet`}
              </p>
            </div>
          ) : (
            <div className="nb-cat-list">
              {displayedCategories.map((category) => {
                const categorySubs = getCategorySubCategories(category.id);
                const categoryTransactions = transactions.filter((tx) => tx.categoryId === category.id);
                const categoryTotal = categoryTransactions.reduce((sum, tx) => sum + Math.abs(tx.amount), 0);
                const isExpanded = expandedCategory === category.id;

                return (
                  <div
                    key={category.id}
                    className="nb-cat-item"
                  >
                    <div
                      className="nb-cat-item__header"
                      onClick={() => setExpandedCategory(isExpanded ? null : category.id)}
                    >
                      <div className="nb-cat-item__info">
                        <div className="nb-cat-item__badges">
                          <span className="nb-cat-item__name">{category.name}</span>
                          <Badge
                            variant={category.type === "income" ? "default" : "secondary"}
                            className="nb-cat-item__badge"
                          >
                            {category.type === "income" ? "Income" : "Expense"}
                          </Badge>
                          <Badge variant="outline" className="nb-cat-item__badge">
                            {categorySubs.length} sub{categorySubs.length !== 1 ? "s" : ""}
                          </Badge>
                          {categoryTotal > 0 && (
                            <Badge variant="outline" className="nb-cat-item__badge">
                              {formatCurrency(categoryTotal)}
                            </Badge>
                          )}
                        </div>
                        <p className="nb-cat-item__txn-count">
                          {categoryTransactions.length}{" "}
                          {categoryTransactions.length === 1 ? "transaction" : "transactions"}
                        </p>
                      </div>
                      <div className="nb-cat-item__controls">
                        {categorySubs.length > 0 && (
                          <span className="nb-cat-item__chevron">
                            {isExpanded ? (
                              <ChevronDown className="icon-xs" />
                            ) : (
                              <ChevronRight className="icon-xs" />
                            )}
                          </span>
                        )}
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                            <NotebookButton variant="ghost" className="nb-cat-item__menu-btn">
                              <MoreVertical className="icon-xs" />
                            </NotebookButton>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() => {
                                setSubCategoryForm({ categoryId: category.id, name: "" });
                                setSubCategoryDialogOpen(true);
                              }}
                            >
                              <Plus className="icon-xs" />
                              Add Sub-Category
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => {
                                setDeleteTarget({ type: "category", id: category.id, name: category.name });
                                setDeleteDialogOpen(true);
                              }}
                              className="nb-cat-item__delete-option"
                            >
                              <Trash2 className="icon-xs" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>

                    {isExpanded && categorySubs.length > 0 && (
                      <div className="nb-cat-subs">
                        {categorySubs.map((sub) => {
                          const subTransactions = transactions.filter((tx) => tx.subCategoryId === sub.id);
                          const subTotal = subTransactions.reduce((sum, tx) => sum + Math.abs(tx.amount), 0);
                          return (
                            <div
                              key={sub.id}
                              className="nb-cat-sub-item"
                            >
                              <div className="nb-cat-sub-item__left">
                                <ChevronRight className="nb-cat-sub-item__chevron icon-2xs" />
                                <span className="nb-cat-sub-item__name">{sub.name}</span>
                                {subTotal > 0 && (
                                  <Badge variant="outline" className="badge-xs">
                                    {formatCurrency(subTotal)}
                                  </Badge>
                                )}
                              </div>
                              <NotebookButton
                                variant="ghost"
                                className="nb-cat-sub-item__delete-btn"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setDeleteTarget({ type: "subcategory", id: sub.id, name: sub.name });
                                  setDeleteDialogOpen(true);
                                }}
                              >
                                <Trash2 className="icon-2xs" />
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
          <div className="nb-cat-subcol-header">
            <div>
              <h2 className="nb-cat-panel-title">Sub-Categories</h2>
              <p className="nb-cat-panel-subtitle">Further organize expenses</p>
            </div>
            <Dialog open={subCategoryDialogOpen} onOpenChange={setSubCategoryDialogOpen}>
              <DialogTrigger asChild>
                <NotebookButton
                  onClick={() => setSubCategoryForm({ categoryId: categories[0]?.id || 0, name: "" })}
                  disabled={categories.length === 0}
                >
                  <Plus className="icon-xs" />
                  Add
                </NotebookButton>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{t("budget.createSubCategory")}</DialogTitle>
                  <DialogDescription>Add a sub-category under a category</DialogDescription>
                </DialogHeader>
                <div className="nb-cat-dialog-form">
                  <div className="nb-cat-dialog-field">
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
                  <div className="nb-cat-dialog-field">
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
                    <p className="nb-cat-dialog-hint">Press Enter to create quickly</p>
                  </div>
                  <NotebookButton
                    onClick={handleCreateSubCategory}
                    className="nb-cat-dialog-submit"
                    disabled={!subCategoryForm.name.trim() || !subCategoryForm.categoryId}
                  >
                    {t("budget.createSubCategory")}
                  </NotebookButton>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {subCategories.length === 0 ? (
            <div className="nb-cat-empty">
              <Filter className="nb-cat-empty__icon icon-xl" />
              <p className="nb-cat-empty__text">No sub-categories yet</p>
              {categories.length === 0 && (
                <p className="nb-cat-empty__hint">{t("budget.createCategoryFirst")}</p>
              )}
            </div>
          ) : (
            <div className="nb-cat-list">
              {subCategories.map((subCategory) => {
                const category = categories.find((c) => c.id === subCategory.categoryId);
                const subTransactions = transactions.filter((tx) => tx.subCategoryId === subCategory.id);
                const subTotal = subTransactions.reduce((sum, tx) => sum + Math.abs(tx.amount), 0);
                return (
                  <div
                    key={subCategory.id}
                    className="nb-subcat-item"
                  >
                    <div className="nb-subcat-item__info">
                      <p className="nb-subcat-item__name">{subCategory.name}</p>
                      <div className="nb-subcat-item__meta">
                        <Badge variant="outline" className="badge-xs">
                          {category?.name || "Unknown"}
                        </Badge>
                        {subTotal > 0 && (
                          <span className="nb-subcat-item__total">{formatCurrency(subTotal)}</span>
                        )}
                        <span className="nb-subcat-item__txn-count">
                          {subTransactions.length}{" "}
                          {subTransactions.length === 1 ? "transaction" : "transactions"}
                        </span>
                      </div>
                    </div>
                    <NotebookButton
                      variant="ghost"
                      className="nb-subcat-item__delete-btn"
                      onClick={() => {
                        setDeleteTarget({ type: "subcategory", id: subCategory.id, name: subCategory.name });
                        setDeleteDialogOpen(true);
                      }}
                    >
                      <Trash2 className="icon-xs" />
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
