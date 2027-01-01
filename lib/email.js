import { SITE, money } from "./data";

export function isEmailConfigured() {
  const key = (process.env.RESEND_API_KEY || "").trim();
  return Boolean(key && key !== "your_resend_api_key_here");
}

function wrapTemplate(title, bodyHtml) {
  return `<!DOCTYPE html>
<html>
<body style="margin:0;padding:24px;background:#fbfaf7;font-family:Arial,sans-serif;color:#20302a;">
  <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #eee4d3;border-radius:16px;overflow:hidden;">
    <div style="background:#3f6652;padding:20px 24px;color:#ffffff;">
      <h1 style="margin:0;font-size:22px;">${SITE.name}</h1>
      <p style="margin:4px 0 0;font-size:13px;opacity:0.9;">Home &amp; Kitchen Store Pakistan</p>
    </div>
    <div style="padding:24px;line-height:1.6;font-size:15px;">
      <h2 style="margin-top:0;color:#20302a;">${title}</h2>
      ${bodyHtml}
    </div>
    <div style="background:#eee4d3;padding:16px 24px;font-size:12px;color:#20302a;">
      Need help? Email <a href="mailto:${SITE.email}" style="color:#3f6652;">${SITE.email}</a> or call/WhatsApp <a href="https://wa.me/${SITE.whatsapp}" style="color:#3f6652;">${SITE.phone}</a>.
    </div>
  </div>
</body>
</html>`;
}

export async function sendEmail({ to, subject, html, text }) {
  if (!isEmailConfigured()) {
    return {
      sent: false,
      mode: "unconfigured",
      reason: "RESEND_API_KEY is not configured.",
    };
  }

  const from = (process.env.EMAIL_FROM || `HomeEase <${SITE.email}>`).trim();
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY.trim()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [to],
      reply_to: SITE.email,
      subject,
      html,
      text,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Email delivery failed (${res.status}): ${errText}`);
  }

  const data = await res.json();
  return { sent: true, mode: "live", id: data.id };
}

export async function sendVerificationEmail({ to, name, verifyUrl }) {
  const html = wrapTemplate(
    "Verify your HomeEase email",
    `<p>Hi ${name},</p>
     <p>Welcome to HomeEase! Please confirm your email address by clicking the button below:</p>
     <p style="margin:24px 0;"><a href="${verifyUrl}" style="background:#3f6652;color:#ffffff;padding:12px 24px;border-radius:999px;text-decoration:none;font-weight:bold;">Verify Email Address</a></p>
     <p style="font-size:13px;color:#555;">If the button does not work, copy and paste this link into your browser:<br>${verifyUrl}</p>
     <p style="font-size:13px;color:#555;">This link expires in 24 hours.</p>`
  );
  const text = `Hi ${name},\n\nVerify your HomeEase email address:\n${verifyUrl}\n\nThis link expires in 24 hours.\nSupport: ${SITE.email} | ${SITE.phone}`;
  return sendEmail({ to, subject: "Verify your HomeEase account", html, text });
}

export async function sendPasswordResetEmail({ to, name, resetUrl }) {
  const html = wrapTemplate(
    "Reset your HomeEase password",
    `<p>Hi ${name},</p>
     <p>We received a request to reset your HomeEase password. Click below to choose a new password:</p>
     <p style="margin:24px 0;"><a href="${resetUrl}" style="background:#3f6652;color:#ffffff;padding:12px 24px;border-radius:999px;text-decoration:none;font-weight:bold;">Reset Password</a></p>
     <p style="font-size:13px;color:#555;">If you did not request this, you can safely ignore this email. This link expires in 1 hour.</p>
     <p style="font-size:13px;color:#555;">Link: ${resetUrl}</p>`
  );
  const text = `Hi ${name},\n\nReset your HomeEase password:\n${resetUrl}\n\nThis link expires in 1 hour. If you did not request this, ignore this email.\nSupport: ${SITE.email} | ${SITE.phone}`;
  return sendEmail({ to, subject: "Reset your HomeEase password", html, text });
}

export async function sendAdminNewOrderEmail(order) {
  const adminTo = (process.env.ADMIN_EMAIL || SITE.email).trim();
  const itemsHtml = (order.items || [])
    .map((i) => `<li>${i.name} (${i.sku}) &times; ${i.quantity} &mdash; ${money(i.lineTotal)}</li>`)
    .join("");
  const itemsText = (order.items || [])
    .map((i) => `- ${i.name} (${i.sku}) x ${i.quantity} = ${money(i.lineTotal)}`)
    .join("\n");

  const html = wrapTemplate(
    `New Order: ${order.reference}`,
    `<p><strong>Order ID:</strong> ${order.reference}</p>
     <p><strong>Customer Name:</strong> ${order.customer.name}</p>
     <p><strong>Customer Phone:</strong> ${order.customer.phone}</p>
     <p><strong>Delivery Address:</strong> ${order.customer.address}, ${order.customer.city}</p>
     <p><strong>Order Date:</strong> ${new Date(order.createdAt).toLocaleString()}</p>
     <p><strong>Total Amount (COD):</strong> ${money(order.cod_amount)}</p>
     <p><strong>Ordered Products:</strong></p>
     <ul>${itemsHtml}</ul>`
  );
  const text = `New HomeEase Order Received\n\nOrder ID: ${order.reference}\nCustomer: ${order.customer.name}\nPhone: ${order.customer.phone}\nAddress: ${order.customer.address}, ${order.customer.city}\nDate: ${new Date(order.createdAt).toLocaleString()}\nTotal: ${money(order.cod_amount)}\n\nProducts:\n${itemsText}`;
  return sendEmail({ to: adminTo, subject: "New HomeEase Order Received", html, text });
}

export async function sendCustomerOrderEmail(order, statusLabel) {
  const to = (order.customer?.email || "").trim();
  if (!to) return { sent: false, mode: "skipped", reason: "No customer email provided." };

  const subjectMap = {
    Pending: `HomeEase Order Confirmation: ${order.reference}`,
    Confirmed: `Order ${order.reference} Confirmed`,
    Processing: `Order ${order.reference} Is Being Packed`,
    Shipped: `Order ${order.reference} Has Shipped!`,
    Delivered: `Order ${order.reference} Delivered`,
    Cancelled: `Order ${order.reference} Cancelled`,
    Returned: `Order ${order.reference} Returned`,
  };
  const subject = subjectMap[statusLabel] || `HomeEase Order Update (${order.reference}): ${statusLabel}`;

  const trackingBlock = order.maxum?.tracking_number
    ? `<p><strong>Courier:</strong> ${order.maxum.courier || "Courier"}<br><strong>Tracking Number:</strong> ${order.maxum.tracking_number}${
        order.maxum.tracking_url
          ? `<br><a href="${order.maxum.tracking_url}" style="color:#3f6652;">Track Shipment</a>`
          : ""
      }</p>`
    : "";

  const html = wrapTemplate(
    subject,
    `<p>Hi ${order.customer.name},</p>
     <p>Your order <strong>${order.reference}</strong> status is now: <strong>${statusLabel}</strong>.</p>
     <p><strong>Total Amount (COD):</strong> ${money(order.cod_amount)}</p>
     ${trackingBlock}
     <p>You can view your order anytime in <a href="${SITE.url}/account?tab=orders" style="color:#3f6652;">My Account</a>.</p>`
  );
  const text = `Hi ${order.customer.name},\n\nYour HomeEase order ${order.reference} status is now: ${statusLabel}.\nTotal (COD): ${money(order.cod_amount)}\n${
    order.maxum?.tracking_number ? `Tracking: ${order.maxum.courier || ""} ${order.maxum.tracking_number}\n` : ""
  }Track in My Account: ${SITE.url}/account?tab=orders`;
  return sendEmail({ to, subject, html, text });
}

export async function sendAdminNewsletterAlert(email) {
  const adminTo = (process.env.ADMIN_EMAIL || SITE.email).trim();
  const html = wrapTemplate(
    "New Newsletter Subscriber",
    `<p>A new customer subscribed to the HomeEase newsletter:</p><p><strong>${email}</strong></p>`
  );
  const text = `New HomeEase newsletter subscriber: ${email}`;
  return sendEmail({ to: adminTo, subject: "New HomeEase Newsletter Subscriber", html, text });
}
