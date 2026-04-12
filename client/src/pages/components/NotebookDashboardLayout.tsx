import "./NotebookDashboardLayout.css";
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
        className={cn("nb-dashboard__inline-input", className)}
        placeholder={placeholder}
      />
    );
  }

  return (
    <div
      className={cn("nb-dashboard__inline-edit", className)}
      onClick={() => setIsEditing(true)}
    >
      <span className="nb-dashboard__inline-edit-text">
        {value || <span className="nb-dashboard__inline-edit-placeholder">{placeholder}</span>}
      </span>
      <Pencil className="nb-dashboard__inline-edit-pencil" />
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
    <div className="nb-dashboard__tag-list">
      {tags.map((tag: string) => (
        <NotebookBadge
          key={tag}
          variant="outline"
          className={cn(
            "nb-dashboard__tag-badge",
            quickEditMode && "nb-dashboard__tag-badge--removable"
          )}
          onClick={quickEditMode ? () => onRemoveTag(tag) : undefined}
        >
          {tag}
          {quickEditMode && <X className="nb-dashboard__tag-x-icon" />}
        </NotebookBadge>
      ))}
      {quickEditMode && availableTags.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <NotebookButton variant="outline" className="nb-dashboard__tag-add-btn">
              <Plus className="nb-dashboard__tag-add-icon" />
            </NotebookButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="nb-dashboard__tag-dropdown">
            {availableTags.map(tag => (
              <DropdownMenuItem
                key={tag}
                onClick={() => onAddTag(tag)}
                className="nb-dashboard__tag-dropdown-item"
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
      <div className="nb-dashboard">
        <div className="nb-dashboard__inner">
          {/* Header */}
          <NotebookPanel elevation={2}>
            <div className="nb-dashboard__header-body">
              <div className="nb-dashboard__header-left">
                <NotebookButton variant="outline" onClick={() => navigate("/")} className="nb-dashboard__back-btn">
                  <ArrowLeft className="nb-dashboard__back-icon" />
                </NotebookButton>
                <Package className="nb-dashboard__pkg-icon" />
                <div>
                  <h1 className="nb-dashboard__title">{t("inventory.title")}</h1>
                  <p className="nb-dashboard__subtitle">{t("inventory.description")}</p>
                </div>
              </div>
              <NotebookButton onClick={handleCreate}>
                <Plus className="nb-dashboard__add-icon" />
                {t("inventory.addNewItem")}
              </NotebookButton>
            </div>
          </NotebookPanel>

          {/* Stats Grid */}
          <div className="nb-dashboard__stats-grid">
            <NotebookCard elevation={1} className="nb-pasted">
              <div className="nb-dashboard__stat-body">
                <div className="nb-dashboard__stat-header">
                  <p className="nb-dashboard__stat-label">{t("inventory.totalItems")}</p>
                  <Package className="nb-dashboard__stat-icon" />
                </div>
                <h3 className="nb-dashboard__stat-value">{totalItems}</h3>
              </div>
            </NotebookCard>
            <NotebookCard elevation={1} className="nb-pasted">
              <div className="nb-dashboard__stat-body">
                <div className="nb-dashboard__stat-header">
                  <p className="nb-dashboard__stat-label">{t("inventory.totalQuantity")}</p>
                  <LayoutGrid className="nb-dashboard__stat-icon" />
                </div>
                <h3 className="nb-dashboard__stat-value">{totalQuantity}</h3>
              </div>
            </NotebookCard>
            <NotebookCard elevation={1} className="nb-pasted">
              <div className="nb-dashboard__stat-body">
                <div className="nb-dashboard__stat-header">
                  <p className="nb-dashboard__stat-label">{t("inventory.uniqueCategories")}</p>
                  <TagIcon className="nb-dashboard__stat-icon" />
                </div>
                <h3 className="nb-dashboard__stat-value">{totalTags}</h3>
              </div>
            </NotebookCard>
          </div>

          {/* Main Content */}
          <NotebookPanel elevation={1}>
            {/* Toolbar */}
            <div className="nb-dashboard__toolbar">
              <div className="nb-dashboard__search-wrapper">
                <Search className="nb-dashboard__search-icon" />
                <NotebookInput
                  placeholder={t("inventory.searchPlaceholder")}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="nb-dashboard__search-input"
                />
              </div>
              <div className="nb-dashboard__toolbar-controls">
                <div className="nb-dashboard__quick-edit-group">
                  <Switch
                    id="quick-edit"
                    checked={quickEditMode}
                    onCheckedChange={setQuickEditMode}
                  />
                  <Label htmlFor="quick-edit" className="nb-dashboard__quick-edit-label">
                    Quick Edit
                  </Label>
                </div>
                <div className="nb-dashboard__sort-group">
                  <ArrowUpDown className="nb-dashboard__sort-icon" />
                  <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortOption)}>
                    <SelectTrigger className="nb-dashboard__sort-trigger">
                      <SelectValue placeholder="Sort by..." />
                    </SelectTrigger>
                    <SelectContent className="nb-dashboard__sort-content">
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
            <div className="nb-dashboard__table-area">
              {isLoading ? (
                <div className="nb-dashboard__state nb-dashboard__state--loading">
                  <Loader2 className="nb-dashboard__state-spinner" />
                  <p>{t("inventory.loading")}</p>
                </div>
              ) : isError ? (
                <div className="nb-dashboard__state nb-dashboard__state--error">
                  <p>{t("inventory.loadFailed")}</p>
                </div>
              ) : sortedItems.length === 0 ? (
                <div className="nb-dashboard__state nb-dashboard__state--empty">
                  <div className="nb-dashboard__empty-icon-wrap">
                    <Package className="nb-dashboard__empty-icon" />
                  </div>
                  <h3 className="nb-dashboard__empty-heading">{t("inventory.noItemsFound")}</h3>
                  <p>{t("inventory.tryAdjustingSearch")}</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="nb-dashboard__table-header-row">
                      <TableHead className="nb-dashboard__th nb-dashboard__th--id">{t("inventory.tableId")}</TableHead>
                      <TableHead className="nb-dashboard__th">{t("inventory.tableName")}</TableHead>
                      <TableHead className="nb-dashboard__th">{t("inventory.tableTags")}</TableHead>
                      <TableHead className="nb-dashboard__th nb-dashboard__th--qty">{t("inventory.tableQuantity")}</TableHead>
                      <TableHead className="nb-dashboard__th nb-dashboard__th--delete">{t("inventory.tableDelete")}</TableHead>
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
                          className="nb-dashboard__table-row"
                        >
                          <TableCell className="nb-dashboard__td--id">
                            {item.userAssignedId}
                          </TableCell>
                          <TableCell>
                            <div className="nb-dashboard__name-cell">
                              {quickEditMode ? (
                                <>
                                  <InlineEdit
                                    value={item.name}
                                    onSave={(v) => handleInlineUpdate(item.id, "name", v)}
                                    className="nb-dashboard__inline-name"
                                    placeholder={t("inventory.itemNamePlaceholder")}
                                  />
                                  <InlineEdit
                                    value={item.description || ""}
                                    onSave={(v) => handleInlineUpdate(item.id, "description", v)}
                                    className="nb-dashboard__inline-desc"
                                    placeholder={t("inventory.addDescriptionPlaceholder")}
                                  />
                                </>
                              ) : (
                                <div
                                  className="nb-dashboard__item-name-link"
                                  onClick={() => navigate(`/item/${item.id}`)}
                                >
                                  <span className="nb-dashboard__item-name">
                                    {item.name}
                                    <ExternalLink className="nb-dashboard__item-name-ext-icon" />
                                  </span>
                                  {item.description && (
                                    <span className="nb-dashboard__item-desc">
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
                          <TableCell className="nb-dashboard__td--qty">
                            {quickEditMode ? (
                              <InlineEdit
                                value={String(item.quantity)}
                                onSave={(v) => handleInlineUpdate(item.id, "quantity", parseInt(v) || 0)}
                                type="number"
                                className={cn("nb-dashboard__inline-qty", item.quantity < 5 && "nb-dashboard__qty-warning")}
                              />
                            ) : (
                              <span className={item.quantity < 5 ? "nb-dashboard__qty-warning" : ""}>
                                {item.quantity}
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="nb-dashboard__td--delete">
                            <NotebookButton
                              variant="outline"
                              onClick={() => handleDeleteClick(item as Item)}
                              className="nb-dashboard__delete-btn"
                            >
                              <Trash2 className="nb-dashboard__delete-icon" />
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
          <AlertDialogContent className="nb-dashboard__dialog-content">
            <AlertDialogHeader>
              <AlertDialogTitle className="nb-dashboard__dialog-title">{t("inventory.deleteConfirmTitle")}</AlertDialogTitle>
              <AlertDialogDescription className="nb-dashboard__dialog-description">
                {t("inventory.deleteConfirmDescription")}{" "}
                <span className="nb-dashboard__dialog-name">{selectedItem?.name}</span>{" "}
                {t("inventory.deleteConfirmDescriptionWithName")}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="nb-dashboard__dialog-cancel">
                {t("common.cancel")}
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={handleConfirmDelete}
                className="nb-dashboard__dialog-confirm"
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
