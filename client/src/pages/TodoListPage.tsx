import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { usePreferences } from "@/contexts/PreferencesContext";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, Plus, Trash2, Edit, CheckSquare, Filter, Loader2 } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Todo } from "@shared/schema";
import { NotebookTodoLayout } from "./components/NotebookTodoLayout";

export default function TodoListPage() {
  const { user } = useAuth();
  const { t, uiStyle } = usePreferences();
  
  // Notebook theme layout
  if (uiStyle === "notebook") {
    return <NotebookTodoLayout />;
  }
  const { toast } = useToast();
  const [, navigate] = useLocation();
  
  const [todos, setTodos] = useState<Todo[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | 'high' | 'medium' | 'low'>('all');
  const [newTodoTitle, setNewTodoTitle] = useState("");
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingTodo, setEditingTodo] = useState<Todo | null>(null);
  const [todoForm, setTodoForm] = useState({
    title: "",
    description: "",
    priority: 'medium' as 'low' | 'medium' | 'high',
    dueDate: "",
    completed: false,
  });

  useEffect(() => {
    if (user) {
      loadTodos();
    } else {
      setIsLoading(false);
    }
  }, [user]);

  const loadTodos = async () => {
    if (!user) return;
    try {
      setIsLoading(true);
      const res = await apiRequest("GET", "/api/todos");
      const data = await res.json();
      setTodos(data);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error?.message || "Failed to load todos",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const filteredTodos = todos.filter(todo => {
    if (filter === 'active' && todo.completed) return false;
    if (filter === 'completed' && !todo.completed) return false;
    if (priorityFilter !== 'all' && todo.priority !== priorityFilter) return false;
    return true;
  });

  const handleAddTodo = async () => {
    if (!newTodoTitle.trim()) return;
    try {
      const res = await apiRequest("POST", "/api/todos", {
        title: newTodoTitle.trim(),
        description: null,
        priority: 'medium',
        dueDate: null,
        completed: false,
      });
      const newTodo = await res.json();
      setTodos([...todos, newTodo]);
      setNewTodoTitle("");
      toast({ title: "Success", description: "Task created successfully" });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error?.message || "Failed to create task",
        variant: "destructive",
      });
    }
  };

  const handleToggleTodo = async (todo: Todo) => {
    try {
      const res = await apiRequest("PUT", `/api/todos/${todo.id}`, {
        completed: !todo.completed,
      });
      const updated = await res.json();
      setTodos(todos.map(t => t.id === todo.id ? updated : t));
    } catch (error: any) {
      toast({
        title: "Error",
        description: error?.message || "Failed to update task",
        variant: "destructive",
      });
    }
  };

  const handleEditTodo = (todo: Todo) => {
    setEditingTodo(todo);
    setTodoForm({
      title: todo.title,
      description: todo.description || "",
      priority: todo.priority,
      dueDate: todo.dueDate ? todo.dueDate.split('T')[0] : "",
      completed: todo.completed,
    });
    setEditDialogOpen(true);
  };

  const handleUpdateTodo = async () => {
    if (!editingTodo || !todoForm.title.trim()) return;
    try {
      const res = await apiRequest("PUT", `/api/todos/${editingTodo.id}`, {
        title: todoForm.title.trim(),
        description: todoForm.description || null,
        priority: todoForm.priority,
        dueDate: todoForm.dueDate || null,
        completed: todoForm.completed,
      });
      const updated = await res.json();
      setTodos(todos.map(t => t.id === editingTodo.id ? updated : t));
      setEditDialogOpen(false);
      setEditingTodo(null);
      toast({ title: "Success", description: "Task updated successfully" });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error?.message || "Failed to update task",
        variant: "destructive",
      });
    }
  };

  const handleDeleteTodo = async (id: number) => {
    try {
      await apiRequest("DELETE", `/api/todos/${id}`);
      setTodos(todos.filter(todo => todo.id !== id));
      toast({ title: "Success", description: "Task deleted successfully" });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error?.message || "Failed to delete task",
        variant: "destructive",
      });
    }
  };

  if (!user) {
    return (
      <div className="container mx-auto p-4 sm:p-6">
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <CheckSquare className="h-12 w-12 text-muted-foreground mb-4" />
            <h2 className="text-xl font-semibold mb-2">Authentication Required</h2>
            <p className="text-muted-foreground text-center">
              Please log in to access the To-Do List.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 sm:p-6 space-y-4 sm:space-y-6 max-w-7xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/")}
            aria-label="Back to landing page"
            className="text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="p-2 rounded-lg bg-primary/10">
            <CheckSquare className="h-6 w-6 sm:h-7 sm:w-7 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold">To-Do List</h1>
            <p className="text-sm text-muted-foreground hidden sm:block">
              Organize tasks, set priorities, and track your progress
            </p>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Tasks</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{todos.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Active</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {todos.filter(t => !t.completed).length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {todos.filter(t => t.completed).length}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Add Task Section */}
      <Card>
        <CardHeader>
          <CardTitle>Add New Task</CardTitle>
          <CardDescription>Create a new task to track</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            <Input
              placeholder="Enter task title..."
              value={newTodoTitle}
              onChange={(e) => setNewTodoTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handleAddTodo();
                }
              }}
              className="flex-1"
            />
            <Button onClick={handleAddTodo} disabled={!newTodoTitle.trim()}>
              <Plus className="h-4 w-4 mr-2" />
              Add Task
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <label className="text-sm font-medium mb-2 block">Status</label>
              <Select value={filter} onValueChange={(v: 'all' | 'active' | 'completed') => setFilter(v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Tasks</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex-1">
              <label className="text-sm font-medium mb-2 block">Priority</label>
              <Select value={priorityFilter} onValueChange={(v: 'all' | 'high' | 'medium' | 'low') => setPriorityFilter(v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Priorities</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tasks List */}
      <Card>
        <CardHeader>
          <CardTitle>Tasks</CardTitle>
          <CardDescription>
            {filteredTodos.length === 0 
              ? "No tasks found. Add a new task to get started!" 
              : `Showing ${filteredTodos.length} task${filteredTodos.length !== 1 ? 's' : ''}`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-12">
              <Loader2 className="h-8 w-8 mx-auto animate-spin text-muted-foreground" />
            </div>
          ) : filteredTodos.length === 0 ? (
            <div className="text-center py-12 space-y-2">
              <CheckSquare className="h-12 w-12 mx-auto text-muted-foreground/50" />
              <p className="text-muted-foreground">
                {filter === 'all' ? "No tasks yet. Add your first task above!" : "No tasks match your filters."}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredTodos.map((todo) => (
                <Card key={todo.id} className={todo.completed ? "opacity-60" : ""}>
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <Checkbox
                        checked={todo.completed}
                        onCheckedChange={() => handleToggleTodo(todo)}
                        className="mt-1"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className={`font-semibold ${todo.completed ? 'line-through text-muted-foreground' : ''}`}>
                            {todo.title}
                          </h3>
                          <Badge 
                            variant={
                              todo.priority === 'high' ? 'destructive' : 
                              todo.priority === 'medium' ? 'default' : 
                              'secondary'
                            }
                            className="text-xs"
                          >
                            {todo.priority}
                          </Badge>
                        </div>
                        {todo.description && (
                          <p className="text-sm text-muted-foreground">{todo.description}</p>
                        )}
                        {todo.dueDate && (
                          <p className="text-xs text-muted-foreground mt-1">
                            Due: {new Date(todo.dueDate).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEditTodo(todo)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteTodo(todo.id)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit Todo Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={(open) => {
        setEditDialogOpen(open);
        if (!open) {
          setEditingTodo(null);
          setTodoForm({ title: "", description: "", priority: 'medium', dueDate: "", completed: false });
        }
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Task</DialogTitle>
            <DialogDescription>Update task details</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-title">Title *</Label>
              <Input
                id="edit-title"
                value={todoForm.title}
                onChange={(e) => setTodoForm({ ...todoForm, title: e.target.value })}
                placeholder="Task title"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-description">Description</Label>
              <Textarea
                id="edit-description"
                value={todoForm.description}
                onChange={(e) => setTodoForm({ ...todoForm, description: e.target.value })}
                placeholder="Task description"
                rows={3}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-priority">Priority</Label>
              <Select
                value={todoForm.priority}
                onValueChange={(v: 'low' | 'medium' | 'high') => setTodoForm({ ...todoForm, priority: v })}
              >
                <SelectTrigger id="edit-priority">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-dueDate">Due Date</Label>
              <Input
                id="edit-dueDate"
                type="date"
                value={todoForm.dueDate}
                onChange={(e) => setTodoForm({ ...todoForm, dueDate: e.target.value })}
              />
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                id="edit-completed"
                checked={todoForm.completed}
                onCheckedChange={(checked) => setTodoForm({ ...todoForm, completed: checked === true })}
              />
              <Label htmlFor="edit-completed">Completed</Label>
            </div>
            <Button onClick={handleUpdateTodo} className="w-full" disabled={!todoForm.title.trim()}>
              Update Task
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
