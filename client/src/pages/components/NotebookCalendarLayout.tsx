import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { usePreferences } from "@/contexts/PreferencesContext";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Calendar as CalendarIcon, ArrowLeft, Plus, ChevronLeft, ChevronRight, CalendarDays, Trash2, Edit } from "lucide-react";
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays, isSameMonth, isSameDay, addMonths, subMonths, parseISO } from "date-fns";
import type { CalendarEvent } from "@shared/schema";
import {
  NotebookPage,
  NotebookPanel,
  NotebookCard,
  NotebookButton,
  NotebookBadge,
  NotebookInput,
} from "@/ui/notebook";

export function NotebookCalendarLayout() {
  const { user } = useAuth();
  const { t } = usePreferences();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [eventDialogOpen, setEventDialogOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [eventForm, setEventForm] = useState({
    title: "",
    description: "",
    date: new Date().toISOString().split('T')[0],
    time: "",
  });

  useEffect(() => {
    if (user) {
      loadEvents();
    } else {
      setIsLoading(false);
    }
  }, [user]);

  const loadEvents = async () => {
    if (!user) return;
    try {
      setIsLoading(true);
      const monthStart = startOfMonth(currentDate).toISOString().split('T')[0];
      const monthEnd = endOfMonth(currentDate).toISOString().split('T')[0];
      const res = await apiRequest("GET", `/api/calendar/events?startDate=${monthStart}&endDate=${monthEnd}`);
      const data = await res.json();
      setEvents(data);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error?.message || "Failed to load events",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      loadEvents();
    }
  }, [currentDate, user]);

  const getEventsForDate = (date: Date) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    return events.filter(event => event.date === dateStr);
  };

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const calendarStart = startOfWeek(monthStart);
  const calendarEnd = endOfWeek(monthEnd);

  const days = [];
  let day = calendarStart;
  while (day <= calendarEnd) {
    days.push(day);
    day = addDays(day, 1);
  }

  const previousMonth = () => setCurrentDate(subMonths(currentDate, 1));
  const nextMonth = () => setCurrentDate(addMonths(currentDate, 1));

  const handleCreateEvent = () => {
    setEditingEvent(null);
    setEventForm({
      title: "",
      description: "",
      date: selectedDate ? format(selectedDate, 'yyyy-MM-dd') : new Date().toISOString().split('T')[0],
      time: "",
    });
    setEventDialogOpen(true);
  };

  const handleEditEvent = (event: CalendarEvent) => {
    setEditingEvent(event);
    setEventForm({
      title: event.title,
      description: event.description || "",
      date: event.date,
      time: event.time || "",
    });
    setEventDialogOpen(true);
  };

  const handleSaveEvent = async () => {
    if (!eventForm.title.trim()) return;
    try {
      if (editingEvent) {
        const res = await apiRequest("PUT", `/api/calendar/events/${editingEvent.id}`, {
          title: eventForm.title.trim(),
          description: eventForm.description || null,
          date: eventForm.date,
          time: eventForm.time || null,
        });
        const updated = await res.json();
        setEvents(events.map(e => e.id === editingEvent.id ? updated : e));
        toast({ title: "Success", description: "Event updated successfully" });
      } else {
        const res = await apiRequest("POST", "/api/calendar/events", {
          title: eventForm.title.trim(),
          description: eventForm.description || null,
          date: eventForm.date,
          time: eventForm.time || null,
        });
        const newEvent = await res.json();
        setEvents([...events, newEvent]);
        toast({ title: "Success", description: "Event created successfully" });
      }
      setEventDialogOpen(false);
      setEditingEvent(null);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error?.message || "Failed to save event",
        variant: "destructive",
      });
    }
  };

  const handleDeleteEvent = async (id: number) => {
    try {
      await apiRequest("DELETE", `/api/calendar/events/${id}`);
      setEvents(events.filter(e => e.id !== id));
      toast({ title: "Success", description: "Event deleted successfully" });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error?.message || "Failed to delete event",
        variant: "destructive",
      });
    }
  };

  if (!user) {
    return (
      <NotebookPage>
        <div className="p-6 sm:p-12">
          <NotebookPanel elevation={2}>
            <div className="flex flex-col items-center justify-center py-12">
              <CalendarIcon className="h-12 w-12 text-[var(--nb-ink-muted)] mb-4" />
              <h2 className="text-xl font-semibold mb-2 text-[var(--nb-ink)]">Authentication Required</h2>
              <p className="text-[var(--nb-ink-muted)] text-center">
                Please log in to access the Calendar.
              </p>
            </div>
          </NotebookPanel>
        </div>
      </NotebookPage>
    );
  }

  const selectedDateEvents = selectedDate ? getEventsForDate(selectedDate) : [];
  const eventsWithDates = events.map(event => ({
    ...event,
    dateObj: parseISO(event.date),
  }));

  return (
    <NotebookPage>
      <div className="min-h-screen p-6 sm:p-12">
        <div className="max-w-7xl mx-auto space-y-8">
          {/* Header */}
          <NotebookPanel elevation={2}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <NotebookButton variant="outline" onClick={() => navigate("/")} className="h-9 w-9 p-0">
                  <ArrowLeft className="h-5 w-5" />
                </NotebookButton>
                <CalendarIcon className="h-8 w-8 text-[var(--nb-ink)]" />
                <div>
                  <h1 className="text-3xl font-bold text-[var(--nb-ink)]">Calendar</h1>
                  <p className="text-sm text-[var(--nb-ink-muted)]">
                    Schedule events, manage appointments, and track important dates
                  </p>
                </div>
              </div>
              <NotebookButton onClick={handleCreateEvent}>
                <Plus className="h-4 w-4 mr-2" />
                New Event
              </NotebookButton>
            </div>
          </NotebookPanel>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Calendar Grid */}
            <NotebookPanel elevation={1} className="lg:col-span-2">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-2xl font-bold text-[var(--nb-ink)]">
                  {format(currentDate, "MMMM yyyy")}
                </h2>
                <div className="flex gap-2">
                  <NotebookButton variant="outline" onClick={previousMonth} className="h-9 w-9 p-0">
                    <ChevronLeft className="h-4 w-4" />
                  </NotebookButton>
                  <NotebookButton variant="outline" onClick={nextMonth} className="h-9 w-9 p-0">
                    <ChevronRight className="h-4 w-4" />
                  </NotebookButton>
                  <NotebookButton variant="outline" onClick={() => setCurrentDate(new Date())}>
                    Today
                  </NotebookButton>
                </div>
              </div>

              <div className="space-y-2">
                {/* Day Headers */}
                <div className="grid grid-cols-7 gap-1 mb-2">
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                    <div key={day} className="text-center text-sm font-medium text-[var(--nb-ink-muted)] py-2">
                      {day}
                    </div>
                  ))}
                </div>
                
                {/* Calendar Days */}
                <div className="grid grid-cols-7 gap-1">
                  {days.map((day, index) => {
                    const dayEvents = getEventsForDate(day);
                    const isCurrentMonth = isSameMonth(day, currentDate);
                    const isToday = isSameDay(day, new Date());
                    const isSelected = selectedDate && isSameDay(day, selectedDate);
                    
                    return (
                      <button
                        key={index}
                        onClick={() => setSelectedDate(day)}
                        className={cn(
                          "aspect-square p-2 rounded-lg border-2 transition-all text-sm relative nb-paper nb-elev-0",
                          isCurrentMonth ? 'bg-[var(--nb-surface)]' : 'bg-[var(--nb-surface-2)]/50 text-[var(--nb-ink-muted)]',
                          isToday && 'ring-2 ring-[var(--nb-accent-2)]',
                          isSelected && 'bg-[var(--nb-accent)] text-[var(--nb-ink)] border-[var(--nb-accent-2)] shadow-lg',
                          !isSelected && isCurrentMonth && 'hover:bg-[var(--nb-surface-2)] hover:shadow-md hover:-translate-y-0.5',
                          "flex flex-col items-start justify-start"
                        )}
                      >
                        <span className={cn(isSelected && 'text-[var(--nb-ink)]')}>
                          {format(day, 'd')}
                        </span>
                        {dayEvents.length > 0 && (
                          <div className="flex flex-wrap gap-0.5 mt-1">
                            {dayEvents.slice(0, 2).map((event) => (
                              <div
                                key={event.id}
                                className="h-1.5 w-1.5 rounded-full bg-[var(--nb-accent-2)]"
                                title={event.title}
                              />
                            ))}
                            {dayEvents.length > 2 && (
                              <span className="text-xs">+{dayEvents.length - 2}</span>
                            )}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </NotebookPanel>

            {/* Sidebar */}
            <div className="space-y-4">
              <NotebookPanel elevation={1}>
                <h3 className="text-xl font-bold text-[var(--nb-ink)] mb-2">Selected Date</h3>
                <p className="text-sm text-[var(--nb-ink-muted)] mb-4">
                  {selectedDate ? format(selectedDate, "EEEE, MMMM d, yyyy") : "Select a date"}
                </p>
                {selectedDate ? (
                  selectedDateEvents.length > 0 ? (
                    <div className="space-y-3">
                      {selectedDateEvents.map((event) => (
                        <NotebookCard key={event.id} elevation={0} className="nb-pasted p-3">
                          <div className="flex items-start gap-2">
                            <CalendarDays className="h-4 w-4 mt-0.5 text-[var(--nb-accent-2)] flex-shrink-0" />
                            <div className="flex-1 min-w-0">
                              <h4 className="font-semibold text-sm text-[var(--nb-ink)]">{event.title}</h4>
                              {event.time && (
                                <p className="text-xs text-[var(--nb-ink-muted)]">{event.time}</p>
                              )}
                              {event.description && (
                                <p className="text-xs text-[var(--nb-ink-muted)] mt-1">{event.description}</p>
                              )}
                            </div>
                            <div className="flex gap-1">
                              <NotebookButton variant="outline" onClick={() => handleEditEvent(event)} className="h-6 w-6 p-0">
                                <Edit className="h-3 w-3" />
                              </NotebookButton>
                              <NotebookButton variant="outline" onClick={() => handleDeleteEvent(event.id)} className="h-6 w-6 p-0 text-red-600">
                                <Trash2 className="h-3 w-3" />
                              </NotebookButton>
                            </div>
                          </div>
                        </NotebookCard>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-[var(--nb-ink-muted)] text-sm">
                      No events scheduled
                    </div>
                  )
                ) : (
                  <div className="text-center py-8 text-[var(--nb-ink-muted)] text-sm">
                    Select a date to view events
                  </div>
                )}
              </NotebookPanel>

              {/* Upcoming Events */}
              <NotebookPanel elevation={1}>
                <h3 className="text-xl font-bold text-[var(--nb-ink)] mb-2">Upcoming Events</h3>
                <p className="text-sm text-[var(--nb-ink-muted)] mb-4">Next 5 events</p>
                {eventsWithDates
                  .filter(event => event.dateObj >= new Date())
                  .sort((a, b) => a.dateObj.getTime() - b.dateObj.getTime())
                  .slice(0, 5)
                  .length > 0 ? (
                  <div className="space-y-2">
                    {eventsWithDates
                      .filter(event => event.dateObj >= new Date())
                      .sort((a, b) => a.dateObj.getTime() - b.dateObj.getTime())
                      .slice(0, 5)
                      .map((event) => (
                        <div key={event.id} className="flex items-center gap-2 p-2 rounded-lg border-2 border-[var(--nb-border)] nb-paper nb-elev-0">
                          <NotebookBadge variant="outline" className="text-xs">
                            {format(event.dateObj, "MMM d")}
                          </NotebookBadge>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium truncate text-[var(--nb-ink)]">{event.title}</p>
                            {event.time && (
                              <p className="text-xs text-[var(--nb-ink-muted)]">{event.time}</p>
                            )}
                          </div>
                        </div>
                      ))}
                  </div>
                ) : (
                  <div className="text-center py-4 text-[var(--nb-ink-muted)] text-sm">
                    No upcoming events
                  </div>
                )}
              </NotebookPanel>
            </div>
          </div>

          {/* Event Dialog */}
          <Dialog open={eventDialogOpen} onOpenChange={(open) => {
            setEventDialogOpen(open);
            if (!open) {
              setEditingEvent(null);
              setEventForm({ title: "", description: "", date: new Date().toISOString().split('T')[0], time: "" });
            }
          }}>
            <DialogContent className="bg-[var(--nb-surface)] border-2 border-[var(--nb-border)]">
              <DialogHeader>
                <DialogTitle className="text-[var(--nb-ink)]">{editingEvent ? "Edit Event" : "New Event"}</DialogTitle>
                <DialogDescription className="text-[var(--nb-ink-muted)]">
                  {editingEvent ? "Update event details" : "Create a new calendar event"}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="event-title" className="text-[var(--nb-ink)]">Title *</Label>
                  <NotebookInput
                    id="event-title"
                    value={eventForm.title}
                    onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
                    placeholder="Event title"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="event-description" className="text-[var(--nb-ink)]">Description</Label>
                  <Textarea
                    id="event-description"
                    value={eventForm.description}
                    onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
                    placeholder="Event description"
                    rows={3}
                    className="bg-[var(--nb-surface)] border-2 border-[var(--nb-border)] text-[var(--nb-ink)]"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="event-date" className="text-[var(--nb-ink)]">Date *</Label>
                  <NotebookInput
                    id="event-date"
                    type="date"
                    value={eventForm.date}
                    onChange={(e) => setEventForm({ ...eventForm, date: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="event-time" className="text-[var(--nb-ink)]">Time</Label>
                  <NotebookInput
                    id="event-time"
                    type="time"
                    value={eventForm.time}
                    onChange={(e) => setEventForm({ ...eventForm, time: e.target.value })}
                  />
                </div>
                <NotebookButton onClick={handleSaveEvent} className="w-full" disabled={!eventForm.title.trim()}>
                  {editingEvent ? "Update Event" : "Create Event"}
                </NotebookButton>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </NotebookPage>
  );
}
