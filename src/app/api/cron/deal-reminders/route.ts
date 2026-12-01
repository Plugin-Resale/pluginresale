import { emailButton, escapeHtml, sendEmail } from "@/lib/email";
import { formatPrice, productName } from "@/lib/catalog";
import { signInUrl } from "@/lib/next-path";
import { claimDealReminders, getUserEmail, type DealReminder } from "@/lib/supabase/admin";

const ORIGIN = "https://www.pluginresale.com";

// Daily Vercel cron (vercel.json): nudges purchases that stall, and cancels the ones nobody
// confirmed as paid so their listing goes back on sale (migration 0073). Each purchase gets
// each step once (claim_deal_reminders), so calling this route again sends nothing new.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  const reminders = await claimDealReminders();
  await Promise.all(
    reminders.flatMap((deal) =>
      emailsFor(deal).map(async ({ userId, subject, html }) => {
        const to = await getUserEmail(userId);
        if (to) await sendEmail({ to, subject, html });
      }),
    ),
  );

  return Response.json({ deals: reminders.length });
}

type Email = { userId: string; subject: string; html: string };

const FOOTNOTE =
  `<p style="color:#55545C;font-size:13px">Plugin Resale is not a party to the payment: ` +
  `it happens between the two of you on PayPal, and PayPal handles any dispute.</p>`;

function emailsFor(deal: DealReminder): Email[] {
  const title = productName(deal.developer_name, deal.plugin_name);
  const product = `${escapeHtml(title)} (${formatPrice(deal.price_eur)})`;
  const button = emailButton(
    `${ORIGIN}${signInUrl(`/deals/${deal.deal_id}`)}`,
    "Open the purchase",
  );
  const email = (userId: string, heading: string, body: string): Email => ({
    userId,
    subject: `${heading}: ${title}`,
    html: `<h2>${heading}</h2>${body}${button}${FOOTNOTE}`,
  });

  switch (deal.kind) {
    case "reminder":
    case "final_warning": {
      const last = deal.kind === "final_warning";
      const deadline = last
        ? `<p><strong>Without news, this purchase is cancelled automatically in 4 days</strong> ` +
          `and the listing goes back on sale.</p>`
        : "";
      return [
        email(
          deal.buyer_id,
          last ? "Last reminder: your purchase is still open" : "Your purchase is still open",
          `<p>You clicked &quot;Buy with PayPal&quot; for ${product}, and the seller has not ` +
            `confirmed your payment yet.</p>` +
            `<p>If you have paid, message the seller from the purchase page so they confirm it. ` +
            `If you changed your mind, please cancel the purchase so someone else can buy the ` +
            `license.</p>` +
            deadline,
        ),
        email(
          deal.seller_id,
          last ? "Last reminder: a buyer is waiting" : "A buyer is waiting for your confirmation",
          `<p>A buyer reserved your ${product} license, and the payment is not confirmed yet.</p>` +
            `<p>If the PayPal payment has arrived, mark it as received on the purchase page, ` +
            `then start the license transfer. If nothing has arrived, you can message the ` +
            `buyer or cancel the purchase to put your listing back on sale.</p>` +
            deadline,
        ),
      ];
    }
    case "cancelled": {
      const body = (side: string) =>
        `<p>The purchase of ${product} was cancelled automatically: the payment was never ` +
        `confirmed, despite two reminders. The listing is back on sale.</p>` +
        `<p>${side}</p>`;
      return [
        email(
          deal.buyer_id,
          "Your purchase was cancelled",
          body(
            "Still interested? You can buy it again from the listing. If you did pay the " +
              "seller, message them from the listing to sort it out.",
          ),
        ),
        email(
          deal.seller_id,
          "A purchase of your license was cancelled",
          body(
            "Your listing can be bought by anyone again. If the buyer did pay you, message " +
              "them from your listing to sort it out.",
          ),
        ),
      ];
    }
    case "license_reminder":
      return [
        email(
          deal.buyer_id,
          "Did you receive your license?",
          `<p>The seller confirmed your payment for ${product}.</p>` +
            `<p>If the license is now in your account, please mark it as received on the ` +
            `purchase page: it closes the sale and lets you both leave a review. If you are ` +
            `still waiting, message the seller from the same page.</p>`,
        ),
      ];
    default:
      return [];
  }
}
