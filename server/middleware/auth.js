import jwt from 'jsonwebtoken';
import db, { deleteGuestUser, purgeExpiredGuests } from '../db.js';

export default function authMiddleware(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ message: '未登录' });
  }
  try {
    purgeExpiredGuests();
    const decoded = jwt.verify(header.split(' ')[1], process.env.JWT_SECRET);
    const user = db
      .prepare('SELECT id, is_guest, guest_expires_at FROM users WHERE id = ?')
      .get(decoded.userId);
    if (!user) {
      return res.status(401).json({ message: '登录已过期' });
    }
    if (user.is_guest && user.guest_expires_at && new Date(`${user.guest_expires_at}Z`).getTime() <= Date.now()) {
      deleteGuestUser(user.id);
      return res.status(401).json({ message: '访客体验已过期，请重新进入或注册账号' });
    }
    req.userId = decoded.userId;
    next();
  } catch {
    return res.status(401).json({ message: '登录已过期' });
  }
}
