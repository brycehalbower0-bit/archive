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
    <TabsContent value="categories" className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Categories Card */}
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <CardTitle>Categories</CardTitle>
                <CardDescription>Organize your income and expenses</CardDescription>
              </div>
              <Tabs
                value={categoryViewType}
                onValueChange={(v) => setCategoryViewType(v as "all" | "income" | "expense")}
                className="w-full sm:w-auto"
              >
                <TabsList className="grid w-full sm:w-auto grid-cols-3">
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
                    className="w-full sm:w-auto"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Category
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>{t("budget.createCategory")}</DialogTitle>
                    <DialogDescription>Add a new category for income or expenses</DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="space-y-2">
                      <Label htmlFor="category-type">Category Type *</Label>
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant={categoryForm.type === "expense" ? "default" : "outline"}
                          className="flex-1"
                          onClick={() => setCategoryForm({ ...categoryForm, type: "expense" })}
                        >
                          <ArrowDownRight className="h-4 w-4 mr-2" />
                          Expense
                        </Button>
                        <Button
                          type="button"
                          variant={categoryForm.type === "income" ? "default" : "outline"}
                          className="flex-1"
                          onClick={() => setCategoryForm({ ...categoryForm, type: "income" })}
                        >
                          <ArrowUpRight className="h-4 w-4 mr-2" />
                          Income
                        </Button>
                      </div>
                    </div>
                    <div className="space-y-2">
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
                      <p className="text-xs text-muted-foreground">{t("budget.pressEnterToCreate")}</p>
                    </div>
                    <Button onClick={handleCreateCategory} className="w-full" disabled={!categoryForm.name.trim()}>
                      {t("budget.createCategory")}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </CardHeader>
          <CardContent>
            {displayedCategories.length === 0 ? (
              <div className="text-center py-8 space-y-2">
                <Filter className="h-10 w-10 mx-auto text-muted-foreground/50" />
                <p className="text-sm text-muted-foreground">
                  {categoryViewType === "all" ? "No categories yet" : `No ${categoryViewType} categories yet`}
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {displayedCategories.map((category) => {
                  const categorySubs = getCategorySubCategories(category.id);
                  const categoryTransactions = transactions.filter((t) => t.categoryId === category.id);
                  const categoryTotal = categoryTransactions.reduce((sum, t) => sum + Math.abs(t.amount), 0);
                  const isExpanded = expandedCategory === category.id;

                  return (
                    <div key={category.id} className="border rounded-lg">
                      <div
                        className="flex items-center justify-between p-3 cursor-pointer hover:bg-muted/50 transition-colors"
                        onClick={() => setExpandedCategory(isExpanded ? null : category.id)}
                      >
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <p className="font-medium">{category.name}</p>
                            <Badge
                              variant={category.type === "income" ? "default" : "secondary"}
                              className="text-xs"
                            >
                              {category.type === "income" ? "Income" : "Expense"}
                            </Badge>
                            <Badge variant="secondary" className="text-xs">
                              {categorySubs.length} sub{categorySubs.length !== 1 ? "s" : ""}
                            </Badge>
                            {categoryTotal > 0 && (
                              <Badge variant="outline" className="text-xs">
                                {formatCurrency(categoryTotal)}
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">
                            {categoryTransactions.length}{" "}
                            {categoryTransactions.length === 1 ? "transaction" : "transactions"}
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          {categorySubs.length > 0 && (
                            <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                              {isExpanded ? (
                                <ChevronDown className="h-4 w-4" />
                              ) : (
                                <ChevronRight className="h-4 w-4" />
                              )}
                            </Button>
                          )}
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                              <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                                <MoreVertical className="h-4 w-4" />
                              </Button>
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
                        <div className="border-t bg-muted/30 p-2 space-y-1">
                          {categorySubs.map((sub) => {
                            const subTransactions = transactions.filter((t) => t.subCategoryId === sub.id);
                            const subTotal = subTransactions.reduce((sum, t) => sum + Math.abs(t.amount), 0);

                            return (
                              <div
                                key={sub.id}
                                className="flex items-center justify-between p-2 bg-background rounded text-sm"
                              >
                                <div className="flex items-center gap-2">
                                  <ChevronRight className="h-3 w-3 text-muted-foreground" />
                                  <span>{sub.name}</span>
                                  {subTotal > 0 && (
                                    <Badge variant="outline" className="text-xs">
                                      {formatCurrency(subTotal)}
                                    </Badge>
                                  )}
                                </div>
                                <Button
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
            <div className="flex items-center justify-between">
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
                    className="w-full sm:w-auto"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Sub-Category
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>{t("budget.createSubCategory")}</DialogTitle>
                    <DialogDescription>Add a sub-category under a category</DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="space-y-2">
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
                    <div className="space-y-2">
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
                      <p className="text-xs text-muted-foreground">Press Enter to create quickly</p>
                    </div>
                    <Button
                      onClick={handleCreateSubCategory}
                      className="w-full"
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
              <div className="text-center py-8 space-y-2">
                <Filter className="h-10 w-10 mx-auto text-muted-foreground/50" />
                <p className="text-sm text-muted-foreground">No sub-categories yet</p>
                {categories.length === 0 && (
                  <p className="text-xs text-muted-foreground">{t("budget.createCategoryFirst")}</p>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                {subCategories.map((subCategory) => {
                  const category = categories.find((c) => c.id === subCategory.categoryId);
                  const subTransactions = transactions.filter((t) => t.subCategoryId === subCategory.id);
                  const subTotal = subTransactions.reduce((sum, t) => sum + Math.abs(t.amount), 0);

                  return (
                    <div
                      key={subCategory.id}
                      className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="font-medium">{subCategory.name}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant="outline" className="text-xs">
                            {category?.name || "Unknown"}
                          </Badge>
                          {subTotal > 0 && (
                            <span className="text-xs text-muted-foreground">{formatCurrency(subTotal)}</span>
                          )}
                          <span className="text-xs text-muted-foreground">
                            {subTransactions.length} {subTransactions.length === 1 ? "transaction" : "transactions"}
                          </span>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 text-red-600"
                        onClick={() => {
                          setDeleteTarget({ type: "subcategory", id: subCategory.id, name: subCategory.name });
                          setDeleteDialogOpen(true);
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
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
