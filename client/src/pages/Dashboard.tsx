import { useState, useMemo, useRef, useEffect } from "react";
import { useLocation } from "wouter";
import { useItems, useDeleteItem, useUpdateItem } from "@/hooks/use-items";
import { type Item } from "@shared/schema";
import { ItemFormModal } from "@/components/ItemFormModal";
import { StatCard } from "@/components/StatCard";
import { usePreferences } from "@/contexts/PreferencesContext";
import { NotebookDashboardLayout } from "./components/NotebookDashboardLayout";
import { cn } from "@/lib/utils";
import "./Dashboard.css";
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
        className={cn("dashboard__inline-edit-input", className)}
        placeholder={placeholder}
      />
    );
  }

  return (
    <div
      className={cn("dashboard__inline-edit", className)}
      onClick={() => setIsEditing(true)}
    >
      <span>{value || <span className="dashboard__inline-edit-placeholder">{placeholder}</span>}</span>
      <Pencil className="dashboard__inline-edit-pencil" />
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
    <div className="dashboard__tag-list">
      {tags.map((tag: string) => (
        <Badge
          key={tag}
          variant="secondary"
          className={cn("dashboard__tag", quickEditMode && "dashboard__tag--removable")}
          onClick={quickEditMode ? () => onRemoveTag(tag) : undefined}
        >
          {tag}
          {quickEditMode && <X className="dashboard__tag-remove-icon" />}
        </Badge>
      ))}
      {quickEditMode && availableTags.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="dashboard__tag-add-btn"
              data-testid="button-add-tag"
            >
              <Plus className="dashboard__tag-add-icon" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="dashboard__tag-dropdown">
            {availableTags.map(tag => (
              <DropdownMenuItem
                key={tag}
                onClick={() => onAddTag(tag)}
                className="dashboard__tag-dropdown-item"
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
    <div className="dashboard">
      <div className="dashboard__inner">

        {/* Header Section */}
        <header className="dashboard__header">
          <div className="dashboard__header-left">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate("/")}
              className="dashboard__back-btn"
              title="Back to landing page"
            >
              <ArrowLeft style={{ height: "1.25rem", width: "1.25rem" }} />
            </Button>
            <div>
              <h1 className="dashboard__title">{t("inventory.title")}</h1>
              <p className="dashboard__subtitle">{t("inventory.description")}</p>
            </div>
          </div>
          <Button
            onClick={handleCreate}
            data-testid="button-add-item"
            className="dashboard__add-btn"
          >
            <Plus className="dashboard__add-btn-icon" />
            <span className="dashboard__add-btn-label">{t("inventory.addNewItem")}</span>
          </Button>
        </header>

        {/* Stats Grid */}
        <div className="dashboard__stats-grid">
          <StatCard
            label={t("inventory.totalItems")}
            value={totalItems}
            icon={<Package style={{ height: "1.5rem", width: "1.5rem" }} />}
          />
          <StatCard
            label={t("inventory.totalQuantity")}
            value={totalQuantity}
            icon={<LayoutGrid style={{ height: "1.5rem", width: "1.5rem" }} />}
          />
          <StatCard
            label={t("inventory.uniqueCategories")}
            value={totalTags}
            icon={<TagIcon style={{ height: "1.5rem", width: "1.5rem" }} />}
          />
        </div>

        {/* Main Content Card */}
        <div className="dashboard__content-card">

          {/* Toolbar */}
          <div className="dashboard__toolbar">
            <div className="dashboard__search-wrapper">
              <Search className="dashboard__search-icon" />
              <Input
                placeholder={t("inventory.searchPlaceholder")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                data-testid="input-search"
                className="dashboard__search-input"
              />
            </div>
            <div className="dashboard__toolbar-controls">
              <div className="dashboard__quick-edit-group">
                <Switch
                  id="quick-edit"
                  checked={quickEditMode}
                  onCheckedChange={setQuickEditMode}
                  data-testid="switch-quick-edit"
                />
                <Label htmlFor="quick-edit" className="dashboard__quick-edit-label">
                  Quick Edit
                </Label>
              </div>
              <div className="dashboard__sort-group">
                <ArrowUpDown className="dashboard__sort-icon" />
                <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortOption)}>
                  <SelectTrigger className="dashboard__sort-select" data-testid="select-sort">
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
          <div className="dashboard__table-area">
            {isLoading ? (
              <div className="dashboard__state dashboard__state--loading">
                <Loader2 className="dashboard__state-spinner animate-spin" />
                <p>{t("inventory.loading")}</p>
              </div>
            ) : isError ? (
              <div className="dashboard__state dashboard__state--error">
                <p>{t("inventory.loadFailed")}</p>
              </div>
            ) : sortedItems.length === 0 ? (
              <div className="dashboard__state dashboard__state--empty">
                <div className="dashboard__empty-icon-wrap">
                  <Package className="dashboard__empty-icon" />
                </div>
                <h3 className="dashboard__empty-heading">{t("inventory.noItemsFound")}</h3>
                <p>{t("inventory.tryAdjustingSearch")}</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="dashboard__table-header-row">
                    <TableHead className="dashboard__th dashboard__th--id">{t("inventory.tableId")}</TableHead>
                    <TableHead className="dashboard__th">{t("inventory.tableName")}</TableHead>
                    <TableHead className="dashboard__th">{t("inventory.tableTags")}</TableHead>
                    <TableHead className="dashboard__th dashboard__th--qty">{t("inventory.tableQuantity")}</TableHead>
                    <TableHead className="dashboard__th dashboard__th--delete">{t("inventory.tableDelete")}</TableHead>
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
                        className="dashboard__table-row"
                      >
                        <TableCell className="dashboard__td--id">
                          {item.userAssignedId}
                        </TableCell>
                        <TableCell>
                          <div className="dashboard__name-cell">
                            {quickEditMode ? (
                              <>
                                <InlineEdit
                                  value={item.name}
                                  onSave={(v) => handleInlineUpdate(item.id, "name", v)}
                                  placeholder={t("inventory.itemNamePlaceholder")}
                                />
                                <InlineEdit
                                  value={item.description || ""}
                                  onSave={(v) => handleInlineUpdate(item.id, "description", v)}
                                  placeholder={t("inventory.addDescriptionPlaceholder")}
                                />
                              </>
                            ) : (
                              <div
                                className="dashboard__item-name-link"
                                onClick={() => navigate(`/item/${item.id}`)}
                                data-testid={`link-item-${item.id}`}
                              >
                                <span className="dashboard__item-name">
                                  {item.name}
                                  <ExternalLink className="dashboard__item-name-ext-icon" />
                                </span>
                                {item.description && (
                                  <span className="dashboard__item-desc">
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
                        <TableCell className="dashboard__td--qty">
                          {quickEditMode ? (
                            <InlineEdit
                              value={String(item.quantity)}
                              onSave={(v) => handleInlineUpdate(item.id, "quantity", parseInt(v) || 0)}
                              type="number"
                              className={cn(item.quantity < 5 && "dashboard__qty-warning")}
                            />
                          ) : (
                            <span className={item.quantity < 5 ? "dashboard__qty-warning" : ""}>
                              {item.quantity}
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="dashboard__td--delete">
                          <Button
                            variant="ghost"
                            size="icon"
                            data-testid={`button-delete-${item.id}`}
                            className="dashboard__delete-btn"
                            onClick={() => handleDeleteClick(item as Item)}
                          >
                            <Trash2 style={{ height: "1rem", width: "1rem" }} />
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
        <AlertDialogContent className="dashboard__dialog-content">
          <AlertDialogHeader>
            <AlertDialogTitle className="dashboard__dialog-title">{t("inventory.deleteConfirmTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("inventory.deleteConfirmDescription")}{" "}
              <span className="dashboard__dialog-name">{selectedItem?.name}</span>{" "}
              {t("inventory.deleteConfirmDescriptionWithName")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete" className="dashboard__dialog-cancel">{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              data-testid="button-confirm-delete"
              className="dashboard__dialog-confirm"
            >
              {deleteItem.isPending ? t("inventory.deleting") : t("common.delete") + " " + t("inventory.tableName")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
