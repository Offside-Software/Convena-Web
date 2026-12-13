import { apiClient } from './api/client.ts'
import type { Event, EventFilterParams, CreateEventInput } from '../types/event.ts'

function normalizeCotsEvent(raw: any): Event {
  return {
    ...raw,
    university: raw.university || raw.company || 'Telkom University',
    organizationName: raw.organizationName || 'HMRPL',
    shortDescription: raw.shortDescription || raw.description?.slice(0, 120) || '',
    tags: Array.isArray(raw.tags) ? raw.tags : [],
    ticketTiers: Array.isArray(raw.ticketTiers) ? raw.ticketTiers : [],
    location: raw.location || {
      type: raw.locationType || 'offline',
      venueName: raw.venueName || 'Kampus Utama',
      address: raw.address || '',
      city: raw.city || 'Bandung',
      onlineUrl: raw.onlineUrl,
    },
  }
}

export class EventsService {
  async getEvents(params?: EventFilterParams): Promise<Event[]> {
    const apiEvents = await apiClient.get<any[]>('/events', params as any)
    return Array.isArray(apiEvents) ? apiEvents.map(normalizeCotsEvent) : []
  }

  async getMyEvents(): Promise<Event[]> {
    const res = await apiClient.get<any[]>('/events/my-events')
    return Array.isArray(res) ? res.map(normalizeCotsEvent) : []
  }

  async getEventById(id: string): Promise<Event | undefined> {
    const evt = await apiClient.get<any>(`/events/${id}`)
    return evt ? normalizeCotsEvent(evt) : undefined
  }

  async createEvent(eventData: CreateEventInput): Promise<Event> {
    const res = await apiClient.post<{ event: any }>('/events', eventData)
    return normalizeCotsEvent(res.event || res)
  }

  async registerTicket(
    eventId: string,
    ticketTierId: string,
    attendee: { name: string; email: string; studentId?: string }
  ): Promise<{ registrationId: string; qrCode: string; status: string }> {
    const res = await apiClient.post<{ message: string; registration: any }>(
      `/events/${eventId}/register`,
      {
        tierId: ticketTierId,
        name: attendee.name,
        email: attendee.email,
      }
    )
    return {
      registrationId: res.registration?.id || '',
      qrCode: res.registration?.ticketCode || '',
      status: res.registration?.status || 'confirmed',
    }
  }
}

export const eventsService = new EventsService()
