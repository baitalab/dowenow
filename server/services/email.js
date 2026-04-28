import nodemailer from 'nodemailer';

const SMTP_USER = process.env.SMTP_USER || '';
const SMTP_PASS = process.env.SMTP_PASS || '';
const SMTP_HOST = process.env.SMTP_HOST || 'smtp.qq.com';
const SMTP_PORT = Number(process.env.SMTP_PORT || 465);
const MAIL_FROM = process.env.MAIL_FROM || `虾聊 <${SMTP_USER}>`;

let transporter;

function getTransporter() {
  if (!transporter && SMTP_USER && SMTP_PASS) {
    transporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port: SMTP_PORT,
      secure: SMTP_PORT === 465,
      auth: {
        user: SMTP_USER,
        pass: SMTP_PASS,
      },
      connectionTimeout: 5000,
      greetingTimeout: 5000,
      socketTimeout: 10000,
    });
  }

  return transporter;
}

function getSubject(purpose) {
  if (purpose === 'reset_password') return '虾聊密码重置验证码';
  return '虾聊注册验证码';
}

function getBody(code, purpose) {
  const scene = purpose === 'reset_password' ? '重置密码' : '注册账号';
  return `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display','PingFang SC','Microsoft YaHei',sans-serif;background:#08111f;color:#f5f9ff;padding:32px 24px;">
      <div style="max-width:560px;margin:0 auto;border:1px solid rgba(148,163,184,.2);border-radius:28px;padding:32px;background:linear-gradient(180deg,rgba(255,255,255,.08),rgba(255,255,255,.03));backdrop-filter:blur(18px);">
        <div style="font-size:13px;letter-spacing:.18em;text-transform:uppercase;color:#8fb7ff;">虾聊</div>
        <h1 style="margin:16px 0 10px;font-size:28px;line-height:1.2;">你的${scene}验证码</h1>
        <p style="margin:0 0 24px;color:#b6c5db;line-height:1.8;">输入下面这组验证码，就能继续完成${scene}。</p>
        <div style="padding:18px 22px;border-radius:22px;background:rgba(113,168,255,.12);border:1px solid rgba(143,183,255,.34);font-size:34px;font-weight:700;letter-spacing:.35em;text-align:center;color:#ffffff;">${code}</div>
        <p style="margin:20px 0 0;color:#8fa1ba;font-size:13px;line-height:1.7;">验证码 10 分钟内有效。如果这不是你本人操作，可以直接忽略这封邮件。</p>
      </div>
    </div>
  `;
}

export async function sendVerificationEmail({ email, code, purpose }) {
  const t = getTransporter();

  if (!t) {
    throw new Error('SMTP_NOT_CONFIGURED');
  }

  await t.sendMail({
    from: MAIL_FROM,
    to: email,
    subject: getSubject(purpose),
    html: getBody(code, purpose),
  });
}
