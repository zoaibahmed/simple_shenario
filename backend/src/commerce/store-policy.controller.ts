import { BadRequestException, Body, ConflictException, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { OwnerConfirmation, StaffActor } from '../auth/owner-confirmation.service';
import { choice, fields, line } from './store-settings';
import { StoreSettingsService } from './store-settings.service';

const policies = ['terms', 'privacy', 'returns'] as const;

@Controller()
export class StorePolicyController {
  constructor(@InjectConnection() private readonly db: Connection, private readonly settings: StoreSettingsService,
    private readonly owner: OwnerConfirmation) {}

  @Get('store-policies/:topic')
  async read(@Param('topic') topic: string) {
    const key = choice(topic, policies, 'store policy');
    const row = await this.db.collection<any>('store_policies').findOne({ _id: key });
    return { policy: row ? { body: row.body, publishedAt: row.publishedAt, revision: row.revision } : null };
  }

  @UseGuards(JwtAuthGuard)
  @Post('admin/store-policies/:topic/publish')
  async publish(@Req() req: { user: StaffActor }, @Param('topic') topic: string, @Body() body: unknown) {
    const key = choice(topic, policies, 'store policy');
    const request = fields(body, ['password','reason','revision','approvalReference']);
    const reason = line(request.reason, 'publication reason', 500, true);
    const approval = line(request.approvalReference, 'review reference', 160, true);
    await this.owner.confirm(req.user, request.password);
    const session = await this.db.startSession();
    try {
      let publishedAt: Date | undefined;
      await session.withTransaction(async () => {
        const saved = key === 'returns' ? await this.settings.get('returns', session) : await this.settings.get('business', session);
        const values = saved.value;
        const content = 'policyDraft' in values ? values.policyDraft : key === 'terms' ? values.termsDraft : values.privacyDraft;
        if (!saved.revision || saved.revision !== request.revision) throw new ConflictException('Reload the saved draft before publishing.');
        if (!content.trim()) throw new BadRequestException('Save a complete reviewed draft first.');
        publishedAt = new Date();
        await this.db.collection<any>('store_policies').updateOne({ _id: key },
          { $set: { body: content, publishedAt, revision: saved.revision, reviewedBy: req.user.sub, approval } }, { session, upsert: true });
        await this.db.collection('audit_logs').insertOne({ actor: req.user.sub, kind: 'policies', action: 'reviewed_policy_published',
          recordId: key, reason, approval, sourceRevision: saved.revision, createdAt: publishedAt }, { session });
      });
      return { status: 'published', publishedAt };
    } finally { await session.endSession(); }
  }
}
