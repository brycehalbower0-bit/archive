import { useState, useMemo, useRef, useEffect } from "react";
import { useLocation } from "wouter";
import { useItems, useDeleteItem, useUpdateItem } from "@/hooks/use-items";
import { type Item } from "@shared/schema";
import { ItemFormModal } from "@/components/ItemFormModal";
import { StatCard } from "@/components/StatCard";
import { usePreferences } from "@/contexts/PreferencesContext";
import { NotebookDashboardLayout } from "./components/NotebookDashboardLayout";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
      <Input
        ref={inputRef}
        type={type}
        value={editValue}
        onChange={(e) => setEditValue(e.target.value)}
        onBlur={handleSave}
        onKeyDown={handleKeyDown}
        className={`h-7 px-2 py-1 text-sm ${className}`}
        placeholder={placeholder}
      />
    );
  }

  return (
    <div 
      className={`group/edit relative cursor-pointer rounded px-1 -mx-1 hover:bg-muted/50 transition-colors ${className}`}
      onClick={() => setIsEditing(true)}
    >
      <span>{value || <span className="text-muted-foreground italic">{placeholder}</span>}</span>
      <Pencil className="absolute right-0 top-1/2 -translate-y-1/2 h-3 w-3 opacity-0 group-hover/edit:opacity-50 transition-opacity" />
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
        <Badge 
          key={tag} 
          variant="secondary" 
          className={`rounded-md px-2 py-0.5 text-xs font-medium bg-secondary/50 border border-secondary text-secondary-foreground ${quickEditMode ? "cursor-pointer hover:bg-destructive/20 hover:border-destructive/50 hover:text-destructive transition-colors" : ""}`}
          onClick={quickEditMode ? () => onRemoveTag(tag) : undefined}
        >
          {tag}
          {quickEditMode && <X className="ml-1 h-3 w-3" />}
        </Badge>
      ))}
      {quickEditMode && availableTags.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button 
              variant="ghost" 
              size="sm" 
              className="h-6 w-6 p-0 rounded-md"
              data-testid="button-add-tag"
            >
              <Plus className="h-3 w-3" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="max-h-48 overflow-y-auto bg-popover text-popover-foreground">
            {availableTags.map(tag => (
              <DropdownMenuItem 
                key={tag} 
                onClick={() => onAddTag(tag)}
                className="cursor-pointer text-sm"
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

export default function Dashboard() {
  const [, navigate] = useLocation();
  const { t, uiStyle } = usePreferences();
  
  // Notebook theme layout
  if (uiStyle === "notebook") {
    return <NotebookDashboardLayout />;
  }
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("newest");
  const [quickEditMode, setQuickEditMode] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<Item | null>(null);
  
  // Queries & Mutations
  const { data: items, isLoading, isError } = useItems(search);
  const deleteItem = useDeleteItem();
  const updateItem = useUpdateItem();

  // All unique tags across all items
  const allTags = useMemo(() => {
    if (!items) return [];
    const tagSet = new Set<string>();
    items.forEach(item => {
      item.tags?.forEach((tag: string) => tagSet.add(tag));
    });
    return Array.from(tagSet).sort();
  }, [items]);

  // Sorted items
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

  // Derived State
  const totalItems = items?.length || 0;
  const totalQuantity = items?.reduce((acc, item) => acc + item.quantity, 0) || 0;
  const totalTags = allTags.length;

  // Handlers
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
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/30 to-muted/50 dark:from-background dark:via-muted/20 dark:to-muted/30 p-4 sm:p-8 font-sans">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Header Section */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate("/")}
              className="h-9 w-9"
              title="Back to landing page"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-4xl font-display font-bold text-foreground tracking-tight">{t("inventory.title")}</h1>
              <p className="text-muted-foreground mt-1 text-lg">{t("inventory.description")}</p>
            </div>
          </div>
          <Button 
            onClick={handleCreate}
            data-testid="button-add-item"
            className="group px-6 py-6 rounded-2xl bg-primary hover:bg-primary/90 shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30 hover:-translate-y-0.5 transition-all duration-300"
          >
            <Plus className="mr-2 h-5 w-5 group-hover:rotate-90 transition-transform duration-300" />
            <span className="font-semibold text-base">{t("inventory.addNewItem")}</span>
          </Button>
        </header>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard 
            label={t("inventory.totalItems")} 
            value={totalItems} 
            icon={<Package className="h-6 w-6" />} 
          />
          <StatCard 
            label={t("inventory.totalQuantity")} 
            value={totalQuantity} 
            icon={<LayoutGrid className="h-6 w-6" />} 
          />
          <StatCard 
            label={t("inventory.uniqueCategories")} 
            value={totalTags} 
            icon={<TagIcon className="h-6 w-6" />} 
          />
        </div>

        {/* Main Content Card */}
        <div className={cn(
          "bg-white/60 dark:bg-zinc-900/40 backdrop-blur-xl border border-white/20 dark:border-white/5 rounded-3xl shadow-xl overflow-hidden flex flex-col min-h-[500px]",
        )}>
          
          {/* Toolbar */}
          <div className="p-6 border-b border-border/40 flex flex-col sm:flex-row gap-4 justify-between items-center">
            <div className="relative w-full sm:w-96 group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
              <Input 
                placeholder={t("inventory.searchPlaceholder")} 
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                data-testid="input-search"
                className="pl-10 h-12 rounded-xl border-border/50 bg-white/50 dark:bg-black/20 focus:bg-white dark:focus:bg-black/40 transition-all duration-300 shadow-sm"
              />
            </div>
            <div className="flex items-center gap-4 w-full sm:w-auto flex-wrap">
              <div className="flex items-center gap-2">
                <Switch 
                  id="quick-edit" 
                  checked={quickEditMode} 
                  onCheckedChange={setQuickEditMode}
                  data-testid="switch-quick-edit"
                />
                <Label htmlFor="quick-edit" className="text-sm font-medium cursor-pointer">
                  Quick Edit
                </Label>
              </div>
              <div className="flex items-center gap-2">
                <ArrowUpDown className="h-4 w-4 text-muted-foreground" />
                <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortOption)}>
                  <SelectTrigger className="w-[160px] h-10 rounded-xl" data-testid="select-sort">
                    <SelectValue placeholder="Sort by..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="newest" data-testid="option-sort-newest">Newest First</SelectItem>
                    <SelectItem value="oldest" data-testid="option-sort-oldest">Oldest First</SelectItem>
                    <SelectItem value="name-asc" data-testid="option-sort-name-asc">Name (A-Z)</SelectItem>
                    <SelectItem value="name-desc" data-testid="option-sort-name-desc">Name (Z-A)</SelectItem>
                    <SelectItem value="quantity-asc" data-testid="option-sort-qty-asc">Quantity (Low-High)</SelectItem>
                    <SelectItem value="quantity-desc" data-testid="option-sort-qty-desc">Quantity (High-Low)</SelectItem>
                    <SelectItem value="id-asc" data-testid="option-sort-id-asc">ID (A-Z)</SelectItem>
                    <SelectItem value="id-desc" data-testid="option-sort-id-desc">ID (Z-A)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Table Content */}
          <div className="flex-1 overflow-x-auto">
            {isLoading ? (
              <div className="h-96 flex flex-col items-center justify-center text-muted-foreground animate-pulse">
                <Loader2 className="h-10 w-10 animate-spin mb-4 text-primary" />
                <p>{t("inventory.loading")}</p>
              </div>
            ) : isError ? (
              <div className="h-96 flex flex-col items-center justify-center text-destructive">
                <p>{t("inventory.loadFailed")}</p>
              </div>
            ) : sortedItems.length === 0 ? (
              <div className="h-96 flex flex-col items-center justify-center text-muted-foreground">
                <div className="bg-muted/30 p-6 rounded-full mb-4">
                  <Package className="h-10 w-10 opacity-50" />
                </div>
                <h3 className="text-lg font-semibold mb-1">{t("inventory.noItemsFound")}</h3>
                <p>{t("inventory.tryAdjustingSearch")}</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent border-border/40">
                    <TableHead className="w-[120px] pl-6 font-semibold">{t("inventory.tableId")}</TableHead>
                    <TableHead className="font-semibold">{t("inventory.tableName")}</TableHead>
                    <TableHead className="font-semibold">{t("inventory.tableTags")}</TableHead>
                    <TableHead className="text-right font-semibold w-[100px]">{t("inventory.tableQuantity")}</TableHead>
                    <TableHead className="w-[60px] text-right pr-6 font-semibold">{t("inventory.tableDelete")}</TableHead>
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
                        data-testid={`row-item-${item.id}`}
                        className="group hover:bg-white/40 dark:hover:bg-white/5 border-border/40 transition-colors"
                      >
                        <TableCell className="pl-6 font-mono text-sm font-medium text-muted-foreground">
                          {item.userAssignedId}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-0.5">
                            {quickEditMode ? (
                              <>
                                <InlineEdit
                                  value={item.name}
                                  onSave={(v) => handleInlineUpdate(item.id, "name", v)}
                                  className="font-semibold text-foreground"
                                  placeholder={t("inventory.itemNamePlaceholder")}
                                />
                                <InlineEdit
                                  value={item.description || ""}
                                  onSave={(v) => handleInlineUpdate(item.id, "description", v)}
                                  className="text-xs text-muted-foreground"
                                  placeholder={t("inventory.addDescriptionPlaceholder")}
                                />
                              </>
                            ) : (
                              <div 
                                className="cursor-pointer group/name" 
                                onClick={() => navigate(`/item/${item.id}`)}
                                data-testid={`link-item-${item.id}`}
                              >
                                <span className="font-semibold text-foreground group-hover/name:text-primary transition-colors inline-flex items-center gap-1">
                                  {item.name}
                                  <ExternalLink className="h-3 w-3 opacity-0 group-hover/name:opacity-50 transition-opacity" />
                                </span>
                                {item.description && (
                                  <span className="text-xs text-muted-foreground line-clamp-1 max-w-[300px] block">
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
                        <TableCell className="text-right font-mono font-medium">
                          {quickEditMode ? (
                            <InlineEdit
                              value={String(item.quantity)}
                              onSave={(v) => handleInlineUpdate(item.id, "quantity", parseInt(v) || 0)}
                              type="number"
                              className={`text-right w-16 ml-auto ${item.quantity < 5 ? "text-amber-500 font-bold" : ""}`}
                            />
                          ) : (
                            <span className={item.quantity < 5 ? "text-amber-500 font-bold" : ""}>
                              {item.quantity}
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="text-right pr-6">
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            data-testid={`button-delete-${item.id}`} 
                            className="h-8 w-8 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive hover:bg-destructive/10"
                            onClick={() => handleDeleteClick(item as Item)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                </TableBody>
              </Table>
            )}
          </div>
        </div>
      </div>

      {/* Modals */}
      <ItemFormModal 
        open={isModalOpen} 
        onOpenChange={setIsModalOpen} 
        itemToEdit={selectedItem} 
      />

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent className="rounded-2xl border shadow-2xl bg-background">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display text-xl">{t("inventory.deleteConfirmTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("inventory.deleteConfirmDescription")}{" "}
              <span className="font-semibold text-foreground mx-1">{selectedItem?.name}</span>{" "}
              {t("inventory.deleteConfirmDescriptionWithName")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete" className="rounded-xl hover:bg-muted/50 border-0">{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleConfirmDelete}
              data-testid="button-confirm-delete"
              className="rounded-xl bg-destructive hover:bg-destructive/90 text-destructive-foreground shadow-lg shadow-destructive/20"
            >
              {deleteItem.isPending ? t("inventory.deleting") : t("common.delete") + " " + t("inventory.tableName")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
