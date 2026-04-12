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
import "./NotebookCalendarLayout.css";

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
        <div className="nb-cal-auth-required">
          <NotebookPanel elevation={2}>
            <div className="nb-cal-auth-center">
              <CalendarIcon className="nb-cal-auth-icon" />
              <h2 className="nb-cal-auth-title">Authentication Required</h2>
              <p className="nb-cal-auth-text">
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
      <div className="nb-cal-wrapper">
        <div className="nb-cal-inner">
          {/* Header */}
          <NotebookPanel elevation={2}>
            <div className="nb-cal-header-row">
              <div className="nb-cal-header-left">
                <NotebookButton variant="outline" onClick={() => navigate("/")} className="nb-cal-back-btn">
                  <ArrowLeft className="nb-cal-icon-md" />
                </NotebookButton>
                <CalendarIcon className="nb-cal-icon-lg" />
                <div className="nb-cal-title-block">
                  <h1 className="nb-cal-title">Calendar</h1>
                  <p className="nb-cal-subtitle">
                    Schedule events, manage appointments, and track important dates
                  </p>
                </div>
              </div>
              <NotebookButton onClick={handleCreateEvent}>
                <Plus className="nb-cal-icon-sm nb-cal-icon-sm--mr" />
                New Event
              </NotebookButton>
            </div>
          </NotebookPanel>

          <div className="nb-cal-grid">
            {/* Calendar Grid */}
            <NotebookPanel elevation={1} className="nb-cal-panel">
              <div className="nb-cal-month-nav">
                <h2 className="nb-cal-month-title">
                  {format(currentDate, "MMMM yyyy")}
                </h2>
                <div className="nb-cal-nav-buttons">
                  <NotebookButton variant="outline" onClick={previousMonth} className="nb-cal-nav-btn">
                    <ChevronLeft className="nb-cal-icon-sm" />
                  </NotebookButton>
                  <NotebookButton variant="outline" onClick={nextMonth} className="nb-cal-nav-btn">
                    <ChevronRight className="nb-cal-icon-sm" />
                  </NotebookButton>
                  <NotebookButton variant="outline" onClick={() => setCurrentDate(new Date())}>
                    Today
                  </NotebookButton>
                </div>
              </div>

              <div className="nb-cal-days-area">
                {/* Day Headers */}
                <div className="nb-cal-day-headers">
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                    <div key={day} className="nb-cal-day-header">
                      {day}
                    </div>
                  ))}
                </div>

                {/* Calendar Days */}
                <div className="nb-cal-days-grid">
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
                          "nb-cal-day nb-paper nb-elev-0",
                          isCurrentMonth ? "nb-cal-day--current-month" : "nb-cal-day--other-month",
                          isToday && "nb-cal-day--today",
                          isSelected && "nb-cal-day--selected",
                        )}
                      >
                        <span>
                          {format(day, 'd')}
                        </span>
                        {dayEvents.length > 0 && (
                          <div className="nb-cal-day__dots">
                            {dayEvents.slice(0, 2).map((event) => (
                              <div
                                key={event.id}
                                className="nb-cal-day__dot"
                                title={event.title}
                              />
                            ))}
                            {dayEvents.length > 2 && (
                              <span className="nb-cal-day__overflow">+{dayEvents.length - 2}</span>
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
            <div className="nb-cal-sidebar">
              <NotebookPanel elevation={1}>
                <h3 className="nb-cal-section-title">Selected Date</h3>
                <p className="nb-cal-section-subtitle">
                  {selectedDate ? format(selectedDate, "EEEE, MMMM d, yyyy") : "Select a date"}
                </p>
                {selectedDate ? (
                  selectedDateEvents.length > 0 ? (
                    <div className="nb-cal-events-list">
                      {selectedDateEvents.map((event) => (
                        <NotebookCard key={event.id} elevation={0} className="nb-pasted nb-cal-event-card-wrap">
                          <div className="nb-cal-event-card">
                            <CalendarDays className="nb-cal-event-icon nb-cal-icon-sm" />
                            <div className="nb-cal-event-body">
                              <h4 className="nb-cal-event-title">{event.title}</h4>
                              {event.time && (
                                <p className="nb-cal-event-time">{event.time}</p>
                              )}
                              {event.description && (
                                <p className="nb-cal-event-desc">{event.description}</p>
                              )}
                            </div>
                            <div className="nb-cal-event-actions">
                              <NotebookButton variant="outline" onClick={() => handleEditEvent(event)} className="nb-cal-event-action-btn">
                                <Edit className="nb-cal-icon-xs" />
                              </NotebookButton>
                              <NotebookButton variant="outline" onClick={() => handleDeleteEvent(event.id)} className="nb-cal-event-delete-btn">
                                <Trash2 className="nb-cal-icon-xs" />
                              </NotebookButton>
                            </div>
                          </div>
                        </NotebookCard>
                      ))}
                    </div>
                  ) : (
                    <div className="nb-cal-empty-state">
                      No events scheduled
                    </div>
                  )
                ) : (
                  <div className="nb-cal-empty-state">
                    Select a date to view events
                  </div>
                )}
              </NotebookPanel>

              {/* Upcoming Events */}
              <NotebookPanel elevation={1}>
                <h3 className="nb-cal-section-title">Upcoming Events</h3>
                <p className="nb-cal-section-subtitle">Next 5 events</p>
                {eventsWithDates
                  .filter(event => event.dateObj >= new Date())
                  .sort((a, b) => a.dateObj.getTime() - b.dateObj.getTime())
                  .slice(0, 5)
                  .length > 0 ? (
                  <div className="nb-cal-upcoming-list">
                    {eventsWithDates
                      .filter(event => event.dateObj >= new Date())
                      .sort((a, b) => a.dateObj.getTime() - b.dateObj.getTime())
                      .slice(0, 5)
                      .map((event) => (
                        <div key={event.id} className="nb-cal-upcoming-item nb-paper nb-elev-0">
                          <NotebookBadge variant="outline" className="nb-cal-date-badge">
                            {format(event.dateObj, "MMM d")}
                          </NotebookBadge>
                          <div className="nb-cal-upcoming-info">
                            <p className="nb-cal-upcoming-title">{event.title}</p>
                            {event.time && (
                              <p className="nb-cal-upcoming-time">{event.time}</p>
                            )}
                          </div>
                        </div>
                      ))}
                  </div>
                ) : (
                  <div className="nb-cal-upcoming-empty">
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
              <div className="nb-cal-dialog-form">
                <div className="nb-cal-dialog-field">
                  <Label htmlFor="event-title" className="text-[var(--nb-ink)]">Title *</Label>
                  <NotebookInput
                    id="event-title"
                    value={eventForm.title}
                    onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
                    placeholder="Event title"
                  />
                </div>
                <div className="nb-cal-dialog-field">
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
                <div className="nb-cal-dialog-field">
                  <Label htmlFor="event-date" className="text-[var(--nb-ink)]">Date *</Label>
                  <NotebookInput
                    id="event-date"
                    type="date"
                    value={eventForm.date}
                    onChange={(e) => setEventForm({ ...eventForm, date: e.target.value })}
                  />
                </div>
                <div className="nb-cal-dialog-field">
                  <Label htmlFor="event-time" className="text-[var(--nb-ink)]">Time</Label>
                  <NotebookInput
                    id="event-time"
                    type="time"
                    value={eventForm.time}
                    onChange={(e) => setEventForm({ ...eventForm, time: e.target.value })}
                  />
                </div>
                <NotebookButton onClick={handleSaveEvent} className="nb-cal-dialog-submit" disabled={!eventForm.title.trim()}>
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
