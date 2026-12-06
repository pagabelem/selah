"use server";
import bcrypt from "bcryptjs";
import { createHash, randomBytes } from "crypto";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { sendMail } from "@/lib/mail";
const hash = (t: string) => createHash("sha256").update(t).digest("hex");
const base = () => (process.env.FRONTEND_URL || "http://localhost:3000").replace(/\/$/, "");

export async function requestReset(fd: FormData) {
  const email = String(fd.get("email")).toLowerCase().trim();
  const u = email ? await db.user.findUnique({ where: { email } }) : null;
  if (u && u.status !== "BLOCKED") {
    const recent = await db.passwordResetToken.count({ where: { userId: u.id, createdAt: { gte: new Date(Date.now() - 3600e3) } } });
    if (recent < 3) {
      const token = randomBytes(32).toString("hex");
      await db.passwordResetToken.create({ data: { userId: u.id, tokenHash: hash(token), expiresAt: new Date(Date.now() + 3600e3) } });
      const link = `${base()}/reinitialiser?token=${token}`;
      const html = `<div style="font-family:Georgia,serif;max-width:480px;margin:auto;padding:32px;background:#0F0D2E;color:#F7F3E8;border-radius:16px"><h1 style="color:#C9A227;margin:0 0 16px">Selah</h1><p>Tu as demandé à réinitialiser ton mot de passe.</p><p><a href="${link}" style="display:inline-block;background:#C9A227;color:#0F0D2E;padding:12px 24px;border-radius:999px;text-decoration:none;font-weight:bold">Choisir un nouveau mot de passe</a></p><p style="font-size:13px;opacity:.7">Ce lien est valable 1 heure et ne sert qu'une fois. Si tu n'es pas à l'origine de cette demande, ignore ce message : ton mot de passe ne change pas.</p></div>`;
      try { await sendMail(u.email, "Réinitialisation de ton mot de passe Selah", html, `Pour choisir un nouveau mot de passe (lien valable 1 heure) : ${link}\nSi tu n'as rien demandé, ignore ce message.`); }
      catch (e) { console.error("Envoi e-mail impossible", e); }
    }
  }
  redirect("/mot-de-passe?sent=1"); // même réponse que le compte existe ou non
}

export async function changePasswordFromLogin(fd: FormData) {
  const email = String(fd.get("email")).toLowerCase().trim(), cur = String(fd.get("current")), pw = String(fd.get("password"));
  const u = await db.user.findUnique({ where: { email } });
  if (pw.length < 8 || !u?.passwordHash || !(await bcrypt.compare(cur, u.passwordHash))) redirect("/mot-de-passe?e=change");
  await db.user.update({ where: { id: u.id }, data: { passwordHash: await bcrypt.hash(pw, 12) } });
  redirect("/login?e=6");
}

export async function resetPassword(fd: FormData) {
  const token = String(fd.get("token")), pw = String(fd.get("password")), back = `/reinitialiser?token=${encodeURIComponent(token)}`;
  if (pw.length < 8 || pw !== String(fd.get("confirm"))) redirect(`${back}&e=pw`);
  const t = await db.passwordResetToken.findUnique({ where: { tokenHash: hash(token) } });
  if (!t || t.usedAt || t.expiresAt < new Date()) redirect("/mot-de-passe?e=expired");
  const passwordHash = await bcrypt.hash(pw, 12);
  await db.$transaction([
    db.user.update({ where: { id: t.userId }, data: { passwordHash } }),
    db.passwordResetToken.updateMany({ where: { userId: t.userId, usedAt: null }, data: { usedAt: new Date() } }),
  ]);
  redirect("/login?e=6");
}