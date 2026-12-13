import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FinancesService } from '../finances/finances.service.js';
import { AnalyzeBudgetDto, GenerateProposalEmailDto } from './dto/ai.dto.js';

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly financesService: FinancesService,
  ) {}

  private async callGroq(prompt: string): Promise<{ text: string; provider: string }> {
    const groqKey = this.configService.get<string>('GROQ_API_KEY');
    if (!groqKey) {
      return { text: '', provider: 'fallback' };
    }

    try {
      const model =
        this.configService.get<string>('GROQ_MODEL') || 'openai/gpt-oss-20b';
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${groqKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [
            {
              role: 'system',
              content:
                'Kamu adalah asisten AI profesional untuk manajemen acara mahasiswa & keuangan kepanitiaan (Convena) dalam Bahasa Indonesia.',
            },
            { role: 'user', content: prompt },
          ],
          temperature: 0.6,
          max_tokens: 1500,
        }),
      });

      if (res.ok) {
        const data: any = await res.json();
        const text = data?.choices?.[0]?.message?.content?.trim();
        if (text) return { text, provider: `groq:${model}` };
      } else {
        const errBody = await res.text().catch(() => '');
        this.logger.warn(`Groq API returned status ${res.status}: ${errBody}`);
      }
    } catch (err) {
      this.logger.warn(`Groq API call failed: ${(err as Error).message}`);
    }

    return { text: '', provider: 'fallback' };
  }

  async generateProposalEmail(dto: GenerateProposalEmailDto) {
    const toneInstruction =
      dto.tone === 'warm' ? 'hangat, ramah, dan kolaboratif' : 'formal, sopan, dan profesional';

    const prompt = `Buatkan draft email penawaran sponsorship dengan gaya bahasa ${toneInstruction} dalam Bahasa Indonesia.
Detail:
- Perusahaan Tujuan: ${dto.companyName}
- Nama Kontak/PIC: ${dto.contactPerson}
- Nama Paket Sponsorship: ${dto.packageName}
- Nama Event Mahasiswa: ${dto.eventTitle}

Langsung tulis isi emailnya saja tanpa penjelasan tambahan.`;

    const llmResult = await this.callGroq(prompt);
    if (llmResult.text) {
      return {
        draft: llmResult.text,
        provider: llmResult.provider,
      };
    }

    const fallbackDraft = `Yth. ${dto.contactPerson}
Perwakilan Manajemen ${dto.companyName}
di Tempat

Dengan hormat,

Sehubungan dengan akan diselenggarakannya acara "${dto.eventTitle}", kami dari panitia pelaksana bermaksud mengundang ${dto.companyName} untuk berkolaborasi sebagai mitra sponsor resmi pada kategori ${dto.packageName}.

Melalui kemitraan ini, ${dto.companyName} akan memperoleh eksposur brand kepada ratusan mahasiswa dan talenta digital serta hak eksklusif pada media publikasi acara.

Besar harapan kami untuk dapat mendiskusikan peluang kerja sama ini lebih lanjut. Atas perhatian Bapak/Ibu, kami ucapkan terima kasih.

Hormat kami,
Tim Sponsorship ${dto.eventTitle}`;

    return {
      draft: fallbackDraft,
      provider: 'fallback-template',
    };
  }

  async analyzeBudget(dto: AnalyzeBudgetDto) {
    const summary = await this.financesService.getBudgetSummary(dto.eventId);

    const categoryLines = summary.categories
      .map(
        (c) =>
          `- ${c.label}: Pagu Rp ${c.plannedAmount.toLocaleString('id-ID')}, Terpakai Rp ${c.spentAmount.toLocaleString('id-ID')}, Sisa Rp ${(c.plannedAmount - c.spentAmount).toLocaleString('id-ID')}`,
      )
      .join('\n');

    const prompt = `Analisis kondisi anggaran RAB event berikut dan berikan 3 rekomendasi praktis untuk Bendahara panitia:
- Total Pagu RAB: Rp ${summary.totalBudgetPlanned.toLocaleString('id-ID')}
- Total Realisasi Pengeluaran: Rp ${summary.totalExpenseRealized.toLocaleString('id-ID')}
- Sisa Saldo: Rp ${summary.remainingBudget.toLocaleString('id-ID')}
- SPJ Menunggu Verifikasi: ${summary.pendingSpjCount} kuitansi

Rincian per Pos Biaya:
${categoryLines}

${dto.question ? `Pertanyaan tambahan Bendahara: ${dto.question}` : ''}`;

    const llmResult = await this.callGroq(prompt);
    if (llmResult.text) {
      return {
        eventId: dto.eventId,
        analysis: llmResult.text,
        provider: llmResult.provider,
        summary,
      };
    }

    const overBudgetCats = summary.categories.filter((c) => c.spentAmount > c.plannedAmount);
    const utilization =
      summary.totalBudgetPlanned > 0
        ? Math.round((summary.totalExpenseRealized / summary.totalBudgetPlanned) * 100)
        : 0;

    const fallbackAnalysis = [
      `Ringkasan Kesehatan Anggaran: Serapan dana saat ini berada di ${utilization}% (Sisa Saldo Rp ${summary.remainingBudget.toLocaleString('id-ID')}).`,
      overBudgetCats.length > 0
        ? `Peringatan Over-Budget: Pos ${overBudgetCats.map((c) => c.label).join(', ')} telah melebihi pagu yang ditetapkan. Segera lakukan realokasi anggaran dari pos yang masih longgar.`
        : 'Seluruh pos biaya saat ini masih berada dalam batas aman pagu RAB.',
      summary.pendingSpjCount > 0
        ? `Tindak Lanjut Audit: Terdapat ${summary.pendingSpjCount} kuitansi SPJ yang masih menunggu verifikasi Bendahara.`
        : 'Seluruh kuitansi SPJ sudah teraudit.',
    ].join('\n\n');

    return {
      eventId: dto.eventId,
      analysis: fallbackAnalysis,
      provider: 'fallback-rule-engine',
      summary,
    };
  }
}
