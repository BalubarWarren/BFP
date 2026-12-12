import { NextResponse } from 'next/server';
import prisma from '../../../lib/prisma';
import { getUserFromRequest, PUBLIC_USER_SELECT } from '../../../lib/auth';
import { ROLES } from '../../../lib/constants';
import { createIncidentWithReference } from '../../../lib/incident-reference';
import { MUNICIPAL_REVIEWER_ROLES } from '../../../lib/report-access';

// Safety cap on list results — orderBy is already createdAt desc, so this returns the most
// recent incidents rather than silently truncating in an unpredictable order.
const MAX_LIST_RESULTS = 200;

export async function GET(request) {
  try {
    const user = await getUserFromRequest(request);

    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const municipalityId = searchParams.get('municipalityId');

    let whereCondition = {};

    // RBAC: investigators and municipal reviewers (Chief IIS, Chief Operation, Fire Marshal) can
    // only ever see their own municipality's incidents — a client-supplied municipalityId is
    // ignored for them rather than trusted, unlike provincial/admin roles below who may filter by
    // any municipality (or see all of them when the param is omitted).
    if (user.role === ROLES.INVESTIGATOR || MUNICIPAL_REVIEWER_ROLES.includes(user.role)) {
      whereCondition.municipalityId = user.municipalityId;
    } else if (municipalityId) {
      whereCondition.municipalityId = Number.parseInt(municipalityId);
    }

    const incidents = await prisma.incident.findMany({
      where: whereCondition,
      include: {
        municipality: true,
        createdBy: {
          select: { id: true, name: true, email: true },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: MAX_LIST_RESULTS,
    });

    return NextResponse.json({ incidents });
  } catch (error) {
    console.error('Error fetching incidents:', error);
    return NextResponse.json(
      { error: 'Failed to fetch incidents' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const user = await getUserFromRequest(request);

    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Allow workflow roles to create incidents
    if (![ROLES.INVESTIGATOR, ROLES.MUNICIPAL_CHIEF_IIS, ROLES.MUNICIPAL_CHIEF_OPERATION, ROLES.MUNICIPAL_FIRE_MARSHAL, ROLES.PROVINCIAL_CHIEF_IIS, ROLES.MARSHAL, ROLES.SUPER_ADMIN].includes(user.role)) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const {
      municipalityId,
      dateOfIncident,
      timeOfIncident,
      barangay,
      address,
      generalCategory,
      subCategory,
      description,
      estimatedAffectedArea,
      status,
      casualtiesInjured,
      casualtiesFatalities,
      estimatedDamage,
    } = body;

    // Validate required fields
    if (!municipalityId || !dateOfIncident || !generalCategory) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Municipal roles can only create incidents in their municipality
    if ([ROLES.INVESTIGATOR, ROLES.MUNICIPAL_CHIEF_IIS, ROLES.MUNICIPAL_CHIEF_OPERATION, ROLES.MUNICIPAL_FIRE_MARSHAL].includes(user.role) && user.municipalityId !== Number.parseInt(municipalityId)) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 }
      );
    }

    const incident = await createIncidentWithReference(
      {
        municipalityId: Number.parseInt(municipalityId),
        dateOfIncident: new Date(dateOfIncident),
        timeOfIncident,
        barangay,
        address,
        generalCategory,
        subCategory,
        description,
        estimatedAffectedArea,
        status: status || 'ONGOING',
        casualtiesInjured: casualtiesInjured || 0,
        casualtiesFatalities: casualtiesFatalities || 0,
        estimatedDamage: estimatedDamage ? Number.parseFloat(estimatedDamage) : null,
        createdById: user.id,
      },
      { include: { municipality: true, createdBy: { select: PUBLIC_USER_SELECT } } }
    );

    return NextResponse.json(
      {
        incident,
        message: 'Incident created successfully',
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error creating incident:', error);
    return NextResponse.json(
      { error: 'Failed to create incident' },
      { status: 500 }
    );
  }
}
