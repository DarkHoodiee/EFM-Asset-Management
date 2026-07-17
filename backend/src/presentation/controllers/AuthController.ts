import { Response, Router } from 'express';
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import * as jwt from 'jsonwebtoken';
import { AuthenticatedRequest } from '../middleware/AuthMiddleware';

const JWT_SECRET = process.env.JWT_SECRET || 'EltizamTechUltimateSecret2025Token';
const REFRESH_SECRET = process.env.REFRESH_SECRET || 'EltizamTechUltimateRefreshSecret2025Token';

export const authRouter = Router();
const prisma = new PrismaClient();

authRouter.post('/login', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = await prisma.user.findUnique({
      where: { email },
      include: { businessObj: true }
    });

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password credentials.' });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password credentials.' });
    }

    // Generate tokens
    const accessToken = jwt.sign(
      { id: user.id, email: user.email, roles: user.roles.split(','), companyId: user.businessObj.ownerCompanyId },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    const refreshToken = jwt.sign(
      { id: user.id },
      REFRESH_SECRET,
      { expiresIn: '7d' }
    );

    // Save refresh token
    await prisma.user.update({
      where: { id: user.id },
      data: { refreshToken }
    });

    res.json({
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        roles: user.roles.split(','),
        companyId: user.businessObj.ownerCompanyId,
        metadata: JSON.parse(user.businessObj.metadata)
      }
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

authRouter.post('/refresh', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({ error: 'Refresh token is required.' });
    }

    const decoded: any = jwt.verify(refreshToken, REFRESH_SECRET);
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      include: { businessObj: true }
    });

    if (!user || user.refreshToken !== refreshToken) {
      return res.status(403).json({ error: 'Invalid or expired refresh token.' });
    }

    const newAccessToken = jwt.sign(
      { id: user.id, email: user.email, roles: user.roles.split(','), companyId: user.businessObj.ownerCompanyId },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    res.json({ accessToken: newAccessToken });
  } catch (error: any) {
    res.status(403).json({ error: 'Invalid or expired refresh token.' });
  }
});
