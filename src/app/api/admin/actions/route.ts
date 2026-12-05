import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma, checkDatabaseConnection } from '@/lib/db';
import { revalidateServerAdminSession } from '@/lib/admin/session';
import { canPerformAdminAction } from '@/lib/admin/rbac';

export const dynamic = 'force-dynamic';

const actionSchema = z.object({
  action: z.string().min(2),
  targetId: z.string().optional(),
  payload: z.record(z.string(), z.unknown()).optional(),
});

async function writeAudit(
  actorId: string,
  action: string,
  entityType: string,
  entityId: string,
  metadata?: Record<string, unknown>
) {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: actorId === 'needora-admin-session' ? null : actorId,
        action,
        entityType,
        entityId,
        metadata: (metadata || {}) as any,
      },
    });
  } catch {
    // Non-fatal if actorId is non-UUID
  }
}

export async function POST(request: Request) {
  const session = await revalidateServerAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized: Admin MFA session required.' }, { status: 401 });
  }

  let parsedBody: z.infer<typeof actionSchema>;
  try {
    const raw = await request.json();
    const res = actionSchema.safeParse(raw);
    if (!res.success) {
      return NextResponse.json({ error: 'Invalid request payload' }, { status: 400 });
    }
    parsedBody = res.data;
  } catch {
    return NextResponse.json({ error: 'Malformed JSON body' }, { status: 400 });
  }

  const { action, targetId, payload = {} } = parsedBody;

  if (!canPerformAdminAction(session.role, action)) {
    return NextResponse.json(
      { error: `Forbidden: Role "${session.role}" cannot perform "${action}".` },
      { status: 403 }
    );
  }

  const dbHealth = await checkDatabaseConnection();
  if (!dbHealth.connected) {
    return NextResponse.json(
      {
        error:
          'Database connection unavailable (configure DATABASE_URL / Supabase env vars to persist changes).',
      },
      { status: 503 }
    );
  }

  try {
    switch (action) {
      case 'toggle_user_status': {
        if (!targetId) return NextResponse.json({ error: 'Missing target user ID' }, { status: 400 });
        const nextStatus = String(payload.status || 'suspended');
        await prisma.user.update({ where: { id: targetId }, data: { status: nextStatus } });
        await writeAudit(session.userId, 'toggle_user_status', 'user', targetId, { status: nextStatus });
        return NextResponse.json({ success: true, message: `User account marked ${nextStatus}.` });
      }

      case 'delete_user': {
        if (!targetId) return NextResponse.json({ error: 'Missing target user ID' }, { status: 400 });
        await prisma.user.delete({ where: { id: targetId } });
        await writeAudit(session.userId, 'delete_user', 'user', targetId);
        return NextResponse.json({ success: true, message: 'Customer account deleted.' });
      }

      case 'toggle_business_verify': {
        if (!targetId) return NextResponse.json({ error: 'Missing business ID' }, { status: 400 });
        const verified = Boolean(payload.verified);
        const updatedBiz = await prisma.business.update({
          where: { id: targetId },
          data: { verified, status: verified ? 'active' : 'pending', kycStatus: verified ? 'verified' : 'pending' },
        });
        if (verified) {
          const roleName = updatedBiz.businessType === 'service' ? 'service_partner' : 'retailer_partner';
          const r = await prisma.role.upsert({
            where: { name: roleName },
            create: { name: roleName, description: `Needora ${roleName}` },
            update: {},
          });
          await prisma.userRole.upsert({
            where: { userId_roleId: { userId: updatedBiz.ownerId, roleId: r.id } },
            create: { userId: updatedBiz.ownerId, roleId: r.id },
            update: {},
          });
          if (updatedBiz.businessType === 'service') {
            await prisma.service.updateMany({
              where: { businessId: updatedBiz.id },
              data: { serviceStatus: 'active' },
            });
          }
        }
        await writeAudit(session.userId, 'toggle_business_verify', 'business', targetId, { verified });
        return NextResponse.json({
          success: true,
          message: verified ? 'Partner approved, verified & dashboard unlocked.' : 'Shop verification revoked.',
        });
      }

      case 'reject_partner_application': {
        if (!targetId) return NextResponse.json({ error: 'Missing business ID' }, { status: 400 });
        const reason = String(payload.reason || 'Application rejected after verification review');
        await prisma.business.update({
          where: { id: targetId },
          data: { verified: false, status: 'rejected', kycStatus: 'rejected' },
        });
        await writeAudit(session.userId, 'reject_partner_application', 'business', targetId, { reason });
        return NextResponse.json({ success: true, message: 'Partner application rejected.' });
      }

      case 'admin_update_order_status': {
        if (!targetId) return NextResponse.json({ error: 'Missing order ID' }, { status: 400 });
        const status = String(payload.status || 'accepted');
        await prisma.order.update({ where: { id: targetId }, data: { status } });
        await prisma.orderStatusHistory.create({
          data: { orderId: targetId, newStatus: status, changedById: session.userId, note: 'Updated by Admin' },
        });
        await writeAudit(session.userId, 'admin_update_order_status', 'order', targetId, { status });
        return NextResponse.json({ success: true, message: `Order updated to ${status}.` });
      }

      case 'update_business_status': {
        if (!targetId) return NextResponse.json({ error: 'Missing business ID' }, { status: 400 });
        const status = String(payload.status || 'active');
        await prisma.business.update({ where: { id: targetId }, data: { status } });
        await writeAudit(session.userId, 'update_business_status', 'business', targetId, { status });
        return NextResponse.json({ success: true, message: `Listing status updated to ${status}.` });
      }

      case 'update_provider_status': {
        if (!targetId) return NextResponse.json({ error: 'Missing service ID' }, { status: 400 });
        const serviceStatus = String(payload.serviceStatus || 'active');
        await prisma.service.update({ where: { id: targetId }, data: { serviceStatus } });
        await writeAudit(session.userId, 'update_provider_status', 'service', targetId, { serviceStatus });
        return NextResponse.json({ success: true, message: `Provider status updated to ${serviceStatus}.` });
      }

      case 'update_product_status': {
        if (!targetId) return NextResponse.json({ error: 'Missing product ID' }, { status: 400 });
        const listingStatus = String(payload.listingStatus || 'published');
        const availabilityStatus = payload.availabilityStatus
          ? String(payload.availabilityStatus)
          : undefined;
        await prisma.product.update({
          where: { id: targetId },
          data: { listingStatus, ...(availabilityStatus ? { availabilityStatus } : {}) },
        });
        await writeAudit(session.userId, 'update_product_status', 'product', targetId, {
          listingStatus,
        });
        return NextResponse.json({ success: true, message: `Product status set to ${listingStatus}.` });
      }

      case 'create_category': {
        const name = String(payload.name || '').trim();
        const categoryType = String(payload.categoryType || 'shop');
        if (!name) return NextResponse.json({ error: 'Category name is required' }, { status: 400 });
        const slug = `${categoryType}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
        const created = await prisma.category.create({
          data: {
            name,
            slug,
            categoryType,
            description: String(payload.description || ''),
          },
        });
        await writeAudit(session.userId, 'create_category', 'category', created.id, { name, categoryType });
        return NextResponse.json({ success: true, message: `Created category "${name}".`, record: created });
      }

      case 'moderate_reel': {
        if (!targetId) return NextResponse.json({ error: 'Missing reel ID' }, { status: 400 });
        const publicationStatus = String(payload.publicationStatus || 'published');
        await prisma.post.update({ where: { id: targetId }, data: { publicationStatus } });
        await writeAudit(session.userId, 'moderate_reel', 'post', targetId, { publicationStatus });
        return NextResponse.json({ success: true, message: `Reel status set to ${publicationStatus}.` });
      }

      case 'create_event': {
        const title = String(payload.title || '').trim();
        const venue = String(payload.venue || '').trim();
        const city = String(payload.city || 'Vijayawada').trim();
        if (!title || !venue) {
          return NextResponse.json({ error: 'Event title and venue are required.' }, { status: 400 });
        }
        const created = await prisma.localEvent.create({
          data: {
            title,
            category: String(payload.category || 'Community'),
            description: String(payload.description || ''),
            bannerUrl: payload.bannerUrl ? String(payload.bannerUrl) : null,
            venue,
            city,
            offerTag: payload.offerTag ? String(payload.offerTag) : null,
            startDate: new Date(String(payload.startDate || new Date().toISOString())),
            endDate: new Date(String(payload.endDate || new Date().toISOString())),
            status: String(payload.status || 'published'),
          },
        });
        await writeAudit(session.userId, 'create_event', 'local_event', created.id, { title, city });
        return NextResponse.json({ success: true, message: `Event "${title}" created.`, record: created });
      }

      case 'toggle_event_status': {
        if (!targetId) return NextResponse.json({ error: 'Missing event ID' }, { status: 400 });
        const status = String(payload.status || 'published');
        await prisma.localEvent.update({ where: { id: targetId }, data: { status } });
        await writeAudit(session.userId, 'toggle_event_status', 'local_event', targetId, { status });
        return NextResponse.json({ success: true, message: `Event status changed to ${status}.` });
      }

      case 'delete_event': {
        if (!targetId) return NextResponse.json({ error: 'Missing event ID' }, { status: 400 });
        await prisma.localEvent.delete({ where: { id: targetId } });
        await writeAudit(session.userId, 'delete_event', 'local_event', targetId);
        return NextResponse.json({ success: true, message: 'Event deleted.' });
      }

      case 'moderate_kyc': {
        if (!targetId) return NextResponse.json({ error: 'Missing KYC document ID' }, { status: 400 });
        const reviewStatus = String(payload.reviewStatus || 'verified');
        const reviewNotes = String(payload.reviewNotes || '');
        const doc = await prisma.businessVerificationDocument.update({
          where: { id: targetId },
          data: { reviewStatus, reviewNotes },
        });
        if (reviewStatus === 'verified') {
          await prisma.business.update({
            where: { id: doc.businessId },
            data: { verified: true, status: 'active' },
          });
        }
        await writeAudit(session.userId, 'moderate_kyc', 'kyc_document', targetId, {
          reviewStatus,
          reviewNotes,
        });
        return NextResponse.json({ success: true, message: `KYC marked as ${reviewStatus}.` });
      }

      case 'resolve_report': {
        if (!targetId) return NextResponse.json({ error: 'Missing report ID' }, { status: 400 });
        const status = String(payload.status || 'actioned');
        await prisma.report.update({ where: { id: targetId }, data: { status } });
        await writeAudit(session.userId, 'resolve_report', 'report', targetId, { status });
        return NextResponse.json({ success: true, message: `Report marked as ${status}.` });
      }

      case 'update_match': {
        if (!targetId) return NextResponse.json({ error: 'Missing match ID' }, { status: 400 });
        const matchStatus = String(payload.matchStatus || 'matched');
        const matchedProviderName = payload.matchedProviderName
          ? String(payload.matchedProviderName)
          : undefined;
        await prisma.providerMatch.update({
          where: { id: targetId },
          data: {
            matchStatus,
            ...(matchedProviderName ? { matchedProviderName } : {}),
            failureReason: payload.failureReason ? String(payload.failureReason) : null,
          },
        });
        await writeAudit(session.userId, 'update_match', 'provider_match', targetId, { matchStatus });
        return NextResponse.json({ success: true, message: `Match status updated to ${matchStatus}.` });
      }

      case 'update_agreement': {
        if (!targetId) return NextResponse.json({ error: 'Missing agreement ID' }, { status: 400 });
        const agreementStatus = String(payload.agreementStatus || 'confirmed');
        await prisma.serviceAgreement.update({
          where: { id: targetId },
          data: { agreementStatus },
        });
        await writeAudit(session.userId, 'update_agreement', 'service_agreement', targetId, {
          agreementStatus,
        });
        return NextResponse.json({
          success: true,
          message: `Agreement status updated to ${agreementStatus}.`,
        });
      }

      case 'send_notification': {
        const title = String(payload.title || '').trim();
        const message = String(payload.message || '').trim();
        const notificationType = String(payload.notificationType || 'admin_broadcast');
        if (!title || !message) {
          return NextResponse.json({ error: 'Notification title and message required.' }, { status: 400 });
        }
        const recipients = await prisma.user.findMany({ take: 25, select: { id: true } });
        await prisma.notification.createMany({
          data: recipients.map((r) => ({
            recipientId: r.id,
            title,
            message,
            notificationType,
          })),
        });
        await writeAudit(session.userId, 'send_notification', 'notification', title, {
          recipientCount: recipients.length,
        });
        return NextResponse.json({
          success: true,
          message: `Sent notification to ${recipients.length} users.`,
        });
      }

      case 'update_admin_role': {
        if (!targetId) return NextResponse.json({ error: 'Missing admin user ID' }, { status: 400 });
        if (targetId === session.userId) {
          return NextResponse.json(
            { error: 'Security Policy: Administrators cannot modify their own privileges.' },
            { status: 403 }
          );
        }
        const nextRole = String(payload.role || 'moderator');
        const roleRow = await prisma.role.upsert({
          where: { name: nextRole },
          create: { name: nextRole, description: `Needora ${nextRole} role` },
          update: {},
        });
        await prisma.userRole.deleteMany({ where: { userId: targetId } });
        await prisma.userRole.create({ data: { userId: targetId, roleId: roleRow.id } });
        await writeAudit(session.userId, 'update_admin_role', 'user_role', targetId, { nextRole });
        return NextResponse.json({ success: true, message: `Updated admin role to ${nextRole}.` });
      }

      case 'update_platform_settings': {
        const key = String(payload.key || '').trim();
        if (!key) return NextResponse.json({ error: 'Setting key is required' }, { status: 400 });
        await prisma.adminSetting.upsert({
          where: { key },
          create: { key, value: (payload.value || {}) as any, description: String(payload.description || '') },
          update: { value: (payload.value || {}) as any },
        });
        await writeAudit(session.userId, 'update_platform_settings', 'admin_setting', key, payload);
        return NextResponse.json({ success: true, message: `Saved setting "${key}".` });
      }

      default:
        return NextResponse.json({ error: `Unsupported admin action "${action}".` }, { status: 400 });
    }
  } catch (err: any) {
    return NextResponse.json(
      { error: 'Operation failed on server.', details: err?.message },
      { status: 500 }
    );
  }
}
