import "./CategoriesTab.css";
import type { TranslationKey } from "@/lib/i18n";
import { TabsContent, Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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
import type { Category, SubCategory, Transaction } from "@shared/schema";
import type { DeleteTarget } from "./DeleteConfirmDialog";

interface CategoriesTabProps {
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

export function CategoriesTab({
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
}: CategoriesTabProps) {
  return (
    <TabsContent value="categories" className="categories-tab">
      <div className="categories-tab__grid">
        {/* Categories Card */}
        <Card>
          <CardHeader>
            <div className="categories-tab__header-row">
              <div>
                <CardTitle>Categories</CardTitle>
                <CardDescription>Organize your income and expenses</CardDescription>
              </div>
              <Tabs
                value={categoryViewType}
                onValueChange={(v) => setCategoryViewType(v as "all" | "income" | "expense")}
                className="categories-tab__type-tabs"
              >
                <TabsList className="categories-tab__type-list">
                  <TabsTrigger value="all">All</TabsTrigger>
                  <TabsTrigger value="expense">Expense</TabsTrigger>
                  <TabsTrigger value="income">Income</TabsTrigger>
                </TabsList>
              </Tabs>
              <Dialog open={categoryDialogOpen} onOpenChange={setCategoryDialogOpen}>
                <DialogTrigger asChild>
                  <Button
                    size="sm"
                    onClick={() => setCategoryForm({ name: "", type: "expense" })}
                    className="categories-tab__add-btn"
                  >
                    <Plus className="icon-xs" />
                    Add Category
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>{t("budget.createCategory")}</DialogTitle>
                    <DialogDescription>Add a new category for income or expenses</DialogDescription>
                  </DialogHeader>
                  <div className="categories-tab__dialog-form">
                    <div className="categories-tab__field">
                      <Label htmlFor="category-type">Category Type *</Label>
                      <div className="categories-tab__type-buttons">
                        <Button
                          type="button"
                          variant={categoryForm.type === "expense" ? "default" : "outline"}
                          className="categories-tab__type-btn"
                          onClick={() => setCategoryForm({ ...categoryForm, type: "expense" })}
                        >
                          <ArrowDownRight className="icon-xs" />
                          Expense
                        </Button>
                        <Button
                          type="button"
                          variant={categoryForm.type === "income" ? "default" : "outline"}
                          className="categories-tab__type-btn"
                          onClick={() => setCategoryForm({ ...categoryForm, type: "income" })}
                        >
                          <ArrowUpRight className="icon-xs" />
                          Income
                        </Button>
                      </div>
                    </div>
                    <div className="categories-tab__field">
                      <Label htmlFor="category-name">Category Name *</Label>
                      <Input
                        id="category-name"
                        value={categoryForm.name}
                        onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                        placeholder={t("budget.categoryNamePlaceholder")}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && categoryForm.name.trim()) {
                            handleCreateCategory();
                          }
                        }}
                      />
                      <p className="categories-tab__hint">{t("budget.pressEnterToCreate")}</p>
                    </div>
                    <Button onClick={handleCreateCategory} className="categories-tab__submit-btn" disabled={!categoryForm.name.trim()}>
                      {t("budget.createCategory")}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </CardHeader>
          <CardContent>
            {displayedCategories.length === 0 ? (
              <div className="categories-tab__empty">
                <Filter className="categories-tab__empty-icon" />
                <p className="categories-tab__empty-text">
                  {categoryViewType === "all" ? "No categories yet" : `No ${categoryViewType} categories yet`}
                </p>
              </div>
            ) : (
              <div className="categories-tab__list">
                {displayedCategories.map((category) => {
                  const categorySubs = getCategorySubCategories(category.id);
                  const categoryTransactions = transactions.filter((t) => t.categoryId === category.id);
                  const categoryTotal = categoryTransactions.reduce((sum, t) => sum + Math.abs(t.amount), 0);
                  const isExpanded = expandedCategory === category.id;

                  return (
                    <div key={category.id} className="categories-tab__category-item">
                      <div
                        className="categories-tab__category-row"
                        onClick={() => setExpandedCategory(isExpanded ? null : category.id)}
                      >
                        <div className="categories-tab__category-info">
                          <div className="categories-tab__category-badges">
                            <p className="categories-tab__category-name">{category.name}</p>
                            <Badge
                              variant={category.type === "income" ? "default" : "secondary"}
                            >
                              {category.type === "income" ? "Income" : "Expense"}
                            </Badge>
                            <Badge variant="secondary">
                              {categorySubs.length} sub{categorySubs.length !== 1 ? "s" : ""}
                            </Badge>
                            {categoryTotal > 0 && (
                              <Badge variant="outline">
                                {formatCurrency(categoryTotal)}
                              </Badge>
                            )}
                          </div>
                          <p className="categories-tab__category-meta">
                            {categoryTransactions.length}{" "}
                            {categoryTransactions.length === 1 ? "transaction" : "transactions"}
                          </p>
                        </div>
                        <div className="categories-tab__category-actions">
                          {categorySubs.length > 0 && (
                            <Button variant="ghost" size="sm" className="categories-tab__icon-btn">
                              {isExpanded ? (
                                <ChevronDown className="icon-xs" />
                              ) : (
                                <ChevronRight className="icon-xs" />
                              )}
                            </Button>
                          )}
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                              <Button variant="ghost" size="sm" className="categories-tab__icon-btn">
                                <MoreVertical className="icon-xs" />
                              </Button>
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
                                className="categories-tab__delete-item"
                              >
                                <Trash2 className="icon-xs" />
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </div>

                      {isExpanded && categorySubs.length > 0 && (
                        <div className="categories-tab__subs-panel">
                          {categorySubs.map((sub) => {
                            const subTransactions = transactions.filter((t) => t.subCategoryId === sub.id);
                            const subTotal = subTransactions.reduce((sum, t) => sum + Math.abs(t.amount), 0);

                            return (
                              <div
                                key={sub.id}
                                className="categories-tab__sub-row"
                              >
                                <div className="categories-tab__sub-info">
                                  <ChevronRight className="categories-tab__sub-chevron" />
                                  <span>{sub.name}</span>
                                  {subTotal > 0 && (
                                    <Badge variant="outline">
                                      {formatCurrency(subTotal)}
                                    </Badge>
                                  )}
                                </div>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="categories-tab__sub-delete-btn"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setDeleteTarget({ type: "subcategory", id: sub.id, name: sub.name });
                                    setDeleteDialogOpen(true);
                                  }}
                                >
                                  <Trash2 className="icon-2xs" />
                                </Button>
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
          </CardContent>
        </Card>

        {/* Sub-Categories Card */}
        <Card>
          <CardHeader>
            <div className="categories-tab__header-row--simple">
              <div>
                <CardTitle>Sub-Categories</CardTitle>
                <CardDescription>Further organize expenses</CardDescription>
              </div>
              <Dialog open={subCategoryDialogOpen} onOpenChange={setSubCategoryDialogOpen}>
                <DialogTrigger asChild>
                  <Button
                    size="sm"
                    onClick={() => {
                      setSubCategoryForm({ categoryId: categories[0]?.id || 0, name: "" });
                    }}
                    disabled={categories.length === 0}
                    className="categories-tab__add-btn"
                  >
                    <Plus className="icon-xs" />
                    Add Sub-Category
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>{t("budget.createSubCategory")}</DialogTitle>
                    <DialogDescription>Add a sub-category under a category</DialogDescription>
                  </DialogHeader>
                  <div className="categories-tab__dialog-form">
                    <div className="categories-tab__field">
                      <Label htmlFor="subcategory-category">Parent Category *</Label>
                      <Select
                        value={subCategoryForm.categoryId.toString()}
                        onValueChange={(value) =>
                          setSubCategoryForm({ ...subCategoryForm, categoryId: parseInt(value) })
                        }
                      >
                        <SelectTrigger id="subcategory-category">
                          <SelectValue placeholder={t("budget.selectCategory")} />
                        </SelectTrigger>
                        <SelectContent>
                          {categories.map((category) => (
                            <SelectItem key={category.id} value={category.id.toString()}>
                              {category.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="categories-tab__field">
                      <Label htmlFor="subcategory-name">Sub-Category Name *</Label>
                      <Input
                        id="subcategory-name"
                        value={subCategoryForm.name}
                        onChange={(e) => setSubCategoryForm({ ...subCategoryForm, name: e.target.value })}
                        placeholder={t("budget.subCategoryNamePlaceholder")}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && subCategoryForm.name.trim() && subCategoryForm.categoryId) {
                            handleCreateSubCategory();
                          }
                        }}
                      />
                      <p className="categories-tab__hint">Press Enter to create quickly</p>
                    </div>
                    <Button
                      onClick={handleCreateSubCategory}
                      className="categories-tab__submit-btn"
                      disabled={!subCategoryForm.name.trim() || !subCategoryForm.categoryId}
                    >
                      {t("budget.createSubCategory")}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </CardHeader>
          <CardContent>
            {subCategories.length === 0 ? (
              <div className="categories-tab__empty">
                <Filter className="categories-tab__empty-icon" />
                <p className="categories-tab__empty-text">No sub-categories yet</p>
                {categories.length === 0 && (
                  <p className="categories-tab__hint">{t("budget.createCategoryFirst")}</p>
                )}
              </div>
            ) : (
              <div className="categories-tab__list">
                {subCategories.map((subCategory) => {
                  const category = categories.find((c) => c.id === subCategory.categoryId);
                  const subTransactions = transactions.filter((t) => t.subCategoryId === subCategory.id);
                  const subTotal = subTransactions.reduce((sum, t) => sum + Math.abs(t.amount), 0);

                  return (
                    <div
                      key={subCategory.id}
                      className="categories-tab__subcat-item"
                    >
                      <div className="categories-tab__subcat-body">
                        <p className="categories-tab__subcat-name">{subCategory.name}</p>
                        <div className="categories-tab__subcat-meta">
                          <Badge variant="outline">
                            {category?.name || "Unknown"}
                          </Badge>
                          {subTotal > 0 && (
                            <span className="categories-tab__subcat-detail">{formatCurrency(subTotal)}</span>
                          )}
                          <span className="categories-tab__subcat-detail">
                            {subTransactions.length} {subTransactions.length === 1 ? "transaction" : "transactions"}
                          </span>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="categories-tab__subcat-delete-btn"
                        onClick={() => {
                          setDeleteTarget({ type: "subcategory", id: subCategory.id, name: subCategory.name });
                          setDeleteDialogOpen(true);
                        }}
                      >
                        <Trash2 className="icon-xs" />
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </TabsContent>
  );
}
