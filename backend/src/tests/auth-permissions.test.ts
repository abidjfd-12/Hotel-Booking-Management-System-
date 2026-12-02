import {describe,it,expect} from "vitest";
import {permit,roles} from "../middleware/auth.js";

function decision(role:"Super Admin"|"Manager"|"Receptionist"|"Accountant"|"Guest",permission:string){let error:unknown;permit(permission)({user:{id:"u",role,email:"u@example.test"}} as any,{} as any,(e?:unknown)=>{error=e});return error}
describe("server role and module permissions",()=>{
 it("grants Super Admin and Manager module access",()=>{for(const role of ["Super Admin","Manager"] as const){expect(decision(role,"payments:write")).toBeUndefined();expect(decision(role,"rooms:write")).toBeUndefined();expect(decision(role,"reports:read")).toBeUndefined()}});
 it("limits Receptionist to front-desk operations",()=>{expect(decision("Receptionist","bookings:write")).toBeUndefined();expect(decision("Receptionist","checkin:write")).toBeUndefined();expect(decision("Receptionist","payments:write")).toBeTruthy();expect(decision("Receptionist","settings:write")).toBeTruthy()});
 it("limits Accountant to payments, invoices and reports",()=>{expect(decision("Accountant","payments:write")).toBeUndefined();expect(decision("Accountant","invoices:read")).toBeUndefined();expect(decision("Accountant","reports:read")).toBeUndefined();expect(decision("Accountant","bookings:write")).toBeTruthy()});
 it("limits Guest to self-service permissions",()=>{expect(decision("Guest","bookings:self")).toBeUndefined();expect(decision("Guest","payments:self")).toBeUndefined();expect(decision("Guest","payments:read")).toBeTruthy();expect(decision("Guest","guests:read")).toBeTruthy()});
 it("enforces explicit role allow-lists",()=>{let denied=false;roles("Super Admin")({user:{role:"Guest"}} as any,{} as any,(e?:unknown)=>{denied=Boolean(e)});expect(denied).toBe(true)});
});
