import { apiClient } from './api/client.ts'
import type { SponsorLead, SponsorPackage, PipelineStage } from '../types/sponsorship.ts'

export class SponsorshipService {
  async getPackages(): Promise<SponsorPackage[]> {
    return await apiClient.get<SponsorPackage[]>('/sponsorship/packages')
  }

  async getLeads(): Promise<SponsorLead[]> {
    return await apiClient.get<SponsorLead[]>('/sponsorship/leads')
  }

  async updateStage(leadId: string, stage: PipelineStage): Promise<SponsorLead> {
    return await apiClient.patch<SponsorLead>(`/sponsorship/leads/${leadId}`, { stage })
  }

  async generateAIEmailDraft(params: {
    companyName: string
    contactPerson: string
    packageName: string
    eventTitle: string
    tone?: 'formal' | 'warm'
  }): Promise<string> {
    const res = await apiClient.post<{ draft: string }>('/ai/generate-proposal-email', params)
    return res.draft
  }
}

export const sponsorshipService = new SponsorshipService()
