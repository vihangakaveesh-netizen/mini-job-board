import bcrypt from 'bcrypt';
import jwt, { JwtPayload } from 'jsonwebtoken';

export type AuthUserPayload = {
  id: number;
  email: string;
  name: string;
  role: 'EMPLOYER' | 'CANDIDATE';
};

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not configured.');
  }
  return secret;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function comparePassword(input: string, hashed: string): Promise<boolean> {
  return bcrypt.compare(input, hashed);
}

export function signToken(payload: AuthUserPayload): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: '7d' });
}

export function verifyToken(token: string): (JwtPayload & AuthUserPayload) | null {
  try {
    const decoded = jwt.verify(token, getJwtSecret()) as JwtPayload;
    if (
      typeof decoded === 'object' &&
      decoded !== null &&
      typeof decoded.id === 'number' &&
      typeof decoded.email === 'string'
    ) {
      return {
        ...decoded,
        id: decoded.id,
        email: decoded.email,
        name: typeof decoded.name === 'string' ? decoded.name : decoded.email,
        role: decoded.role === 'EMPLOYER' ? 'EMPLOYER' : 'CANDIDATE',
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function getAuthUser(req: Request): (JwtPayload & AuthUserPayload) | null {
  const authHeader = req.headers.get('authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  return token ? verifyToken(token) : null;
}
