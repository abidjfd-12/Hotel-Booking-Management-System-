import {afterAll,beforeAll,describe,it,expect} from "vitest";
import type {AddressInfo} from "node:net";
import {once} from "node:events";
import type {Server} from "node:http";
import {app,openapi} from "../app.js";

describe("HTTP API end-to-end hotel stay workflow",()=>{
 let server:Server;let base:string;let token="";
 async function call(path:string,method="GET",body?:unknown,bearer=token){const response=await fetch(base+path,{method,headers:{"content-type":"application/json",...(bearer?{authorization:"Bearer "+bearer}:{})},body:body===undefined?undefined:JSON.stringify(body)});const raw=await response.text();let data:any;try{data=raw?JSON.parse(raw):undefined}catch{data=raw}return{status:response.status,data,headers:response.headers}}
 beforeAll(async()=>{server=app.listen(0);await once(server,"listening");base="http://127.0.0.1:"+(server.address() as AddressInfo).port});
 afterAll(async()=>{await new Promise<void>((resolve,reject)=>server.close(e=>e?reject(e):resolve()))});
 it("creates, confirms, pays, checks in, adds extras, checks out, invoices and releases the room",async()=>{
  const health=await call("/health");expect(health.status).toBe(200);expect(health.data.status).toBe("ok");
  const login=await call("/api/auth/login","POST",{email:"admin@stayflow.test",password:"ChangeMe123!"});expect(login.status).toBe(200);token=login.data.accessToken;expect(token).toBeTruthy();
  const created=await call("/api/bookings","POST",{guestId:"guest-9",roomId:"room-40",checkIn:"2027-06-10",checkOut:"2027-06-11",adults:2,children:0,source:"Direct"});expect(created.status).toBe(201);const bookingId=created.data.id;expect(created.data.reference).toMatch(/^STF-/);
  const confirmed=await call("/api/bookings/"+bookingId+"/confirm","POST");expect(confirmed.status).toBe(200);expect(confirmed.data.status).toBe("Confirmed");
  const paid=await call("/api/bookings/"+bookingId+"/payments","POST",{amount:1000,type:"advance",method:"cash"});expect(paid.status).toBe(201);expect(paid.data.balance).toBe(created.data.total-1000);
  const checkedIn=await call("/api/bookings/"+bookingId+"/check-in","POST",{});expect(checkedIn.status).toBe(200);expect(checkedIn.data.status).toBe("Checked-in");
  const extra=await call("/api/bookings/"+bookingId+"/extras","POST",{serviceId:"svc-breakfast",quantity:1});expect(extra.status).toBe(200);expect(extra.data.total).toBeGreaterThan(checkedIn.data.total);
  const checkout=await call("/api/bookings/"+bookingId+"/check-out","POST",{});expect(checkout.status).toBe(200);expect(checkout.data.bookingId).toBe(bookingId);expect(checkout.data.balance).toBe(checkout.data.total-1000);
  const invoice=await call("/api/bookings/"+bookingId+"/invoice");expect(invoice.status).toBe(200);expect(invoice.data.id).toBe(checkout.data.id);
  const cleaning=await call("/api/rooms/room-40/housekeeping","PATCH",{status:"Ready"});expect(cleaning.status).toBe(200);expect(cleaning.data.status).toBe("Ready");
  const rooms=await call("/api/rooms?limit=100");expect(rooms.status).toBe(200);expect(rooms.data.data.find((x:any)=>x.id==="room-40").status).toBe("Ready");const csv=await call("/api/reports/export.csv?from=2027-06-10&to=2027-06-10");expect(csv.status).toBe(200);expect(csv.headers.get("content-type")).toContain("text/csv");const spec=openapi as any;expect(spec.paths["/auth/login"].post.responses["200"]).toBeDefined();expect(spec.paths["/bookings/{id}/check-in"].post["x-required-roles"]).toContain("Receptionist");
 });
 it("restricts staff resources and scopes guest self-service to the authenticated profile",async()=>{
  const signup=await call("/api/auth/signup","POST",{name:"API Guest",email:"api-guest@example.test",password:"StrongPass123!",phone:"+923007777777"},"");expect(signup.status).toBe(201);const guestToken=signup.data.accessToken;const refreshAsAccess=await call("/api/guest/profile","GET",undefined,signup.data.refreshToken);expect(refreshAsAccess.status).toBe(401);
  const profile=await call("/api/guest/profile","GET",undefined,guestToken);expect(profile.status).toBe(200);expect(profile.data.email).toBe("api-guest@example.test");
  const deniedGuests=await call("/api/guests","GET",undefined,guestToken);expect(deniedGuests.status).toBe(403);
  const deniedRooms=await call("/api/rooms","POST",{number:"999",floor:9,categoryId:"cat-standard",capacity:2},"");expect(deniedRooms.status).toBe(401);
  const deniedRoomWrite=await call("/api/rooms","POST",{number:"999",floor:9,categoryId:"cat-standard",capacity:2},guestToken);expect(deniedRoomWrite.status).toBe(403);
  const created=await call("/api/guest/bookings","POST",{guestId:"guest-1",roomId:"room-39",checkIn:"2027-06-20",checkOut:"2027-06-21",adults:2},guestToken);expect(created.status).toBe(201);expect(created.data.guestId).toBe(profile.data.id);
  const ownBookings=await call("/api/guest/bookings","GET",undefined,guestToken);expect(ownBookings.status).toBe(200);expect(ownBookings.data.data).toHaveLength(1);expect(ownBookings.data.data[0].guestId).toBe(profile.data.id);
  const modified=await call("/api/guest/bookings/"+created.data.id,"PATCH",{checkIn:"2027-06-21",checkOut:"2027-06-22"},guestToken);expect(modified.status).toBe(200);expect(modified.data.checkIn).toBe("2027-06-21");
  const otherSignup=await call("/api/auth/signup","POST",{name:"Other Guest",email:"other-guest@example.test",password:"StrongPass123!",phone:"+923006666666"},"");expect(otherSignup.status).toBe(201);
  const foreignUpdate=await call("/api/guest/bookings/"+created.data.id,"PATCH",{checkIn:"2027-06-22"},otherSignup.data.accessToken);expect(foreignUpdate.status).toBe(403);
  const foreignCancel=await call("/api/guest/bookings/"+created.data.id+"/cancel","POST",{reason:"Not my booking"},otherSignup.data.accessToken);expect(foreignCancel.status).toBe(403);
  const cancelled=await call("/api/guest/bookings/"+created.data.id+"/cancel","POST",{reason:"Change of travel plans"},guestToken);expect(cancelled.status).toBe(200);expect(cancelled.data.status).toBe("Cancelled");
  const staffBookings=await call("/api/bookings","GET",undefined,guestToken);expect(staffBookings.status).toBe(403);
  const logout=await call("/api/auth/logout","POST",undefined,guestToken);expect(logout.status).toBe(204);const afterLogout=await call("/api/guest/profile","GET",undefined,guestToken);expect(afterLogout.status).toBe(401);const refreshAfterLogout=await call("/api/auth/refresh","POST",{refreshToken:signup.data.refreshToken},"");expect(refreshAfterLogout.status).toBe(401);
 });

 it("blocks unavailable room dates and restores availability when the block is removed",async()=>{
  const blocked=await call("/api/room-blocks","POST",{roomId:"room-40",startDate:"2027-06-25",endDate:"2027-06-27",reason:"Planned maintenance"});expect(blocked.status).toBe(201);
  const availability=await call("/api/availability?checkIn=2027-06-25&checkOut=2027-06-26&guests=2","GET",undefined,"");expect(availability.status).toBe(200);expect(availability.data.data.some((room:any)=>room.id==="room-40")).toBe(false);
  const booking=await call("/api/bookings","POST",{guestId:"guest-9",roomId:"room-40",checkIn:"2027-06-25",checkOut:"2027-06-26",adults:2});expect(booking.status).toBe(409);
  const removed=await call("/api/room-blocks/"+blocked.data.id,"DELETE");expect(removed.status).toBe(204);
  const availableAgain=await call("/api/availability?checkIn=2027-06-25&checkOut=2027-06-26&guests=2","GET",undefined,"");expect(availableAgain.data.data.some((room:any)=>room.id==="room-40")).toBe(true);
 });
 it("returns structured validation and not-found errors over HTTP",async()=>{const malformed=await fetch(base+"/api/auth/login",{method:"POST",headers:{"content-type":"application/json"},body:"{"});expect(malformed.status).toBe(400);const bad=await call("/api/bookings","POST",{guestId:"guest-9",roomId:"room-38",checkIn:"2027-06-20",checkOut:"2027-06-19"});expect(bad.status).toBe(400);const missing=await call("/api/route-that-does-not-exist");expect(missing.status).toBe(404);expect(missing.data.error).toBe("Route not found")});

});
