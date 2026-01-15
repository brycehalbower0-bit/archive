import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, type ItemInput, type ItemResponse } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";

// Action logger for tracking frontend/backend sync
function logAction(action: string, phase: 'start' | 'success' | 'error', details?: Record<string, unknown>) {
  const timestamp = new Date().toISOString();
  const prefix = phase === 'start' ? '[ACTION START]' : phase === 'success' ? '[ACTION COMPLETE]' : '[ACTION ERROR]';
  console.log(`${prefix} ${timestamp} | ${action}`, details || '');
}

export function useItems(search?: string) {
  return useQuery({
    queryKey: [api.items.list.path, search],
    queryFn: async () => {
      logAction('FETCH_ITEMS', 'start', { search });
      try {
        const url = search 
          ? buildUrl(api.items.list.path) + `?search=${encodeURIComponent(search)}`
          : api.items.list.path;
        
        const res = await fetch(url, { 
          credentials: "include",
          cache: "no-store",
        });
        
        if (!res.ok) {
          let errorMessage = "Failed to fetch items";
          try {
            const errorData = await res.json();
            errorMessage = errorData.message || errorMessage;
          } catch {
            // If JSON parsing fails, use default message
          }
          logAction('FETCH_ITEMS', 'error', { status: res.status, message: errorMessage });
          throw new Error(errorMessage);
        }
        
        const json = await res.json();
        const data = api.items.list.responses[200].parse(json);
        logAction('FETCH_ITEMS', 'success', { count: data.length });
        return data;
      } catch (error) {
        if (error instanceof TypeError && error.message.includes("fetch")) {
          logAction('FETCH_ITEMS', 'error', { network: true });
          throw new Error("Network error: Unable to connect to server");
        }
        throw error;
      }
    },
  });
}

export function useItem(id: number) {
  return useQuery({
    queryKey: [api.items.get.path, id],
    queryFn: async () => {
      logAction('FETCH_ITEM', 'start', { id });
      const url = buildUrl(api.items.get.path, { id });
      const res = await fetch(url, { credentials: "include" });
      if (res.status === 404) {
        logAction('FETCH_ITEM', 'success', { id, found: false });
        return null;
      }
      if (!res.ok) {
        logAction('FETCH_ITEM', 'error', { id, status: res.status });
        throw new Error("Failed to fetch item");
      }
      const data = api.items.get.responses[200].parse(await res.json());
      logAction('FETCH_ITEM', 'success', { id, found: true });
      return data;
    },
    enabled: !!id,
  });
}

export function useCreateItem() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: ItemInput) => {
      logAction('CREATE_ITEM', 'start', { name: data.name, userAssignedId: data.userAssignedId });
      const validated = api.items.create.input.parse(data);
      const res = await fetch(api.items.create.path, {
        method: api.items.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });

      if (!res.ok) {
        if (res.status === 400) {
          const error = api.items.create.responses[400].parse(await res.json());
          logAction('CREATE_ITEM', 'error', { message: error.message });
          throw new Error(error.message);
        }
        logAction('CREATE_ITEM', 'error', { status: res.status });
        throw new Error("Failed to create item");
      }
      const result = api.items.create.responses[201].parse(await res.json());
      logAction('CREATE_ITEM', 'success', { id: result.id, name: result.name });
      return result;
    },
    onSuccess: (data) => {
      // Wait and check: verify the item appears in the list after a brief delay
      setTimeout(async () => {
        logAction('VERIFY_CREATE', 'start', { id: data.id });
        try {
          const res = await fetch(buildUrl(api.items.get.path, { id: data.id }), { credentials: "include" });
          if (res.ok) {
            logAction('VERIFY_CREATE', 'success', { id: data.id, verified: true });
          } else {
            logAction('VERIFY_CREATE', 'error', { id: data.id, verified: false });
          }
        } catch (e) {
          logAction('VERIFY_CREATE', 'error', { id: data.id, error: String(e) });
        }
      }, 500);

      queryClient.invalidateQueries({ queryKey: [api.items.list.path] });
      toast({
        title: "Item created",
        description: "Successfully added to inventory.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}

export function useUpdateItem() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: number } & Partial<ItemInput>) => {
      logAction('UPDATE_ITEM', 'start', { id, updates });
      const validated = api.items.update.input.parse(updates);
      const url = buildUrl(api.items.update.path, { id });
      
      const res = await fetch(url, {
        method: api.items.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });

      if (!res.ok) {
        if (res.status === 400) {
          const error = api.items.update.responses[400].parse(await res.json());
          logAction('UPDATE_ITEM', 'error', { id, message: error.message });
          throw new Error(error.message);
        }
        if (res.status === 404) {
          logAction('UPDATE_ITEM', 'error', { id, message: 'Not found' });
          throw new Error("Item not found");
        }
        logAction('UPDATE_ITEM', 'error', { id, status: res.status });
        throw new Error("Failed to update item");
      }
      const result = api.items.update.responses[200].parse(await res.json());
      logAction('UPDATE_ITEM', 'success', { id: result.id, name: result.name });
      return result;
    },
    onSuccess: (data) => {
      // Wait and check: verify the update persisted
      setTimeout(async () => {
        logAction('VERIFY_UPDATE', 'start', { id: data.id });
        try {
          const res = await fetch(buildUrl(api.items.get.path, { id: data.id }), { credentials: "include" });
          if (res.ok) {
            const item = await res.json();
            logAction('VERIFY_UPDATE', 'success', { id: data.id, currentName: item.name, verified: true });
          } else {
            logAction('VERIFY_UPDATE', 'error', { id: data.id, verified: false });
          }
        } catch (e) {
          logAction('VERIFY_UPDATE', 'error', { id: data.id, error: String(e) });
        }
      }, 500);

      queryClient.invalidateQueries({ queryKey: [api.items.list.path] });
      toast({
        title: "Item updated",
        description: "Changes saved successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}

export function useDeleteItem() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: number) => {
      logAction('DELETE_ITEM', 'start', { id });
      const url = buildUrl(api.items.delete.path, { id });
      const res = await fetch(url, { 
        method: api.items.delete.method, 
        credentials: "include" 
      });

      if (res.status === 404) {
        logAction('DELETE_ITEM', 'error', { id, message: 'Not found' });
        throw new Error("Item not found");
      }
      if (!res.ok) {
        logAction('DELETE_ITEM', 'error', { id, status: res.status });
        throw new Error("Failed to delete item");
      }
      logAction('DELETE_ITEM', 'success', { id });
      return id;
    },
    onSuccess: (deletedId) => {
      // Wait and check: verify the item is really gone
      setTimeout(async () => {
        logAction('VERIFY_DELETE', 'start', { id: deletedId });
        try {
          const res = await fetch(buildUrl(api.items.get.path, { id: deletedId }), { credentials: "include" });
          if (res.status === 404) {
            logAction('VERIFY_DELETE', 'success', { id: deletedId, deleted: true });
          } else {
            logAction('VERIFY_DELETE', 'error', { id: deletedId, deleted: false, stillExists: true });
          }
        } catch (e) {
          logAction('VERIFY_DELETE', 'error', { id: deletedId, error: String(e) });
        }
      }, 500);

      queryClient.invalidateQueries({ queryKey: [api.items.list.path] });
      toast({
        title: "Item deleted",
        description: "Removed from inventory.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}
