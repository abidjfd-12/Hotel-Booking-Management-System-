import bcrypt from "bcryptjs";
import {seedState} from "./seed-data.js";
import {InMemoryHotelRepository} from "./repositories/memory.repository.js";
import {env} from "./config/env.js";
const state=seedState();
if(env.SEED_DEMO==="false"){state.categories=[];state.amenities=[];state.rooms=[];state.guests=[];state.bookings=[];state.payments=[];state.pricingRules=[];state.services=[];state.promos=[];state.audit=[];state.notifications=[];state.invoices=[];state.bookingExtras=[]}
state.settings.currency=env.CURRENCY;state.settings.taxRate=env.TAX_RATE;state.settings.pendingTtlMinutes=env.PENDING_BOOKING_TTL_MINUTES;
const admin=state.users.find(x=>x.email==="admin@stayflow.test");if(admin)admin.passwordHash=await bcrypt.hash("ChangeMe123!",env.BCRYPT_ROUNDS);
const repository=new InMemoryHotelRepository(state);const snapshot=await repository.readState();
if(!admin||!(await bcrypt.compare("ChangeMe123!",snapshot.users.find(x=>x.email==="admin@stayflow.test")!.passwordHash)))throw new Error("Seed admin credentials failed verification");
console.log("STAYFLOW seed initialized in memory.");
console.log(JSON.stringify({categories:snapshot.categories.length,amenities:snapshot.amenities.length,rooms:snapshot.rooms.length,guests:snapshot.guests.length,bookings:snapshot.bookings.length,payments:snapshot.payments.length,currency:snapshot.settings.currency,admin:"admin@stayflow.test",password:"ChangeMe123!"},null,2));
console.log("This command validates the in-memory seed only; no persistent storage is configured in Prompt 1.");