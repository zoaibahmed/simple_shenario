import { ForbiddenException, HttpException, Injectable } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import * as bcrypt from 'bcrypt';
import { Connection, Types } from 'mongoose';

export const owners = ['ADMIN', 'SUPER_ADMIN'];
export type StaffActor = { sub: string; role: string };

@Injectable()
export class OwnerConfirmation {
  constructor(@InjectConnection() private readonly db: Connection) {}

  async confirm(actor: StaffActor, password: unknown) {
    if (!owners.includes(actor.role)) throw new ForbiddenException('Only an owner can make this change.');
    if (typeof password !== 'string' || !password || Buffer.byteLength(password) > 72) {
      throw new ForbiddenException('Confirm your current password to continue.');
    }
    const now = Date.now();
    const expiresAt = new Date(Math.floor(now / 900000) * 900000 + 900000);
    const attempts = this.db.collection<any>('owner_confirmation_attempts');
    const { value } = await attempts.findOneAndUpdate(
      { _id: actor.sub + ':' + +expiresAt },
      { $inc: { count: 1 }, $setOnInsert: { expiresAt } },
      { upsert: true, returnDocument: 'after' },
    );
    if (value.count > 12) throw new HttpException('Too many confirmations. Wait before trying again.', 429);
    const user = await this.db.collection('users').findOne({ _id: new Types.ObjectId(actor.sub), role: actor.role });
    if (!user?.password || !await bcrypt.compare(password, user.password)) {
      throw new ForbiddenException('The password did not match.');
    }
  }

  async onModuleInit() {
    await this.db.collection('owner_confirmation_attempts').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  }
}
