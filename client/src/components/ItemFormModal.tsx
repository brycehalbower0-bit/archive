import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { insertItemSchema } from "@shared/schema";
import { useCreateItem, useUpdateItem } from "@/hooks/use-items";
import { type Item } from "@shared/schema";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import "./ItemFormModal.css";

// Frontend schema extends DB schema to handle tags as string first
const formSchema = insertItemSchema.extend({
  tagsString: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

interface ItemFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  itemToEdit?: Item | null;
}

export function ItemFormModal({ open, onOpenChange, itemToEdit }: ItemFormModalProps) {
  const createItem = useCreateItem();
  const updateItem = useUpdateItem();

  const isEditing = !!itemToEdit;
  const isPending = createItem.isPending || updateItem.isPending;

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      userAssignedId: "",
      name: "",
      description: "",
      quantity: 0,
      tags: [],
      tagsString: "",
    },
  });

  useEffect(() => {
    if (itemToEdit) {
      form.reset({
        userAssignedId: itemToEdit.userAssignedId,
        name: itemToEdit.name,
        description: itemToEdit.description || "",
        quantity: itemToEdit.quantity,
        tags: itemToEdit.tags || [],
        tagsString: itemToEdit.tags?.join(", ") || "",
      });
    } else {
      form.reset({
        userAssignedId: "",
        name: "",
        description: "",
        quantity: 0,
        tags: [],
        tagsString: "",
      });
    }
  }, [itemToEdit, form, open]);

  const onSubmit = (values: FormValues) => {
    // Convert tags string to array
    const tagsArray = values.tagsString
      ? values.tagsString.split(",").map(t => t.trim()).filter(Boolean)
      : [];

    const payload = {
      ...values,
      tags: tagsArray,
      // Ensure description is null if empty string to match DB preference if needed, or keep string
      description: values.description || null,
    };

    if (isEditing && itemToEdit) {
      updateItem.mutate(
        { id: itemToEdit.id, ...payload },
        { onSuccess: () => onOpenChange(false) }
      );
    } else {
      createItem.mutate(payload, { onSuccess: () => onOpenChange(false) });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="item-form-modal__content">
        <DialogHeader>
          <DialogTitle className="item-form-modal__title font-display">
            {isEditing ? "Edit Item" : "Add New Item"}
          </DialogTitle>
          <DialogDescription className="item-form-modal__description">
            {isEditing ? "Modify the details of your inventory item." : "Fill in the details to track a new item."}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="item-form-modal__form">

            <div className="item-form-modal__row-2col">
              <FormField
                control={form.control}
                name="userAssignedId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="item-form-modal__label">ID / SKU</FormLabel>
                    <FormControl>
                      <Input placeholder="SKU-123" data-testid="input-item-id" {...field} className="glass-input item-form-modal__input" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="quantity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="item-form-modal__label">Quantity</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        data-testid="input-quantity"
                        {...field}
                        onChange={e => field.onChange(parseInt(e.target.value) || 0)}
                        className="glass-input item-form-modal__input"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="item-form-modal__label">Item Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Mechanical Keyboard" data-testid="input-item-name" {...field} className="glass-input item-form-modal__input" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="item-form-modal__label">Description</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Enter details about this item..."
                      data-testid="input-description"
                      className="item-form-modal__textarea glass-input item-form-modal__input"
                      {...field}
                      value={field.value ?? ''}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="tagsString"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="item-form-modal__label">Tags</FormLabel>
                  <FormControl>
                    <Input placeholder="electronics, office, urgent" data-testid="input-tags" {...field} className="glass-input item-form-modal__input" />
                  </FormControl>
                  <p className="item-form-modal__tags-hint">Separate tags with commas</p>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter className="item-form-modal__footer">
              <Button type="button" variant="ghost" data-testid="button-cancel" onClick={() => onOpenChange(false)} className="item-form-modal__cancel">
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isPending}
                data-testid="button-save"
                className="item-form-modal__submit"
              >
                {isPending && <Loader2 className="item-form-modal__spinner" />}
                {isEditing ? "Save Changes" : "Create Item"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
