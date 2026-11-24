import { z } from "zod";

/** Campos del formulario de contacto. Los errores son códigos; el texto vive en el contenido. */
export const contactSchema = z
  .object({
    name: z.string().trim().min(2, "name").max(80, "name"),
    phone: z
      .string()
      .trim()
      .max(25)
      .refine((v) => v === "" || v.replace(/\D/g, "").length >= 7, "contact"),
    email: z
      .string()
      .trim()
      .max(120)
      .refine((v) => v === "" || z.email().safeParse(v).success, "email"),
    subject: z.string().trim().max(120),
    message: z.string().trim().min(10, "message").max(2000, "message"),
  })
  .refine((v) => v.phone !== "" || v.email !== "", { message: "contact", path: ["phone"] });

export type ContactFields = "name" | "phone" | "email" | "subject" | "message";
export type ContactErrorCode = "name" | "contact" | "email" | "message";

export type ContactState =
  | { status: "idle" }
  | { status: "success"; name: string }
  | {
      status: "error";
      fieldErrors: Partial<Record<ContactFields, ContactErrorCode>>;
      formError?: "rate" | "generic";
      values: Partial<Record<ContactFields, string>>;
    };
