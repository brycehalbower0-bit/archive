import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation, useRoute, Link } from "wouter";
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
  const [, navigate] = useLocation();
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
      <div className="min-h-screen bg-background p-4 md:p-8">
        <div className="max-w-4xl mx-auto">
          <Skeleton className="h-10 w-32 mb-6" />
          <div className="grid gap-6 md:grid-cols-2">
            <Skeleton className="h-64" />
            <div className="space-y-4">
              <Skeleton className="h-8 w-48" />
              <Skeleton className="h-20" />
              <Skeleton className="h-6 w-32" />
              <Skeleton className="h-6 w-40" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !item) {
    return (
      <div className="min-h-screen bg-background p-4 md:p-8">
        <div className="max-w-4xl mx-auto">
          <Link href="/">
            <Button variant="ghost" className="mb-6" data-testid="button-back">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Inventory
            </Button>
          </Link>
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <AlertCircle className="h-12 w-12 text-muted-foreground mb-4" />
              <h2 className="text-xl font-semibold mb-2">Item Not Found</h2>
              <p className="text-muted-foreground">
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
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <Link href="/">
          <Button variant="ghost" className="mb-6" data-testid="button-back">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Inventory
          </Button>
        </Link>

        <div className={`grid gap-6 ${hasImage ? 'md:grid-cols-2' : ''}`}>
          {hasImage && (
            <Card className="overflow-hidden">
              <CardContent className="p-0">
                {isEditing ? (
                  <div className="relative">
                    <img
                      src={editData.imageUrl || ""}
                      alt={editData.name || item.name}
                      className="w-full h-64 md:h-80 object-cover"
                      data-testid="img-item"
                    />
                    <Button
                      variant="secondary"
                      size="icon"
                      className="absolute top-2 right-2"
                      onClick={() => setEditData({ ...editData, imageUrl: null })}
                      data-testid="button-remove-image"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ) : (
                  <img
                    src={item.imageUrl!}
                    alt={item.name}
                    className="w-full h-64 md:h-80 object-cover"
                    data-testid="img-item"
                  />
                )}
              </CardContent>
            </Card>
          )}

          <div className={`space-y-6 ${!hasImage ? 'max-w-2xl mx-auto w-full' : ''}`}>
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-2 flex-1">
                    <div className="flex items-center gap-2">
                      {isEditing ? (
                        <div className="flex items-center gap-2">
                          <Hash className="h-3 w-3 text-muted-foreground" />
                          <Input
                            value={editData.userAssignedId || ""}
                            onChange={(e) => setEditData({ ...editData, userAssignedId: e.target.value })}
                            className="w-32 h-7 text-sm"
                            placeholder="Item ID"
                            data-testid="input-edit-id"
                          />
                        </div>
                      ) : (
                        <Badge variant="outline" data-testid="badge-item-id">
                          <Hash className="h-3 w-3 mr-1" />
                          {item.userAssignedId}
                        </Badge>
                      )}
                    </div>
                    {isEditing ? (
                      <Input
                        value={editData.name || ""}
                        onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                        className="text-xl font-semibold"
                        data-testid="input-edit-name"
                      />
                    ) : (
                      <CardTitle className="text-xl" data-testid="text-item-name">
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
                    <div className="flex gap-2">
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
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <>
                            <Save className="h-4 w-4 mr-1" />
                            Save
                          </>
                        )}
                      </Button>
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="text-muted-foreground text-sm mb-1 block">Description</Label>
                  {isEditing ? (
                    <Textarea
                      value={editData.description || ""}
                      onChange={(e) => setEditData({ ...editData, description: e.target.value })}
                      data-testid="input-edit-description"
                    />
                  ) : (
                    <p className="text-foreground" data-testid="text-description">
                      {item.description || "No description available"}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-muted-foreground text-sm mb-1 block">
                      <Boxes className="h-3 w-3 inline mr-1" />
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
                      <p className="font-semibold text-lg" data-testid="text-quantity">
                        {item.quantity}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label className="text-muted-foreground text-sm mb-1 block">
                      <AlertCircle className="h-3 w-3 inline mr-1" />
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
                      <p className="font-medium" data-testid="text-condition">
                        {item.condition || "Not specified"}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <Label className="text-muted-foreground text-sm mb-1 block">
                    <MapPin className="h-3 w-3 inline mr-1" />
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
                    <p className="font-medium" data-testid="text-location">
                      {item.location || "Not specified"}
                    </p>
                  )}
                </div>

                {isEditing ? (
                  <div>
                    <Label className="text-muted-foreground text-sm mb-1 block">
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
                    <Label className="text-muted-foreground text-sm mb-1 block">
                      Replenishment Link
                    </Label>
                    <a
                      href={item.replenishmentLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline flex items-center gap-1 text-sm font-medium"
                      data-testid="link-replenishment"
                    >
                      <ExternalLink className="h-3 w-3" />
                      Reorder Item
                    </a>
                  </div>
                ) : null}

                {isEditing && (
                  <div>
                    <Label className="text-muted-foreground text-sm mb-1 block">
                      <ImageIcon className="h-3 w-3 inline mr-1" />
                      Image
                    </Label>
                    <div className="space-y-2">
                      <Input
                        value={editData.imageUrl || ""}
                        onChange={(e) => setEditData({ ...editData, imageUrl: e.target.value })}
                        placeholder="https://example.com/image.jpg"
                        data-testid="input-edit-image-url"
                      />
                      <div className="flex items-center gap-2">
                        <input
                          type="file"
                          ref={fileInputRef}
                          onChange={handleImageUpload}
                          accept="image/*"
                          className="hidden"
                          data-testid="input-file-upload"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => fileInputRef.current?.click()}
                          data-testid="button-upload-image"
                        >
                          <Upload className="h-4 w-4 mr-1" />
                          Upload Image
                        </Button>
                        <span className="text-xs text-muted-foreground">or paste a URL above</span>
                      </div>
                    </div>
                  </div>
                )}

                <div>
                  <Label className="text-muted-foreground text-sm mb-2 block">
                    <Tag className="h-3 w-3 inline mr-1" />
                    Tags
                  </Label>
                  <div className="flex flex-wrap gap-2" data-testid="container-tags">
                    {displayTags.length > 0 ? (
                      displayTags.map((tag) => (
                        <Badge 
                          key={tag} 
                          variant="secondary" 
                          className={isEditing ? "cursor-pointer group" : ""}
                          onClick={isEditing ? () => removeTag(tag) : undefined}
                          data-testid={`badge-tag-${tag}`}
                        >
                          {tag}
                          {isEditing && (
                            <X className="h-3 w-3 ml-1 opacity-50 group-hover:opacity-100" />
                          )}
                        </Badge>
                      ))
                    ) : (
                      !isEditing && <span className="text-muted-foreground text-sm">No tags</span>
                    )}
                    {isEditing && (
                      <div className="flex items-center gap-1">
                        <Input
                          value={newTag}
                          onChange={(e) => setNewTag(e.target.value)}
                          onKeyDown={handleTagKeyDown}
                          placeholder="Add tag..."
                          className="w-24 h-6 text-xs"
                          data-testid="input-new-tag"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6"
                          onClick={addTag}
                          data-testid="button-add-tag"
                        >
                          <Plus className="h-3 w-3" />
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="py-4">
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    {(isEditing || item.acquiredAt) && (
                      <div>
                        <div className="flex items-center text-muted-foreground mb-1">
                          <ShoppingCart className="h-3 w-3 mr-1" />
                          Acquired
                        </div>
                        {isEditing ? (
                          <Input
                            type="date"
                            value={editData.acquiredAt ? editData.acquiredAt.split('T')[0] : ""}
                            onChange={(e) => setEditData({ ...editData, acquiredAt: e.target.value || null })}
                            className="h-8"
                            data-testid="input-edit-acquired"
                          />
                        ) : (
                          <p className="font-medium" data-testid="text-acquired-date">
                            {item.acquiredAt ? format(new Date(item.acquiredAt), "MMM d, yyyy") : "Not specified"}
                          </p>
                        )}
                      </div>
                    )}
                    {(isEditing || item.disposedAt) && (
                      <div>
                        <div className="flex items-center text-muted-foreground mb-1">
                          <PackageX className="h-3 w-3 mr-1" />
                          Disposed/Sold
                        </div>
                        {isEditing ? (
                          <Input
                            type="date"
                            value={editData.disposedAt ? editData.disposedAt.split('T')[0] : ""}
                            onChange={(e) => setEditData({ ...editData, disposedAt: e.target.value || null })}
                            className="h-8"
                            data-testid="input-edit-disposed"
                          />
                        ) : (
                          <p className="font-medium" data-testid="text-disposed-date">
                            {item.disposedAt ? format(new Date(item.disposedAt), "MMM d, yyyy") : "Not specified"}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                  
                  <div className="border-t pt-4 grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <div className="flex items-center text-muted-foreground mb-1">
                        <Calendar className="h-3 w-3 mr-1" />
                        Created
                      </div>
                      <p className="font-medium" data-testid="text-created-date">
                        {format(createdDate, "MMM d, yyyy")}
                      </p>
                    </div>
                    <div>
                      <div className="flex items-center text-muted-foreground mb-1">
                        <Clock className="h-3 w-3 mr-1" />
                        Last Updated
                      </div>
                      <p className="font-medium" data-testid="text-updated-date">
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
