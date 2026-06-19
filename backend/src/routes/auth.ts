import { Router, Response } from "express";
import bcrypt from "bcryptjs";
import { v4 as uuid } from "uuid";
import { db } from "../db.js";
import { AuthRequest, authMiddleware, signToken } from "../auth.js";

const router = Router();

router.post("/register", (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    res.status(400).json({ error: "Name, email, and password are required" });
    return;
  }
  if (password.length < 6) {
    res.status(400).json({ error: "Password must be at least 6 characters" });
    return;
  }

  if (db.users.findByEmail(email)) {
    res.status(409).json({ error: "Email already registered" });
    return;
  }

  const id = uuid();
  const passwordHash = bcrypt.hashSync(password, 10);
  db.users.insert({
    id,
    name,
    email,
    password_hash: passwordHash,
    created_at: new Date().toISOString(),
  });

  const token = signToken({ userId: id, email });
  res.status(201).json({ token, user: { id, name, email } });
});

router.post("/login", (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    res.status(400).json({ error: "Email and password are required" });
    return;
  }

  const user = db.users.findByEmail(email);
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }

  const token = signToken({ userId: user.id, email: user.email });
  res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
});

router.get("/me", authMiddleware, (req: AuthRequest, res: Response) => {
  const user = db.users.findById(req.user!.userId);
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.json({
    user: { id: user.id, name: user.name, email: user.email, created_at: user.created_at },
  });
});

export default router;
