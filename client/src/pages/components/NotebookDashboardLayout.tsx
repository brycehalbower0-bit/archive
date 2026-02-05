import { useState, useMemo, useRef, useEffect } from "react";
import { useLocation } from "wouter";
import { useItems, useDeleteItem, useUpdateItem } from "@/hooks/use-items";
import { type Item } from "@shared/schema";
import { ItemFormModal } from "@/components/ItemFormModal";
import { usePreferences } from "@/contexts/PreferencesContext";
import { cn } from "@/lib/utils";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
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
  AlertDialogTitle 
} from "@/components/ui/alert-dialog";
import { 
  Plus, 
  Search, 
  Trash2, 
  Package, 
  Tag as TagIcon, 
  LayoutGrid,
  Loader2,
  ArrowUpDown,
  Pencil,
  X,
  ExternalLink,
  ArrowLeft
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import {
  NotebookPage,
  NotebookPanel,
  NotebookCard,
  NotebookButton,
  NotebookBadge,
  NotebookInput,
} from "@/ui/notebook";

type SortOption = "name-asc" | "name-desc" | "quantity-asc" | "quantity-desc" | "id-asc" | "id-desc" | "newest" | "oldest";

interface InlineEditProps {
  value: string;
  onSave: (value: string) => void;
  className?: string;
  type?: "text" | "number";
  placeholder?: string;
}

function InlineEdit({ value, onSave, className = "", type = "text", placeholder }: InlineEditProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(value);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  useEffect(() => {
    setEditValue(value);
  }, [value]);

  const handleSave = () => {
    if (editValue !== value) {
      onSave(editValue);
    }
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSave();
    } else if (e.key === "Escape") {
      setEditValue(value);
      setIsEditing(false);
    }
  };

  if (isEditing) {
    return (
      <NotebookInput
        ref={inputRef}
        type={type}
        value={editValue}
        onChange={(e) => setEditValue(e.target.value)}
        onBlur={handleSave}
        onKeyDown={handleKeyDown}
        className={cn("h-7 px-2 py-1 text-sm", className)}
        placeholder={placeholder}
      />
    );
  }

  return (
    <div 
      className={cn("group/edit relative cursor-pointer rounded px-1 -mx-1 hover:bg-[var(--nb-surface-2)]/50 transition-colors", className)}
      onClick={() => setIsEditing(true)}
    >
      <span className="text-[var(--nb-ink)]">{value || <span className="text-[var(--nb-ink-muted)] italic">{placeholder}</span>}</span>
      <Pencil className="absolute right-0 top-1/2 -translate-y-1/2 h-3 w-3 opacity-0 group-hover/edit:opacity-50 transition-opacity text-[var(--nb-ink-muted)]" />
    </div>
  );
}

interface TagManagerProps {
  tags: string[];
  allTags: string[];
  onAddTag: (tag: string) => void;
  onRemoveTag: (tag: string) => void;
  quickEditMode: boolean;
}

function TagManager({ tags, allTags, onAddTag, onRemoveTag, quickEditMode }: TagManagerProps) {
  const availableTags = allTags.filter(t => !tags.includes(t));

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {tags.map((tag: string) => (
        <NotebookBadge 
          key={tag} 
          variant="outline"
          className={cn(
            "rounded-md px-2 py-0.5 text-xs font-medium",
            quickEditMode && "cursor-pointer hover:bg-red-600/20 hover:border-red-600/50 hover:text-red-600 transition-colors"
          )}
          onClick={quickEditMode ? () => onRemoveTag(tag) : undefined}
        >
          {tag}
          {quickEditMode && <X className="ml-1 h-3 w-3" />}
        </NotebookBadge>
      ))}
      {quickEditMode && availableTags.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <NotebookButton variant="outline" className="h-6 w-6 p-0 rounded-md">
              <Plus className="h-3 w-3" />
            </NotebookButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="max-h-48 overflow-y-auto bg-[var(--nb-surface)] border-[var(--nb-border)]">
            {availableTags.map(tag => (
              <DropdownMenuItem 
                key={tag} 
                onClick={() => onAddTag(tag)}
                className="cursor-pointer text-sm text-[var(--nb-ink)]"
              >
                {tag}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}

export function NotebookDashboardLayout() {
  const [, navigate] = useLocation();
  const { t } = usePreferences();
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("newest");
  const [quickEditMode, setQuickEditMode] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<Item | null>(null);
  
  const { data: items, isLoading, isError } = useItems(search);
  const deleteItem = useDeleteItem();
  const updateItem = useUpdateItem();

  const allTags = useMemo(() => {
    if (!items) return [];
    const tagSet = new Set<string>();
    items.forEach(item => {
      item.tags?.forEach((tag: string) => tagSet.add(tag));
    });
    return Array.from(tagSet).sort();
  }, [items]);

  const sortedItems = useMemo(() => {
    if (!items) return [];
    const sorted = [...items];
    switch (sortBy) {
      case "name-asc":
        return sorted.sort((a, b) => a.name.localeCompare(b.name));
      case "name-desc":
        return sorted.sort((a, b) => b.name.localeCompare(a.name));
      case "quantity-asc":
        return sorted.sort((a, b) => a.quantity - b.quantity);
      case "quantity-desc":
        return sorted.sort((a, b) => b.quantity - a.quantity);
      case "id-asc":
        return sorted.sort((a, b) => a.userAssignedId.localeCompare(b.userAssignedId));
      case "id-desc":
        return sorted.sort((a, b) => b.userAssignedId.localeCompare(a.userAssignedId));
      case "newest":
        return sorted.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      case "oldest":
        return sorted.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      default:
        return sorted;
    }
  }, [items, sortBy]);

  const totalItems = items?.length || 0;
  const totalQuantity = items?.reduce((acc, item) => acc + item.quantity, 0) || 0;
  const totalTags = allTags.length;

  const handleDeleteClick = (item: Item) => {
    setSelectedItem(item);
    setIsDeleteDialogOpen(true);
  };

  const handleConfirmDelete = () => {
    if (selectedItem) {
      deleteItem.mutate(selectedItem.id);
      setIsDeleteDialogOpen(false);
      setSelectedItem(null);
    }
  };

  const handleCreate = () => {
    setSelectedItem(null);
    setIsModalOpen(true);
  };

  const handleInlineUpdate = (id: number, field: string, value: string | number | string[]) => {
    updateItem.mutate({ id, [field]: value });
  };

  const handleAddTag = (itemId: number, currentTags: string[], newTag: string) => {
    const updatedTags = [...currentTags, newTag];
    handleInlineUpdate(itemId, "tags", updatedTags);
  };

  const handleRemoveTag = (itemId: number, currentTags: string[], tagToRemove: string) => {
    const updatedTags = currentTags.filter(t => t !== tagToRemove);
    handleInlineUpdate(itemId, "tags", updatedTags);
  };

  return (
    <NotebookPage>
      <div className="min-h-screen p-6 sm:p-12">
        <div className="max-w-7xl mx-auto space-y-8">
          {/* Header */}
          <NotebookPanel elevation={2}>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <NotebookButton variant="outline" onClick={() => navigate("/")} className="h-9 w-9 p-0">
                  <ArrowLeft className="h-5 w-5" />
                </NotebookButton>
                <Package className="h-8 w-8 text-[var(--nb-ink)]" />
                <div>
                  <h1 className="text-4xl font-bold text-[var(--nb-ink)]">{t("inventory.title")}</h1>
                  <p className="text-[var(--nb-ink-muted)] mt-1 text-lg">{t("inventory.description")}</p>
                </div>
              </div>
              <NotebookButton onClick={handleCreate}>
                <Plus className="mr-2 h-5 w-5" />
                {t("inventory.addNewItem")}
              </NotebookButton>
            </div>
          </NotebookPanel>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <NotebookCard elevation={1} className="nb-pasted">
              <div className="p-6">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm font-medium text-[var(--nb-ink-muted)]">{t("inventory.totalItems")}</p>
                  <Package className="h-6 w-6 text-[var(--nb-ink-muted)]" />
                </div>
                <h3 className="text-3xl font-bold text-[var(--nb-ink)]">{totalItems}</h3>
              </div>
            </NotebookCard>
            <NotebookCard elevation={1} className="nb-pasted">
              <div className="p-6">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm font-medium text-[var(--nb-ink-muted)]">{t("inventory.totalQuantity")}</p>
                  <LayoutGrid className="h-6 w-6 text-[var(--nb-ink-muted)]" />
                </div>
                <h3 className="text-3xl font-bold text-[var(--nb-ink)]">{totalQuantity}</h3>
              </div>
            </NotebookCard>
            <NotebookCard elevation={1} className="nb-pasted">
              <div className="p-6">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm font-medium text-[var(--nb-ink-muted)]">{t("inventory.uniqueCategories")}</p>
                  <TagIcon className="h-6 w-6 text-[var(--nb-ink-muted)]" />
                </div>
                <h3 className="text-3xl font-bold text-[var(--nb-ink)]">{totalTags}</h3>
              </div>
            </NotebookCard>
          </div>

          {/* Main Content */}
          <NotebookPanel elevation={1}>
            {/* Toolbar */}
            <div className="p-6 border-b-2 border-[var(--nb-border)] flex flex-col sm:flex-row gap-4 justify-between items-center mb-4">
              <div className="relative w-full sm:w-96">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--nb-ink-muted)]" />
                <NotebookInput 
                  placeholder={t("inventory.searchPlaceholder")} 
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10"
                />
              </div>
              <div className="flex items-center gap-4 w-full sm:w-auto flex-wrap">
                <div className="flex items-center gap-2">
                  <Switch 
                    id="quick-edit" 
                    checked={quickEditMode} 
                    onCheckedChange={setQuickEditMode}
                  />
                  <Label htmlFor="quick-edit" className="text-sm font-medium cursor-pointer text-[var(--nb-ink)]">
                    Quick Edit
                  </Label>
                </div>
                <div className="flex items-center gap-2">
                  <ArrowUpDown className="h-4 w-4 text-[var(--nb-ink-muted)]" />
                  <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortOption)}>
                    <SelectTrigger className="w-[160px] bg-[var(--nb-surface)] border-[var(--nb-border)]">
                      <SelectValue placeholder="Sort by..." />
                    </SelectTrigger>
                    <SelectContent className="bg-[var(--nb-surface)] border-[var(--nb-border)]">
                      <SelectItem value="newest">Newest First</SelectItem>
                      <SelectItem value="oldest">Oldest First</SelectItem>
                      <SelectItem value="name-asc">Name (A-Z)</SelectItem>
                      <SelectItem value="name-desc">Name (Z-A)</SelectItem>
                      <SelectItem value="quantity-asc">Quantity (Low-High)</SelectItem>
                      <SelectItem value="quantity-desc">Quantity (High-Low)</SelectItem>
                      <SelectItem value="id-asc">ID (A-Z)</SelectItem>
                      <SelectItem value="id-desc">ID (Z-A)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* Table Content */}
            <div className="overflow-x-auto">
              {isLoading ? (
                <div className="h-96 flex flex-col items-center justify-center text-[var(--nb-ink-muted)]">
                  <Loader2 className="h-10 w-10 animate-spin mb-4 text-[var(--nb-accent-2)]" />
                  <p>{t("inventory.loading")}</p>
                </div>
              ) : isError ? (
                <div className="h-96 flex flex-col items-center justify-center text-red-600">
                  <p>{t("inventory.loadFailed")}</p>
                </div>
              ) : sortedItems.length === 0 ? (
                <div className="h-96 flex flex-col items-center justify-center text-[var(--nb-ink-muted)]">
                  <div className="bg-[var(--nb-surface-2)]/30 p-6 rounded-full mb-4">
                    <Package className="h-10 w-10 opacity-50" />
                  </div>
                  <h3 className="text-lg font-semibold mb-1 text-[var(--nb-ink)]">{t("inventory.noItemsFound")}</h3>
                  <p>{t("inventory.tryAdjustingSearch")}</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent border-[var(--nb-border)]">
                      <TableHead className="w-[120px] pl-6 font-semibold text-[var(--nb-ink)]">{t("inventory.tableId")}</TableHead>
                      <TableHead className="font-semibold text-[var(--nb-ink)]">{t("inventory.tableName")}</TableHead>
                      <TableHead className="font-semibold text-[var(--nb-ink)]">{t("inventory.tableTags")}</TableHead>
                      <TableHead className="text-right font-semibold w-[100px] text-[var(--nb-ink)]">{t("inventory.tableQuantity")}</TableHead>
                      <TableHead className="w-[60px] text-right pr-6 font-semibold text-[var(--nb-ink)]">{t("inventory.tableDelete")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <AnimatePresence>
                      {sortedItems.map((item) => (
                        <motion.tr
                          key={item.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.95 }}
                          transition={{ duration: 0.2 }}
                          className="group hover:bg-[var(--nb-surface-2)]/40 border-[var(--nb-border)] transition-colors"
                        >
                          <TableCell className="pl-6 font-mono text-sm font-medium text-[var(--nb-ink-muted)]">
                            {item.userAssignedId}
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-col gap-0.5">
                              {quickEditMode ? (
                                <>
                                  <InlineEdit
                                    value={item.name}
                                    onSave={(v) => handleInlineUpdate(item.id, "name", v)}
                                    className="font-semibold"
                                    placeholder={t("inventory.itemNamePlaceholder")}
                                  />
                                  <InlineEdit
                                    value={item.description || ""}
                                    onSave={(v) => handleInlineUpdate(item.id, "description", v)}
                                    className="text-xs"
                                    placeholder={t("inventory.addDescriptionPlaceholder")}
                                  />
                                </>
                              ) : (
                                <div 
                                  className="cursor-pointer group/name" 
                                  onClick={() => navigate(`/item/${item.id}`)}
                                >
                                  <span className="font-semibold text-[var(--nb-ink)] group-hover/name:text-[var(--nb-accent-2)] transition-colors inline-flex items-center gap-1">
                                    {item.name}
                                    <ExternalLink className="h-3 w-3 opacity-0 group-hover/name:opacity-50 transition-opacity" />
                                  </span>
                                  {item.description && (
                                    <span className="text-xs text-[var(--nb-ink-muted)] line-clamp-1 max-w-[300px] block">
                                      {item.description}
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <TagManager
                              tags={item.tags || []}
                              allTags={allTags}
                              onAddTag={(tag) => handleAddTag(item.id, item.tags || [], tag)}
                              onRemoveTag={(tag) => handleRemoveTag(item.id, item.tags || [], tag)}
                              quickEditMode={quickEditMode}
                            />
                          </TableCell>
                          <TableCell className="text-right font-mono font-medium text-[var(--nb-ink)]">
                            {quickEditMode ? (
                              <InlineEdit
                                value={String(item.quantity)}
                                onSave={(v) => handleInlineUpdate(item.id, "quantity", parseInt(v) || 0)}
                                type="number"
                                className={cn("text-right w-16 ml-auto", item.quantity < 5 && "text-amber-500 font-bold")}
                              />
                            ) : (
                              <span className={item.quantity < 5 ? "text-amber-500 font-bold" : ""}>
                                {item.quantity}
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="text-right pr-6">
                            <NotebookButton 
                              variant="outline"
                              onClick={() => handleDeleteClick(item as Item)}
                              className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity text-red-600 hover:text-red-700 hover:bg-red-600/10"
                            >
                              <Trash2 className="h-4 w-4" />
                            </NotebookButton>
                          </TableCell>
                        </motion.tr>
                      ))}
                    </AnimatePresence>
                  </TableBody>
                </Table>
              )}
            </div>
          </NotebookPanel>
        </div>

        {/* Modals */}
        <ItemFormModal 
          open={isModalOpen} 
          onOpenChange={setIsModalOpen} 
          itemToEdit={selectedItem} 
        />

        <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
          <AlertDialogContent className="bg-[var(--nb-surface)] border-2 border-[var(--nb-border)]">
            <AlertDialogHeader>
              <AlertDialogTitle className="text-[var(--nb-ink)]">{t("inventory.deleteConfirmTitle")}</AlertDialogTitle>
              <AlertDialogDescription className="text-[var(--nb-ink-muted)]">
                {t("inventory.deleteConfirmDescription")}{" "}
                <span className="font-semibold text-[var(--nb-ink)] mx-1">{selectedItem?.name}</span>{" "}
                {t("inventory.deleteConfirmDescriptionWithName")}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="bg-[var(--nb-surface-2)] border-[var(--nb-border)] text-[var(--nb-ink)]">
                {t("common.cancel")}
              </AlertDialogCancel>
              <AlertDialogAction 
                onClick={handleConfirmDelete}
                className="bg-red-600 hover:bg-red-700 text-white"
              >
                {deleteItem.isPending ? t("inventory.deleting") : t("common.delete") + " " + t("inventory.tableName")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </NotebookPage>
  );
}
