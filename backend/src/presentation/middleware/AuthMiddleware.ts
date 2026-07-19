import { Request, Response, NextFunction } from 'express';
import * as jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'EltizamTechUltimateSecret2025Token';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    roles: string[];
    companyId: string;
  };
}

export function authenticateJWT(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;

  if (authHeader) {
    const token = authHeader.split(' ')[1];

    jwt.verify(token, JWT_SECRET, (err, decoded: any) => {
      if (err) {
        return res.status(403).json({ error: 'Invalid or expired JWT token credentials.' });
      }

      const companyHeader = req.headers['x-company-id'] as string;

      req.user = {
        id: decoded.id,
        email: decoded.email,
        roles: decoded.roles || [],
        companyId: companyHeader || decoded.companyId
      };

      next();
    });
  } else {
    res.status(401).json({ error: 'Missing standard Authorization header (Bearer token).' });
  }
}
