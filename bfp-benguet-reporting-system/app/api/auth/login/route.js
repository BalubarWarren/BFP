import { NextResponse } from 'next/server';
import prisma from '../../../../lib/prisma';
import { comparePassword, generateToken } from '../../../../lib/auth';
import { checkRateLimit, recordFailedAttempt, clearAttempts, getClientIp } from '../../../../lib/rate-limit';
import { readJsonBody } from '../../../../lib/validation';

export async function POST(request) {
  try {
    const parsed = await readJsonBody(request);
    if (parsed.response) return parsed.response;
    const { email, password } = parsed.body || {};

    if (typeof email !== 'string' || typeof password !== 'string') {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      );
    }

    // Longer than any real address (RFC 5321) or password field; refused before any lookup.
    if (email.length > 254 || password.length > 200) {
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 400 }
      );
    }

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      );
    }

    // Rate-limit both the specific account (targeted brute force) and the source IP (credential
    // stuffing across many accounts) — either being locked out blocks the request.
    const emailKey = `email:${email.toLowerCase()}`;
    const ipKey = `ip:${getClientIp(request)}`;
    const emailLimit = checkRateLimit(emailKey);
    const ipLimit = checkRateLimit(ipKey);

    if (emailLimit.limited || ipLimit.limited) {
      const retryAfterSeconds = Math.max(emailLimit.retryAfterSeconds || 0, ipLimit.retryAfterSeconds || 0);
      return NextResponse.json(
        { error: `Too many failed login attempts. Please try again in ${Math.ceil(retryAfterSeconds / 60)} minute(s).` },
        { status: 429, headers: { 'Retry-After': String(retryAfterSeconds) } }
      );
    }

    // Find user
    // Case-insensitive: an admin may have typed the address with different capitalisation than
    // the user types at login.
    const user = await prisma.user.findFirst({
      where: { email: { equals: String(email).trim(), mode: 'insensitive' } },
      include: {
        municipality: true,
      },
    });

    if (!user) {
      recordFailedAttempt(emailKey);
      recordFailedAttempt(ipKey);
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    // Compare password
    const isPasswordValid = await comparePassword(password, user.passwordHash);
    if (!isPasswordValid) {
      recordFailedAttempt(emailKey);
      recordFailedAttempt(ipKey);
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    // Checked after the password so a deactivated account's status can't be probed with a wrong password.
    if (!user.isActive) {
      recordFailedAttempt(emailKey);
      recordFailedAttempt(ipKey);
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    clearAttempts(emailKey);
    clearAttempts(ipKey);

    // Generate token
    const token = generateToken(user);

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        rank: user.rank,
        municipalityId: user.municipalityId,
        municipality: user.municipality,
        googleName: user.googleName,
        avatarUrl: user.avatarUrl,
      },
      token,
    });
  } catch (error) {
    console.error('Login error:', error.message, error.stack);
    return NextResponse.json(
      { error: 'Login failed. Please try again.' },
      { status: 500 }
    );
  }
}
