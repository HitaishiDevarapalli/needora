import { NextResponse } from 'next/server';
import { z } from 'zod';
import { cookies } from 'next/headers';
import { prisma, checkDatabaseConnection } from '@/lib/db';
import {
  USER_SESSION_COOKIE,
  getServerUnifiedSession,
  signUnifiedSession,
} from '@/lib/auth/unifiedSession';
import { applyPartnerWithSupabase, isSupabaseAuthConfigured } from '@/lib/auth/supabaseFallbackAuth';

export const dynamic = 'force-dynamic';

const retailerApplySchema = z.object({
  type: z.literal('retailer'),
  businessName: z.string().min(2),
  ownerName: z.string().min(2),
  phone: z.string().min(8),
  email: z.string().email(),
  categoryName: z.string().min(2),
  description: z.string().min(5),
  address: z.string().min(4),
  locality: z.string().optional().default(''),
  city: z.string().min(2),
  pincode: z.string().optional().default('520001'),
  latitude: z.number().nullable().optional(),
  longitude: z.number().nullable().optional(),
  imageUrl: z.string().optional().default(''),
  kycDocType: z.string().min(2),
  kycDocUrl: z.string().min(2),
  gstin: z.string().optional().default(''),
});

const serviceApplySchema = z.object({
  type: z.literal('service'),
  providerName: z.string().min(2),
  contactPerson: z.string().min(2),
  phone: z.string().min(8),
  email: z.string().email(),
  serviceCategories: z.array(z.string()).min(1),
  skills: z.array(z.string()).min(1),
  description: z.string().min(5),
  serviceLocations: z.array(z.string()).min(1),
  city: z.string().min(2),
  workingHours: z.string().min(2),
  latitude: z.number().nullable().optional(),
  longitude: z.number().nullable().optional(),
  profileImage: z.string().optional().default(''),
  serviceImage: z.string().optional().default(''),
});

const applySchema = z.discriminatedUnion('type', [retailerApplySchema, serviceApplySchema]);

export async function POST(request: Request) {
  const session = getServerUnifiedSession();
  if (!session) {
    return NextResponse.json(
      { error: 'Please sign in as a Customer first to apply as a partner.' },
      { status: 401 }
    );
  }

  let body: z.infer<typeof applySchema>;
  try {
    const raw = await request.json();
    const parsed = applySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Please complete all required registration fields.', issues: parsed.error.issues },
        { status: 400 }
      );
    }
    body = parsed.data;
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  const dbHealth = await checkDatabaseConnection();
  const supabaseReady = isSupabaseAuthConfigured();
  if (!dbHealth.connected && !supabaseReady) {
    return NextResponse.json(
      {
        error:
          'Database connection required to submit partner application (configure Supabase env vars in Vercel).',
      },
      { status: 503 }
    );
  }

  try {
    let customer: { id: string } | null = null;
    if (dbHealth.connected) {
      try {
        customer = await prisma.user.findUnique({ where: { id: session.userId }, select: { id: true } });
      } catch {
        customer = null;
      }
    }

    if (!customer && supabaseReady) {
      const supaPartner = await applyPartnerWithSupabase(session.userId, body);
      if (supaPartner.error) {
        return NextResponse.json({ error: supaPartner.error }, { status: supaPartner.status || 400 });
      }
      if (supaPartner.session) {
        const refreshed = signUnifiedSession(supaPartner.session);
        if (refreshed) {
          cookies().set(USER_SESSION_COOKIE, refreshed, {
            httpOnly: true,
            sameSite: 'lax',
            secure: process.env.NODE_ENV === 'production',
            path: '/',
            maxAge: 60 * 60 * 24 * 7,
          });
        }
      }
      return NextResponse.json({
        success: true,
        businessId: supaPartner.id,
        status: 'pending',
        message:
          body.type === 'retailer'
            ? 'Retailer Partner application submitted! Pending Admin KYC approval.'
            : 'Service Partner application submitted! Pending Admin review before activation.',
      });
    }

    if (!customer) {
      return NextResponse.json({ error: 'Customer account not found.' }, { status: 404 });
    }

    if (body.type === 'retailer') {
      const slugBase = body.businessName.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40);
      const duplicateShop = await prisma.business.findFirst({
        where: {
          deletedAt: null,
          businessType: 'retailer',
          OR: [
            {
              name: { equals: body.businessName.trim(), mode: 'insensitive' },
              branches: { some: { city: { equals: body.city.trim(), mode: 'insensitive' } } },
            },
            {
              ownerId: customer.id,
              businessType: 'retailer',
            },
          ],
        },
      });

      if (duplicateShop) {
        return NextResponse.json(
          {
            error:
              'A retailer shop registration already exists for your account or at this city location.',
          },
          { status: 409 }
        );
      }

      const category = await prisma.category.upsert({
        where: { slug: `shop-${body.categoryName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}` },
        create: {
          name: body.categoryName,
          slug: `shop-${body.categoryName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
          categoryType: 'shop',
        },
        update: {},
      });

      const createdShop = await prisma.business.create({
        data: {
          ownerId: customer.id,
          name: body.businessName.trim(),
          slug: `${slugBase}-${Math.floor(1000 + Math.random() * 9000)}`,
          description: body.description,
          categoryId: category.id,
          coverImage: body.imageUrl || null,
          gstin: body.gstin || null,
          businessType: 'retailer',
          kycStatus: 'pending',
          verified: false,
          status: 'pending',
          branches: {
            create: {
              name: 'Main Store',
              address: body.address,
              locality: body.locality || null,
              city: body.city,
              pincode: body.pincode || '520001',
              latitude: body.latitude ?? null,
              longitude: body.longitude ?? null,
              phone: body.phone,
              email: body.email,
              isPrimary: true,
            },
          },
          documents: {
            create: {
              documentType: body.kycDocType,
              storageKey: `kyc/${customer.id}/${Date.now()}`,
              fileUrl: body.kycDocUrl,
              reviewStatus: 'pending',
            },
          },
        },
      });

      await prisma.auditLog.create({
        data: {
          actorId: customer.id,
          action: 'retailer_application_submitted',
          entityType: 'business',
          entityId: createdShop.id,
          metadata: { businessName: body.businessName, city: body.city },
        },
      });

      return NextResponse.json({
        success: true,
        businessId: createdShop.id,
        status: 'pending',
        message:
          'Retailer application and KYC documents submitted! Pending Admin verification before Retailer Dashboard unlocks.',
      });
    } else {
      // Service Partner Application (kept separate from retailer KYC)
      const duplicateProvider = await prisma.business.findFirst({
        where: {
          ownerId: customer.id,
          businessType: 'service',
          deletedAt: null,
        },
      });

      if (duplicateProvider) {
        return NextResponse.json(
          { error: 'A Service Partner profile already exists on your customer account.' },
          { status: 409 }
        );
      }

      const slugBase = body.providerName.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40);
      const createdProvider = await prisma.business.create({
        data: {
          ownerId: customer.id,
          name: body.providerName.trim(),
          slug: `${slugBase}-pro-${Math.floor(1000 + Math.random() * 9000)}`,
          description: body.description,
          logo: body.profileImage || null,
          coverImage: body.serviceImage || null,
          businessType: 'service',
          kycStatus: 'pending',
          verified: false,
          status: 'pending',
          branches: {
            create: {
              name: 'Service Base',
              address: body.serviceLocations[0] || body.city,
              locality: body.serviceLocations[0] || null,
              city: body.city,
              pincode: '520001',
              latitude: body.latitude ?? null,
              longitude: body.longitude ?? null,
              phone: body.phone,
              email: body.email,
              isPrimary: true,
            },
          },
          services: {
            create: {
              name: body.serviceCategories.join(', '),
              description: body.description,
              skills: body.skills,
              workingHours: body.workingHours,
              serviceStatus: 'pending',
              serviceAreas: {
                create: body.serviceLocations.map((loc) => ({
                  city: body.city,
                  locality: loc,
                })),
              },
            },
          },
        },
      });

      await prisma.auditLog.create({
        data: {
          actorId: customer.id,
          action: 'service_partner_application_submitted',
          entityType: 'business',
          entityId: createdProvider.id,
          metadata: { providerName: body.providerName, categories: body.serviceCategories },
        },
      });

      return NextResponse.json({
        success: true,
        businessId: createdProvider.id,
        status: 'pending',
        message:
          'Service Partner application submitted! Pending Admin review before activation.',
      });
    }
  } catch (err: any) {
    return NextResponse.json(
      { error: 'Failed to submit partner application.', details: err?.message },
      { status: 500 }
    );
  }
}
