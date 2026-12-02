import bcrypt from "bcryptjs";
import {seedState} from "./seed-data.js";
import {InMemoryHotelRepository} from "./repositories/memory.repository.js";
import {env} from "./config/env.js";
const state=seedState();
if(env.SEED_DEMO==="false"){state.users=[];state.categories=[];state.amenities=[];state.rooms=[];state.guests=[];state.bookings=[];state.payments=[];state.pricingRules=[];state.services=[];state.promos=[];state.audit=[];state.notifications=[];state.invoices=[];state.bookingExtras=[]}
state.settings.currency=env.CURRENCY;state.settings.taxRate=env.TAX_RATE;state.settings.pendingTtlMinutes=env.PENDING_BOOKING_TTL_MINUTES;
const email=env.SEED_DEMO==="true"?"admin@stayflow.test":env.ADMIN_EMAIL?.toLowerCase();const password=env.SEED_DEMO==="true"?"ChangeMe123!":env.ADMIN_PASSWORD;if(email&&password){let admin=state.users.find(x=>x.email===email);if(!admin){admin={id:"bootstrap-admin",name:"Stayflow Administrator",email,passwordHash:"",role:"Super Admin",createdAt:new Date().toISOString()};state.users.push(admin)}admin.passwordHash=await bcrypt.hash(password,env.BCRYPT_ROUNDS)}
const repository=new InMemoryHotelRepository(state);const snapshot=await repository.readState();
if(email&&password){const admin=snapshot.users.find(x=>x.email===email);if(!admin||!(await bcrypt.compare(password,admin.passwordHash)))throw new Error("Seed admin credentials failed verification")}
console.log("STAYFLOW seed initialized in memory.");
console.log(JSON.stringify({categories:snapshot.categories.length,amenities:snapshot.amenities.length,rooms:snapshot.rooms.length,guests:snapshot.guests.length,bookings:snapshot.bookings.length,payments:snapshot.payments.length,currency:snapshot.settings.currency,admin:email??null},null,2));
console.log("This command validates the in-memory seed only; no persistent storage is configured in Prompt 1.");