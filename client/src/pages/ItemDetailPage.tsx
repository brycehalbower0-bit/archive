import "./ItemDetailPage.css";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Item } from "@shared/schema";
import {
  ArrowLeft,
  Package,
  MapPin,
  Calendar,
  Clock,
  Tag,
  Hash,
  Boxes,
  Loader2,
  Save,
  ImageIcon,
  AlertCircle,
  Upload,
  X,
  Plus,
  ShoppingCart,
  PackageX,
  ExternalLink,
} from "lucide-react";
import { format } from "date-fns";

export default function ItemDetailPage() {
  const [, params] = useRoute("/item/:id");
  const { toast } = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState<Partial<Item>>({});
  const [newTag, setNewTag] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const itemId = params?.id ? Number(params.id) : null;

  const { data: item, isLoading, error } = useQuery<Item>({
    queryKey: ["/api/items", itemId],
    enabled: itemId !== null,
  });

  const updateMutation = useMutation({
    mutationFn: async (updates: Partial<Item>) => {
      const res = await apiRequest("PUT", `/api/items/${itemId}`, updates);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/items", itemId] });
      queryClient.invalidateQueries({ queryKey: ["/api/items"] });
      setIsEditing(false);
      toast({
        title: "Item Updated",
        description: "The item has been successfully updated.",
      });
    },
    onError: (err: any) => {
      toast({
        title: "Update Failed",
        description: err.message || "Failed to update item.",
        variant: "destructive",
      });
    },
  });

  const handleSave = () => {
    updateMutation.mutate(editData);
  };

  const startEditing = () => {
    if (item) {
      setEditData({
        userAssignedId: item.userAssignedId,
        name: item.name,
        description: item.description,
        quantity: item.quantity,
        condition: item.condition,
        location: item.location,
        imageUrl: item.imageUrl,
        replenishmentLink: item.replenishmentLink,
        tags: [...(item.tags || [])],
        acquiredAt: item.acquiredAt,
        disposedAt: item.disposedAt,
      });
      setIsEditing(true);
    }
  };

  const cancelEditing = () => {
    setIsEditing(false);
    setEditData({});
    setNewTag("");
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setEditData({ ...editData, imageUrl: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const removeTag = (tagToRemove: string) => {
    const currentTags = editData.tags || [];
    setEditData({ ...editData, tags: currentTags.filter(t => t !== tagToRemove) });
  };

  const addTag = () => {
    if (newTag.trim()) {
      const currentTags = editData.tags || [];
      if (!currentTags.includes(newTag.trim())) {
        setEditData({ ...editData, tags: [...currentTags, newTag.trim()] });
      }
      setNewTag("");
    }
  };

  const handleTagKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addTag();
    }
  };

  if (isLoading) {
    return (
      <div className="item-detail">
        <div className="item-detail__inner">
          <Skeleton className="item-detail__back-btn" style={{ height: "2.5rem", width: "8rem" }} />
          <div className="item-detail__skeleton-grid">
            <Skeleton style={{ height: "16rem" }} />
            <div className="item-detail__skeleton-details">
              <Skeleton style={{ height: "2rem", width: "12rem" }} />
              <Skeleton style={{ height: "5rem" }} />
              <Skeleton style={{ height: "1.5rem", width: "8rem" }} />
              <Skeleton style={{ height: "1.5rem", width: "10rem" }} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !item) {
    return (
      <div className="item-detail">
        <div className="item-detail__inner">
          <Link href="/">
            <Button variant="ghost" className="item-detail__back-btn" data-testid="button-back">
              <ArrowLeft className="item-detail__back-icon" />
              Back to Inventory
            </Button>
          </Link>
          <Card>
            <CardContent className="item-detail__not-found-body">
              <AlertCircle className="item-detail__not-found-icon" />
              <h2 className="item-detail__not-found-title">Item Not Found</h2>
              <p className="item-detail__not-found-desc">
                The item you're looking for doesn't exist or has been deleted.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const createdDate = new Date(item.createdAt);
  const updatedDate = new Date(item.updatedAt);
  const hasImage = isEditing ? !!editData.imageUrl : !!item.imageUrl;
  const displayTags = isEditing ? (editData.tags || []) : item.tags;

  return (
    <div className="item-detail">
      <div className="item-detail__inner">
        <Link href="/">
          <Button variant="ghost" className="item-detail__back-btn" data-testid="button-back">
            <ArrowLeft className="item-detail__back-icon" />
            Back to Inventory
          </Button>
        </Link>

        <div className={hasImage ? "item-detail__grid item-detail__grid--with-image" : "item-detail__grid"}>
          {hasImage && (
            <Card className="item-detail__img-card">
              <CardContent style={{ padding: 0 }}>
                {isEditing ? (
                  <div className="item-detail__img-container">
                    <img
                      src={editData.imageUrl || ""}
                      alt={editData.name || item.name}
                      className="item-detail__img"
                      data-testid="img-item"
                    />
                    <Button
                      variant="secondary"
                      size="icon"
                      className="item-detail__remove-img-btn"
                      onClick={() => setEditData({ ...editData, imageUrl: null })}
                      data-testid="button-remove-image"
                    >
                      <X className="item-detail__btn-icon" />
                    </Button>
                  </div>
                ) : (
                  <img
                    src={item.imageUrl!}
                    alt={item.name}
                    className="item-detail__img"
                    data-testid="img-item"
                  />
                )}
              </CardContent>
            </Card>
          )}

          <div className={`item-detail__details-col${!hasImage ? " item-detail__details-col--centered" : ""}`}>
            <Card>
              <CardHeader style={{ paddingBottom: "0.75rem" }}>
                <div className="item-detail__card-header-row">
                  <div className="item-detail__card-header-left">
                    <div className="item-detail__id-row">
                      {isEditing ? (
                        <div className="item-detail__id-edit-row">
                          <Hash className="item-detail__id-icon" />
                          <Input
                            value={editData.userAssignedId || ""}
                            onChange={(e) => setEditData({ ...editData, userAssignedId: e.target.value })}
                            className="item-detail__id-input"
                            placeholder="Item ID"
                            data-testid="input-edit-id"
                          />
                        </div>
                      ) : (
                        <Badge variant="outline" data-testid="badge-item-id">
                          <Hash className="item-detail__id-icon" style={{ marginRight: "0.25rem" }} />
                          {item.userAssignedId}
                        </Badge>
                      )}
                    </div>
                    {isEditing ? (
                      <Input
                        value={editData.name || ""}
                        onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                        className="item-detail__name-input"
                        data-testid="input-edit-name"
                      />
                    ) : (
                      <CardTitle style={{ fontSize: "1.25rem" }} data-testid="text-item-name">
                        {item.name}
                      </CardTitle>
                    )}
                  </div>
                  {!isEditing ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={startEditing}
                      data-testid="button-edit"
                    >
                      Edit
                    </Button>
                  ) : (
                    <div className="item-detail__edit-actions">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={cancelEditing}
                        data-testid="button-cancel-edit"
                      >
                        Cancel
                      </Button>
                      <Button
                        size="sm"
                        onClick={handleSave}
                        disabled={updateMutation.isPending}
                        data-testid="button-save"
                      >
                        {updateMutation.isPending ? (
                          <Loader2 className="item-detail__btn-icon animate-spin" />
                        ) : (
                          <>
                            <Save className="item-detail__btn-icon--with-gap" />
                            Save
                          </>
                        )}
                      </Button>
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                <div>
                  <Label className="item-detail__field-label">Description</Label>
                  {isEditing ? (
                    <Textarea
                      value={editData.description || ""}
                      onChange={(e) => setEditData({ ...editData, description: e.target.value })}
                      data-testid="input-edit-description"
                    />
                  ) : (
                    <p className="item-detail__field-value" data-testid="text-description">
                      {item.description || "No description available"}
                    </p>
                  )}
                </div>

                <div className="item-detail__two-col">
                  <div>
                    <Label className="item-detail__field-label--icon">
                      <Boxes className="item-detail__meta-icon" />
                      Quantity
                    </Label>
                    {isEditing ? (
                      <Input
                        type="number"
                        value={editData.quantity || 0}
                        onChange={(e) => setEditData({ ...editData, quantity: parseInt(e.target.value) || 0 })}
                        data-testid="input-edit-quantity"
                      />
                    ) : (
                      <p className="item-detail__field-value--semibold" data-testid="text-quantity">
                        {item.quantity}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label className="item-detail__field-label--icon">
                      <AlertCircle className="item-detail__meta-icon" />
                      Condition
                    </Label>
                    {isEditing ? (
                      <Input
                        value={editData.condition || ""}
                        onChange={(e) => setEditData({ ...editData, condition: e.target.value })}
                        placeholder="e.g., New, Good, Fair"
                        data-testid="input-edit-condition"
                      />
                    ) : (
                      <p className="item-detail__field-value--medium" data-testid="text-condition">
                        {item.condition || "Not specified"}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <Label className="item-detail__field-label--icon">
                    <MapPin className="item-detail__meta-icon" />
                    Location
                  </Label>
                  {isEditing ? (
                    <Input
                      value={editData.location || ""}
                      onChange={(e) => setEditData({ ...editData, location: e.target.value })}
                      placeholder="e.g., Warehouse A, Shelf 1"
                      data-testid="input-edit-location"
                    />
                  ) : (
                    <p className="item-detail__field-value--medium" data-testid="text-location">
                      {item.location || "Not specified"}
                    </p>
                  )}
                </div>

                {isEditing ? (
                  <div>
                    <Label className="item-detail__field-label">
                      Replenishment Link
                    </Label>
                    <Input
                      value={editData.replenishmentLink || ""}
                      onChange={(e) => setEditData({ ...editData, replenishmentLink: e.target.value })}
                      placeholder="https://reorder.example.com"
                      data-testid="input-edit-replenishment-link"
                    />
                  </div>
                ) : item.replenishmentLink ? (
                  <div>
                    <Label className="item-detail__field-label">
                      Replenishment Link
                    </Label>
                    <a
                      href={item.replenishmentLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="item-detail__replenishment-link"
                      data-testid="link-replenishment"
                    >
                      <ExternalLink className="item-detail__meta-icon" />
                      Reorder Item
                    </a>
                  </div>
                ) : null}

                {isEditing && (
                  <div>
                    <Label className="item-detail__field-label--icon">
                      <ImageIcon className="item-detail__meta-icon" />
                      Image
                    </Label>
                    <div className="item-detail__image-fields">
                      <Input
                        value={editData.imageUrl || ""}
                        onChange={(e) => setEditData({ ...editData, imageUrl: e.target.value })}
                        placeholder="https://example.com/image.jpg"
                        data-testid="input-edit-image-url"
                      />
                      <div className="item-detail__image-upload-row">
                        <input
                          type="file"
                          ref={fileInputRef}
                          onChange={handleImageUpload}
                          accept="image/*"
                          className="item-detail__file-input-hidden"
                          data-testid="input-file-upload"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => fileInputRef.current?.click()}
                          data-testid="button-upload-image"
                        >
                          <Upload className="item-detail__btn-icon--upload" />
                          Upload Image
                        </Button>
                        <span className="item-detail__upload-hint">or paste a URL above</span>
                      </div>
                    </div>
                  </div>
                )}

                <div>
                  <Label className="item-detail__field-label--icon">
                    <Tag className="item-detail__meta-icon" />
                    Tags
                  </Label>
                  <div className="item-detail__tags-container" data-testid="container-tags">
                    {displayTags.length > 0 ? (
                      displayTags.map((tag) => (
                        <Badge
                          key={tag}
                          variant="secondary"
                          className={isEditing ? "item-detail__tag-badge--editable" : ""}
                          onClick={isEditing ? () => removeTag(tag) : undefined}
                          data-testid={`badge-tag-${tag}`}
                        >
                          {tag}
                          {isEditing && (
                            <X className="item-detail__tag-remove-icon" />
                          )}
                        </Badge>
                      ))
                    ) : (
                      !isEditing && <span className="item-detail__no-tags">No tags</span>
                    )}
                    {isEditing && (
                      <div className="item-detail__add-tag-row">
                        <Input
                          value={newTag}
                          onChange={(e) => setNewTag(e.target.value)}
                          onKeyDown={handleTagKeyDown}
                          placeholder="Add tag..."
                          className="item-detail__new-tag-input"
                          data-testid="input-new-tag"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="item-detail__add-tag-btn"
                          onClick={addTag}
                          data-testid="button-add-tag"
                        >
                          <Plus className="item-detail__btn-icon--with-gap-sm" />
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="item-detail__meta-card">
                <div className="item-detail__meta-content">
                  <div className="item-detail__meta-row">
                    {(isEditing || item.acquiredAt) && (
                      <div>
                        <div className="item-detail__meta-date-row">
                          <ShoppingCart className="item-detail__meta-icon" />
                          Acquired
                        </div>
                        {isEditing ? (
                          <Input
                            type="date"
                            value={editData.acquiredAt ? editData.acquiredAt.split('T')[0] : ""}
                            onChange={(e) => setEditData({ ...editData, acquiredAt: e.target.value || null })}
                            className="item-detail__meta-date-input"
                            data-testid="input-edit-acquired"
                          />
                        ) : (
                          <p className="item-detail__field-value--medium" data-testid="text-acquired-date">
                            {item.acquiredAt ? format(new Date(item.acquiredAt), "MMM d, yyyy") : "Not specified"}
                          </p>
                        )}
                      </div>
                    )}
                    {(isEditing || item.disposedAt) && (
                      <div>
                        <div className="item-detail__meta-date-row">
                          <PackageX className="item-detail__meta-icon" />
                          Disposed/Sold
                        </div>
                        {isEditing ? (
                          <Input
                            type="date"
                            value={editData.disposedAt ? editData.disposedAt.split('T')[0] : ""}
                            onChange={(e) => setEditData({ ...editData, disposedAt: e.target.value || null })}
                            className="item-detail__meta-date-input"
                            data-testid="input-edit-disposed"
                          />
                        ) : (
                          <p className="item-detail__field-value--medium" data-testid="text-disposed-date">
                            {item.disposedAt ? format(new Date(item.disposedAt), "MMM d, yyyy") : "Not specified"}
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="item-detail__meta-divider-row">
                    <div>
                      <div className="item-detail__meta-date-row">
                        <Calendar className="item-detail__meta-icon" />
                        Created
                      </div>
                      <p className="item-detail__field-value--medium" data-testid="text-created-date">
                        {format(createdDate, "MMM d, yyyy")}
                      </p>
                    </div>
                    <div>
                      <div className="item-detail__meta-date-row">
                        <Clock className="item-detail__meta-icon" />
                        Last Updated
                      </div>
                      <p className="item-detail__field-value--medium" data-testid="text-updated-date">
                        {format(updatedDate, "MMM d, yyyy 'at' h:mm a")}
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
