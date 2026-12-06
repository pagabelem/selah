import nodemailer from "nodemailer";
export async function sendMail(to: string, subject: string, html: string, text: string) {
  const t = nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user: process.env.GMAIL_USER, pass: (process.env.GMAIL_APP_PASSWORD ?? "").replace(/\s/g, "") } });
  await t.sendMail({ from: process.env.MAIL_FROM_NAME || `Selah <${process.env.GMAIL_USER}>`, to, subject, html, text });
}