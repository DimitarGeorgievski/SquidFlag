import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../platform/database/prisma.service';

@Injectable()
export class AuditLogService {
  constructor(private readonly prisma: PrismaService) {}

  async getAuditLogs(organizationId: string, page: number, limit: number) {
    if (page < 1 || !Number.isInteger(page)) {
      throw new BadRequestException('Page must be a positive integer');
    }

    if (limit < 1 || limit > 100 || !Number.isInteger(limit)) {
      throw new BadRequestException('Limit must be between 1 and 100');
    }

    const where = { organizationId };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.auditLog.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          actorUserId: true,
          actorLabel: true,
          action: true,
          targetType: true,
          targetId: true,
          metadata: true,
          createdAt: true,
        },
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    return {
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
