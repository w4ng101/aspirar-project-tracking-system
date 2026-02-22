import { SignJWT, jwtVerify } from 'jose';
import type { UserRole } from './roles';

const getSecret = () =>
  new TextEncoder().encode(process.env.JWT_SECRET ?? 'aspirar-default-secret-change-in-production');

export interface SessionUser {
  userId: string;
  username: string;
  role: UserRole;
}

export async function signToken(payload: SessionUser): Promise<string> {
  return new SignJWT(payload as unknown as Record<string, unknown>)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('8h')
    .sign(getSecret());
}

export async function verifyToken(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    return payload as unknown as SessionUser;
  } catch {
    return null;
  }
}
