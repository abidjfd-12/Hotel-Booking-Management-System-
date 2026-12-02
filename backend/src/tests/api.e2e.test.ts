import {afterAll,beforeAll,describe,it,expect} from "vitest";
import type {AddressInfo} from "node:net";
import {once} from "node:events";
import type {Server} from "node:http";
import {app} from "../app.js";

describe("HTTP API end-to-end hotel stay workflow",()=>{
 let server:Server;let base:string;let token:string;
 async function call(path:string,method="GET",body?:unknown){const response=await fetch(base+path,{method,headers:{"content-type":"application/json",...(token?{authorization:"Bearer "+token}:{})},body:body===undefined?undefined:JSON.stringify(body)});const raw=await response.text();let data:any;try{data=raw?JSON.parse(raw):undefined}catch{data=raw}return{status:response.status,data,headers:response.headers}}
 beforeAll(async()=>{server=app.listen(0);await once(server,"listening");base="http://127.0.0.1:"+(server.address() as AddressInfo).port});
 afterAll(async()=>{await new Promise<void>((resolve,reject)=>server.close(e=>e?reject(e):resolve()))});
 it("creates, confirms, pays, checks in, adds extras, checks out, invoices and releases the room",async()=>{
  const health=await call("/health");expect(health.status).toBe(200);expect(health.data.status).toBe("ok");
  const login=await call("/api/auth/login","POST",{email:"admin@stayflow.test",password:"ChangeMe123!"});expect(login.status).toBe(200);token=login.data.accessToken;expect(token).toBeTruthy();
  const created=await call("/api/bookings","POST",{guestId:"guest-9",roomId:"room-40",checkIn:"2027-06-10",checkOut:"2027-06-11",adults:2,children:0,source:"Direct"});expect(created.status).toBe(201);const bookingId=created.data.id;expect(created.data.reference).toMatch(/^STF-/);
  const confirmed=await call("/api/bookings/"+bookingId+"/confirm","POST");expect(confirmed.status).toBe(200);expect(confirmed.data.status).toBe("Confirmed");
  const paid=await call("/api/bookings/"+bookingId+"/payments","POST",{amount:1000,type:"advance",method:"cash"});expect(paid.status).toBe(201);expect(paid.data.balance).toBe(paid.data.payment?created.data.total-1000:created.data.total-1000);
  const checkedIn=await call("/api/bookings/"+bookingId+"/check-in","POST",{});expect(checkedIn.status).toBe(200);expect(checkedIn.data.status).toBe("Checked-in");
  const extra=await call("/api/bookings/"+bookingId+"/extras","POST",{serviceId:"svc-breakfast",quantity:1});expect(extra.status).toBe(200);expect(extra.data.total).toBeGreaterThan(checkedIn.data.total);
  const checkout=await call("/api/bookings/"+bookingId+"/check-out","POST",{});expect(checkout.status).toBe(200);expect(checkout.data.bookingId).toBe(bookingId);expect(checkout.data.balance).toBe(checkout.data.total-1000);
  const invoice=await call("/api/bookings/"+bookingId+"/invoice");expect(invoice.status).toBe(200);expect(invoice.data.id).toBe(checkout.data.id);
  const cleaning=await call("/api/rooms/room-40/housekeeping","PATCH",{status:"Ready"});expect(cleaning.status).toBe(200);expect(cleaning.data.status).toBe("Ready");
  const rooms=await call("/api/rooms");expect(rooms.status).toBe(200);expect(rooms.data.data.find((x:any)=>x.id==="room-40").status).toBe("Ready");
 });
});
