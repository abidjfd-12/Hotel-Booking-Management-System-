import "dotenv/config";
import { z } from "zod";
const schema=z.object({
 NODE_ENV:z.enum(["development","test","production"]).default("development"),
 PORT:z.coerce.number().int().positive().default(4000),
 FRONTEND_ORIGIN:z.string().default("http://localhost:5173"),
 DATABASE_URL:z.string().url().optional(),
 JWT_ACCESS_SECRET:z.string().min(24).default("stayflow-local-access-secret-change-before-deploy"),
 JWT_REFRESH_SECRET:z.string().min(24).default("stayflow-local-refresh-secret-change-before-deploy"),
 ACCESS_TOKEN_TTL:z.string().default("15m"),
 REFRESH_TOKEN_TTL:z.string().default("7d"),
 BCRYPT_ROUNDS:z.coerce.number().int().min(8).max(15).default(12),
 PENDING_BOOKING_TTL_MINUTES:z.coerce.number().int().positive().default(30),
 CURRENCY:z.string().regex(/^[A-Z]{3}$/).default("PKR"),
 TAX_RATE:z.coerce.number().min(0).max(1).default(.16),
 SEED_DEMO:z.enum(["true","false"]).default("true"),
 ADMIN_EMAIL:z.string().email().optional(),
 ADMIN_PASSWORD:z.string().min(12).optional()
}).superRefine((v,ctx)=>{
 if(v.JWT_ACCESS_SECRET===v.JWT_REFRESH_SECRET)ctx.addIssue({code:z.ZodIssueCode.custom,message:"Access and refresh JWT secrets must be different",path:["JWT_REFRESH_SECRET"]});
 if(v.NODE_ENV==="production"&&(v.JWT_ACCESS_SECRET.startsWith("stayflow-local-")||v.JWT_REFRESH_SECRET.startsWith("stayflow-local-")))ctx.addIssue({code:z.ZodIssueCode.custom,message:"Set unique JWT secrets in production",path:["JWT_ACCESS_SECRET"]});
 if(v.NODE_ENV==="production"&&!v.DATABASE_URL)ctx.addIssue({code:z.ZodIssueCode.custom,message:"DATABASE_URL is required in production; in-memory storage is not production-safe",path:["DATABASE_URL"]});
 if(v.NODE_ENV==="production"&&v.SEED_DEMO==="true")ctx.addIssue({code:z.ZodIssueCode.custom,message:"Disable demo seed data in production",path:["SEED_DEMO"]});
 if(v.NODE_ENV==="production"&&v.SEED_DEMO==="false"&&(!v.ADMIN_EMAIL||!v.ADMIN_PASSWORD))ctx.addIssue({code:z.ZodIssueCode.custom,message:"Set ADMIN_EMAIL and ADMIN_PASSWORD for production bootstrap",path:["ADMIN_EMAIL"]});
});
export const env=schema.parse(process.env);
