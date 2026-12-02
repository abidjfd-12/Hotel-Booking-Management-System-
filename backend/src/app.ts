import express from "express";import bcrypt from "bcryptjs";import cors from "cors";import helmet from "helmet";import morgan from "morgan";import rateLimit from "express-rate-limit";import swaggerUi from "swagger-ui-express";import {env} from "./config/env.js";import {InMemoryHotelRepository} from "./repositories/memory.repository.js";import {PostgresHotelRepository} from "./repositories/postgres.repository.js";import {HotelService} from "./services/hotel.service.js";import {apiRoutes} from "./routes/api.routes.js";import {errorHandler} from "./middleware/errors.js";import {AppError} from "./utils/errors.js";import {seedState} from "./seed-data.js";
const initialState=seedState();if(env.SEED_DEMO==="false"){initialState.users=[];initialState.categories=[];initialState.amenities=[];initialState.rooms=[];initialState.guests=[];initialState.bookings=[];initialState.payments=[];initialState.pricingRules=[];initialState.services=[];initialState.promos=[];initialState.audit=[];initialState.notifications=[];initialState.roomBlocks=[];initialState.invoices=[];initialState.bookingExtras=[]}initialState.settings.currency=env.CURRENCY;initialState.settings.taxRate=env.TAX_RATE;initialState.settings.pendingTtlMinutes=env.PENDING_BOOKING_TTL_MINUTES;export const repository=env.DATABASE_URL?new PostgresHotelRepository(initialState,env.DATABASE_URL):new InMemoryHotelRepository(initialState);await repository.transaction(async s=>{const email=env.SEED_DEMO==="true"?"admin@stayflow.test":env.ADMIN_EMAIL?.toLowerCase();const password=env.SEED_DEMO==="true"?"ChangeMe123!":env.ADMIN_PASSWORD;if(email&&password){let admin=s.users.find(u=>u.email===email);if(!admin){admin={id:"bootstrap-admin",name:"Stayflow Administrator",email,passwordHash:"",role:"Super Admin",createdAt:new Date().toISOString()};s.users.push(admin)}admin.passwordHash=await bcrypt.hash(password,env.BCRYPT_ROUNDS)}});export const hotelService=new HotelService(repository);
export const app=express();app.disable("x-powered-by");app.use(helmet());app.use(cors({origin:env.FRONTEND_ORIGIN.split(",").map(x=>x.trim()),credentials:true}));app.use(express.json({limit:"1mb"}));app.use(morgan("combined"));app.use("/api",rateLimit({windowMs:15*60*1000,limit:300,standardHeaders:true,legacyHeaders:false}));app.use("/api/auth",rateLimit({windowMs:15*60*1000,limit:20,standardHeaders:true,legacyHeaders:false}));
export const openapi={openapi:"3.0.3",info:{title:"STAYFLOW Hotel Management API",version:"1.0.0",description:"Hotel operations API. PostgreSQL JSONB state storage is enabled with DATABASE_URL; in-memory storage is for local development only."},servers:[{url:"/api"}],security:[{bearerAuth:[]}],components:{securitySchemes:{bearerAuth:{type:"http",scheme:"bearer",bearerFormat:"JWT"}},schemas:{ApiError:{type:"object",properties:{error:{type:"string"},code:{type:"string"}}},ValidationError:{type:"object",properties:{error:{type:"string"},issues:{type:"array",items:{type:"object"}}}},PaginatedResponse:{type:"object",properties:{data:{type:"array",items:{type:"object"}},pagination:{type:"object",properties:{page:{type:"integer"},limit:{type:"integer"},total:{type:"integer"},pages:{type:"integer"}}}}}}},paths:{
"/auth/signup":{post:{security:[],summary:"Guest signup"}},
"/auth/login":{post:{security:[],summary:"Admin or guest login"}},
"/auth/refresh":{post:{security:[],summary:"Rotate refresh token"}},
"/auth/logout":{post:{summary:"Revoke refresh token"}},
"/availability":{get:{security:[],summary:"Search available rooms"}},
"/availability/calendar":{get:{security:[],summary:"Availability calendar"}},
"/guest/bookings":{get:{summary:"List the authenticated guest's bookings"},post:{summary:"Create booking for authenticated guest"}},"/guest/bookings/{id}":{patch:{summary:"Modify dates and guest count on own pending or confirmed booking"}},"/guest/bookings/{id}/cancel":{post:{summary:"Cancel own booking using the hotel cancellation policy"}},
"/guest/profile":{get:{summary:"Get own guest profile"},patch:{summary:"Update own guest profile"}},
"/guest/payments":{get:{summary:"List own guest payments"}},
"/guest/payments/{id}/receipt":{get:{summary:"Get own payment receipt"}},
"/guest/invoices":{get:{summary:"List own guest invoices"}},
"/guest/documents":{post:{summary:"Add own guest document metadata"}},
"/guests/{id}":{get:{summary:"Get guest profile"},patch:{summary:"Update guest profile"},delete:{summary:"Delete inactive guest profile"}},
"/guests/{id}/documents":{post:{summary:"Add guest document metadata"}},
"/staff":{post:{summary:"Create staff account for Manager, Receptionist or Accountant"}},
"/check-in/walk-in":{post:{summary:"Register and check in a walk-in guest"}},
"/bookings/{id}/rooms":{patch:{summary:"Move or upgrade checked-in room assignment"}},
"/payments/{id}/receipt":{get:{summary:"Get payment receipt"}},
"/notifications/{id}":{patch:{summary:"Mark queued notification sent or failed"}},

"/room-categories":{get:{summary:"List categories"},post:{summary:"Create category"}},
"/amenities":{get:{summary:"List room amenities"},post:{summary:"Create amenity"}},
"/amenities/{id}":{patch:{summary:"Update amenity"},delete:{summary:"Delete amenity"}},
"/room-categories/{id}":{patch:{summary:"Update category"},delete:{summary:"Delete category"}},
"/rooms":{get:{summary:"List rooms"},post:{summary:"Create room"}},"/room-blocks":{get:{summary:"List room date blocks"},post:{summary:"Block a room for a date range"}},"/room-blocks/{id}":{delete:{summary:"Remove a room date block"}},
"/rooms/{id}":{patch:{summary:"Update room"},delete:{summary:"Delete room"}},
"/rooms/{id}/housekeeping":{patch:{summary:"Update housekeeping status"}},
"/pricing-rules":{get:{summary:"List pricing rules"},post:{summary:"Create pricing rule"}},
"/pricing-rules/{id}":{patch:{summary:"Update pricing rule"},delete:{summary:"Delete pricing rule"}},
"/guests":{get:{summary:"List guests"},post:{summary:"Create guest"}},

"/bookings":{get:{summary:"List bookings"},post:{summary:"Create booking"}},
"/bookings/group":{post:{summary:"Create multi-room group booking"}},
"/bookings/{id}":{patch:{summary:"Update booking dates or room assignment"}},
"/bookings/{id}/status":{patch:{summary:"Change booking status"}},
"/bookings/{id}/history":{get:{summary:"Booking status history"}},
"/bookings/{id}/confirm":{post:{summary:"Confirm booking"}},
"/bookings/{id}/cancel":{post:{summary:"Cancel booking and calculate charges"}},
"/bookings/{id}/check-in":{post:{summary:"Check in guest"}},
"/bookings/{id}/check-out":{post:{summary:"Check out guest and issue invoice"}},
"/bookings/{id}/extras":{post:{summary:"Add extra service to stay"}},
"/bookings/{id}/invoice":{get:{summary:"Get invoice"}},
"/payments":{get:{summary:"List payments"}},
"/bookings/{id}/payments":{post:{summary:"Collect advance, partial or full payment"}},
"/bookings/{id}/refunds":{post:{summary:"Refund payment"}},
"/services":{get:{summary:"List services"},post:{summary:"Create service"}},
"/services/{id}":{patch:{summary:"Update service"},delete:{summary:"Delete service"}},
"/promos":{get:{summary:"List promo codes"},post:{summary:"Create promo code"}},
"/promos/{id}":{patch:{summary:"Update promo code"},delete:{summary:"Delete promo code"}},
"/dashboard":{get:{summary:"Operations dashboard"}},
"/settings":{get:{summary:"Get hotel settings"},patch:{summary:"Update hotel settings"}},
"/reports/summary":{get:{summary:"Date-filtered revenue and occupancy report"}},
"/reports/export.csv":{get:{summary:"Export report as CSV"}},
"/invoices":{get:{summary:"List invoice snapshots"}},
"/notifications":{get:{summary:"List notification queue"},post:{summary:"Queue notification"}},
"/audit-logs":{get:{summary:"Search audit trail"}}
}};

for (const [path, item] of Object.entries(openapi.paths as Record<string, Record<string, any>>)) {
 for (const [method, operation] of Object.entries(item)) {
  if (!["get","post","patch","put","delete"].includes(method)) continue;
  const publicRoute=path.startsWith("/availability")||["/auth/signup","/auth/login","/auth/refresh"].includes(path);
  let requiredRoles:string[]=["Super Admin","Manager"];
  if(publicRoute)requiredRoles=[];
  else if(path==="/auth/logout")requiredRoles=["Super Admin","Manager","Receptionist","Accountant","Guest"];
  else if(path.startsWith("/guest/"))requiredRoles=["Guest"];
  else if(path==="/staff")requiredRoles=["Super Admin"];
  else if(path.startsWith("/payments")||path.includes("/payments")||path.startsWith("/invoices")||path.includes("/invoice"))requiredRoles=["Super Admin","Manager","Accountant"];
  else if(path.startsWith("/reports"))requiredRoles=["Super Admin","Manager","Accountant"];
  else if(path.startsWith("/settings")||path.startsWith("/audit-logs"))requiredRoles=["Super Admin","Manager"];
  else if(path.startsWith("/notifications"))requiredRoles=method==="get"?["Super Admin","Manager","Receptionist"]:["Super Admin","Manager"];
  else if(path==="/dashboard")requiredRoles=["Super Admin","Manager","Receptionist","Accountant"];
  else if(path.startsWith("/bookings")||path.startsWith("/check-in"))requiredRoles=["Super Admin","Manager","Receptionist"];
  else if(path.startsWith("/guests"))requiredRoles=["Super Admin","Manager","Receptionist"];
  else if(path.startsWith("/rooms")||path.startsWith("/room-categories")||path.startsWith("/amenities")||path.startsWith("/pricing-rules")||path.startsWith("/services")||path.startsWith("/promos"))requiredRoles=method==="get"?["Super Admin","Manager","Receptionist"]:["Super Admin","Manager"];
  operation.operationId=method+"_"+path.replace(/[^a-zA-Z0-9]+/g,"_").replace(/^_|_$/g,"");
  operation["x-required-roles"]=requiredRoles.length?requiredRoles:["Public"];
  const permission=path.startsWith("/guest/")?"guest:self-service":path.startsWith("/payments")||path.includes("/payments")?"payments:"+ (["post","patch","delete"].includes(method)?"write":"read"):path.startsWith("/invoices")||path.includes("/invoice")?"invoices:read":path.startsWith("/reports")?"reports:read":path.startsWith("/settings")?"settings:"+ (method==="patch"?"write":"read"):path.startsWith("/rooms")||path.startsWith("/room-categories")||path.startsWith("/amenities")||path.startsWith("/pricing-rules")?"rooms:"+ (["post","patch","delete"].includes(method)?"write":"read"):path.startsWith("/guests")?"guests:"+ (["post","patch","delete"].includes(method)?"write":"read"):path.startsWith("/check-in")?"checkin:write":path.startsWith("/bookings")?"bookings:"+ (["post","patch","delete"].includes(method)?"write":"read"):path==="/dashboard"?"dashboard:read":path.startsWith("/notifications")?"notifications:manage":path==="/staff"?"staff:manage":undefined;
  if(permission)operation["x-required-permission"]=permission;
  operation.description=(operation.description??"")+" Authorization roles: "+(requiredRoles.length?requiredRoles.join(", "):"Public")+". Full field-level request/response contracts and error details are in backend/API.md.";
  if(path.includes("{id}"))operation.parameters=[...(operation.parameters??[]),{name:"id",in:"path",required:true,schema:{type:"string"}}];
  if(["post","patch","put"].includes(method)&&!(path.endsWith("/confirm"))&&!(path.endsWith("/logout"))){
   operation.requestBody={required:!path.endsWith("/cancel"),content:{"application/json":{schema:{type:"object",additionalProperties:true,description:"See backend/API.md for this operation's exact Zod request contract."}}}};
  }
  const success=method==="delete"||path==="/auth/logout"?"204":method==="post"&&["/auth/login","/auth/refresh"].includes(path)?"200":method==="post"&&(path.endsWith("/confirm")||path.endsWith("/cancel")||path.endsWith("/check-in")||path.endsWith("/check-out")||path.endsWith("/extras"))?"200":method==="post"?"201":"200";
  operation.responses={ [success]:{description:success==="204"?"No content":"Successful response",content:success==="204"?undefined:{"application/json":{schema:{type:"object",additionalProperties:true}}}}, "400":{description:"Validation or business-rule error",content:{"application/json":{schema:{"$ref":"#/components/schemas/ValidationError"}}}}, "401":{description:"Missing, invalid or expired authentication",content:{"application/json":{schema:{"$ref":"#/components/schemas/ApiError"}}}}, "403":{description:"Role or ownership restriction",content:{"application/json":{schema:{"$ref":"#/components/schemas/ApiError"}}}}, "404":{description:"Resource not found",content:{"application/json":{schema:{"$ref":"#/components/schemas/ApiError"}}}}, "409":{description:"Conflicting business state",content:{"application/json":{schema:{"$ref":"#/components/schemas/ApiError"}}}} };
 }
}

app.get("/health",(_req,res)=>res.json({status:"ok",service:"stayflow-backend"}));app.use("/api/docs",swaggerUi.serve,swaggerUi.setup(openapi));app.use("/api",apiRoutes(hotelService));app.use((_req,_res,next)=>next(new AppError(404,"Route not found")));app.use(errorHandler);