import {
  contactConfig,
  type ContactConfig,
} from "@/config/contact";

export interface WhatsAppInquiry {
  service?: string;
  solution?: string;
  product?: string;
  category?: string;
  model?: string;
  sku?: string;
  customMessage?: string;
}

export function generateWhatsAppLink(
  {
    service,
    solution,
    product,
    category,
    model,
    sku,
    customMessage,
  }: WhatsAppInquiry,
  config: ContactConfig = contactConfig
): string {
  const message =
    customMessage?.trim() ||
    [
      `Hello ${config.companyName},`,
      "",

      product
        ? "I am interested in the following product:"
        : service
          ? "I am interested in the following solution:"
          : "I would like to discuss my requirements.",

      "",

      ...(service ? [`Service: ${service}`] : []),
      ...(solution ? [`Solution: ${solution}`] : []),
      ...(product ? [`Product: ${product}`] : []),
      ...(category ? [`Category: ${category}`] : []),
      ...(model ? [`Model: ${model}`] : []),
      ...(sku ? [`SKU: ${sku}`] : []),

      "",

      product
        ? "Please share product availability, pricing and further details."
        : "Please share further details and a quotation.",

      "",
      "Thank you.",
    ].join("\n");

  return `${config.whatsappBaseUrl}${config.whatsapp}?text=${encodeURIComponent(message)}`;
}